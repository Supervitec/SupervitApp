/**
 * BackgroundLocationService - Sistema completo de tracking GPS en background
 * Versión de producción para app de seguridad laboral Supervitec
 * @author Supervitec Team
 * @version 1.1.0 
 */

import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDistance } from 'geolib';
import { movementService } from './movementService';

// ================== CONSTANTES DE CONFIGURACIÓN ==================
const LOCATION_TASK_NAME = 'SUPERVITEC_BACKGROUND_LOCATION';
const STORAGE_KEY = '@supervitec_tracking_data';
const POSITIONS_KEY = '@supervitec_positions';
const LOW_SPEED_TIMER_KEY = '@low_speed_timer';
const STATS_KEY = '@supervitec_tracking_stats';

// Configuración de precisión y intervalos
const TRACKING_CONFIG = {
  accuracy: Location.Accuracy.BestForNavigation,
  timeInterval: 3000,        // 3 segundos para alta precisión
  distanceInterval: 5,       // 5 metros mínimos
  deferredUpdatesInterval: 15000,
  maxAge: 10000,            // Máximo 10 segundos de antigüedad
  timeout: 20000,           // Timeout de 20 segundos
};

// Límites y umbrales - CONFIGURACIÓN BALANCEADA
const THRESHOLDS = {
  MIN_ACCURACY: 80,         // Precisión GPS aceptable (metros)
  MIN_DISTANCE: 3,          // Distancia mínima para movimiento (metros)
  MAX_SPEED: 200,           // Velocidad máxima realista (km/h)
  LOW_SPEED_THRESHOLD: 5,   // Umbral de velocidad baja (km/h)
  INACTIVITY_TIME: 300,     // Tiempo de inactividad (segundos)
};

// Configurar handler de notificaciones
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// ================== CLASE PRINCIPAL ==================
export class BackgroundLocationService {
  static isTaskDefined = false;
  static isTracking = false;
  static lastKnownPosition = null;

  // ================== INICIALIZACIÓN ==================
  
  static initialize() {
    if (!this.isTaskDefined) {
      this.defineTask();
      this.isTaskDefined = true;
      console.log('🔧 BackgroundLocationService inicializado');
    }
  }

  static defineTask() {
    TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
      if (error) {
        console.error('❌ Error en background location task:', error);
        await this.handleTaskError(error);
        return;
      }

      if (data) {
        const { locations } = data;
        
        if (locations && locations.length > 0) {
          try {
            console.log(`📍 Recibidas ${locations.length} ubicaciones en background`);
            await this.processBackgroundLocations(locations);
          } catch (processError) {
            console.error('❌ Error procesando ubicaciones:', processError);
            await this.handleProcessingError(processError);
          }
        }
      }
    });
  }

  // ================== MÉTODOS PRINCIPALES DE TRACKING ==================

  static async startBackgroundTracking(userId, region = 'unknown') {
  try {
    console.log('🚀 Iniciando background tracking...', { userId, region });
    
    this.initialize();
    
    // ✅ VALIDAR Y NORMALIZAR REGIÓN
    let regionFinal = 'Caldas'; // Default
    
    if (typeof region === 'string' && region !== '' && region !== 'unknown') {
      regionFinal = region;
    } else if (region && typeof region === 'object') {
      // Si viene como objeto, extraer el string
      regionFinal = region.userRegion || region.region || 'Caldas';
      console.warn('⚠️ Región venía como objeto, extrayendo:', regionFinal);
    } else {
      console.warn('⚠️ Región no válida, usando Caldas por defecto');
    }
    
    console.log('✅ Región normalizada:', regionFinal);
    
    const permissionsGranted = await this.checkAndRequestPermissions();
    if (!permissionsGranted) {
      throw new Error('Permisos de ubicación requeridos para el tracking');
    }

    const initialLocation = await this.getCurrentLocation();
    if (!initialLocation) {
      throw new Error('No se pudo obtener la ubicación inicial');
    }

    const currentState = await this.getTrackingState();
    if (currentState.isActive) {
      console.warn('⚠️ Ya hay un tracking activo');
      return currentState;
    }

    const trackingData = {
      userId,
      region: regionFinal, // ✅ STRING, no objeto
      isActive: true,
      isPaused: false,
      startTime: new Date().toISOString(),
      startLocation: {
        latitude: initialLocation.coords.latitude,
        longitude: initialLocation.coords.longitude,
        accuracy: initialLocation.coords.accuracy,
        timestamp: new Date().toISOString(),
      },
      totalDistance: 0,
      maxSpeed: 0,
      averageSpeed: 0,
      lastUpdate: new Date().toISOString(),
      positionsCount: 0,
      lowSpeedTime: 0,
      totalTime: 0,
    };

      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trackingData)),
        AsyncStorage.setItem(POSITIONS_KEY, JSON.stringify([])),
        AsyncStorage.setItem(STATS_KEY, JSON.stringify({
          totalDistance: 0,
          maxSpeed: 0,
          averageSpeed: 0,
          positionsCount: 0,
          startTime: trackingData.startTime,
        })),
      ]);

      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
        ...TRACKING_CONFIG,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: '🚗 Tracking Supervitec Activo',
          notificationBody: 'Registrando recorrido laboral en tiempo real',
          notificationColor: '#1E88E5',
          killServiceOnDestroy: false,
        },
      });

      await this.showTrackingNotification(0, 0, 0);
      
      this.isTracking = true;
      this.lastKnownPosition = initialLocation;
      
      console.log('✅ Background tracking iniciado exitosamente', {
        userId,
        startLocation: trackingData.startLocation,
      });

      return trackingData;

    } catch (error) {
      console.error('❌ Error iniciando background tracking:', error);
      await this.cleanup();
      throw new Error(`No se pudo iniciar el tracking: ${error.message}`);
    }
  }

  static async stopBackgroundTracking() {
  try {
    console.log('⏹️ Deteniendo background tracking...');

    const trackingData = await this.getStoredTrackingData();
    if (!trackingData || !trackingData.isActive) {
      console.warn('⚠️ No hay tracking activo para detener');
      await this.cleanup();
      return null;
    }

    await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    this.isTracking = false;

    const positions = await this.getStoredPositions();
    const stats = await this.getStoredStats();

    if (positions.length === 0) {
      console.warn('⚠️ No hay posiciones registradas');
      await this.cleanup();
      return null;
    }

    const endTime = new Date().toISOString();
    const startTime = new Date(trackingData.startTime);
    const totalTimeMinutes = Math.round((new Date(endTime) - startTime) / (1000 * 60));
    const totalTimeHours = totalTimeMinutes / 60;

    // Validar y normalizar región
    let regionFinal = 'Caldas';
    
    if (typeof trackingData.region === 'string' && trackingData.region !== '') {
      regionFinal = trackingData.region;
    } else if (trackingData.region && typeof trackingData.region === 'object') {
      regionFinal = trackingData.region.userRegion || trackingData.region.region || 'Caldas';
      console.warn('⚠️ Región guardada como objeto, extrayendo:', regionFinal);
    } else {
      if (positions.length > 0) {
        const LocationService = require('./locationService').LocationService;
        regionFinal = LocationService.determineRegion(
          positions[0].latitude,
          positions[0].longitude
        );
      }
    }

    console.log('✅ Región final a usar:', regionFinal, '(tipo:', typeof regionFinal, ')');

    // ✅ LOG ESTADÍSTICAS FINALES
    console.log('📊 ESTADÍSTICAS FINALES:');
    console.log('   - userId:', trackingData.userId);
    console.log('   - Distancia total:', stats.totalDistance, 'metros');
    console.log('   - Distancia en km:', (stats.totalDistance / 1000).toFixed(2), 'km');
    console.log('   - Posiciones registradas:', positions.length);
    console.log('   - Velocidad máxima:', stats.maxSpeed, 'km/h');
    console.log('   - Tiempo total:', totalTimeMinutes, 'minutos');

    const finalData = {
      // ✅ AGREGAR user_id (CRÍTICO)
      user_id: trackingData.userId,
      
      start_location: {
        latitude: trackingData.startLocation.latitude,
        longitude: trackingData.startLocation.longitude,
        timestamp: trackingData.startLocation.timestamp || trackingData.startTime,
      },
      end_location: {
        latitude: positions[positions.length - 1].latitude,
        longitude: positions[positions.length - 1].longitude,
        timestamp: positions[positions.length - 1].timestamp || endTime,
      },
      
      // ✅ ASEGURAR QUE LOS VALORES NO SEAN 0
      distancia_recorrida: stats.totalDistance > 0 ? Math.round(stats.totalDistance) : 0,
      velocidad_maxima: stats.maxSpeed > 0 ? Math.round(stats.maxSpeed) : 0,
      velocidad_promedio: totalTimeHours > 0 && stats.totalDistance > 0
        ? Math.round((stats.totalDistance / 1000) / totalTimeHours) 
        : 0,
      tiempo_total: totalTimeMinutes > 0 ? totalTimeMinutes : 0,
      
      fecha: trackingData.startTime,
      fecha_fin: endTime,
      
      region: regionFinal,
      
      tipo_movimiento: 'recorrido_seguridad',
      transporte_utilizado: 'carro',
      estado: 'completado',
      
      ruta_seguida: positions.map(pos => ({
        latitude: pos.latitude,
        longitude: pos.longitude,
        timestamp: pos.timestamp,
      })),
      
      observaciones: `Tracking automático. Calidad: ${this.calculateTrackingQuality(positions, stats)}%`,
      tracking_quality: this.calculateTrackingQuality(positions, stats),
      total_positions: positions.length,
    };

    // ✅ VERIFICAR REGIÓN ANTES DE ENVIAR
    if (typeof finalData.region !== 'string') {
      console.error('❌ ERROR: region NO es string después de validación:', finalData.region);
      finalData.region = 'Caldas';
    }

    // ✅ VERIFICAR user_id
    if (!finalData.user_id) {
      console.error('❌ ERROR: user_id no está presente');
      throw new Error('No se puede guardar el movimiento sin user_id');
    }

    try {
      console.log('📤 Sincronizando datos con servidor...');
      console.log('📦 Datos a enviar:', {
        user_id: finalData.user_id,
        distancia: finalData.distancia_recorrida,
        velocidad_max: finalData.velocidad_maxima,
        velocidad_prom: finalData.velocidad_promedio,
        tiempo: finalData.tiempo_total,
        region: finalData.region,
        regionType: typeof finalData.region,
        posiciones: finalData.ruta_seguida.length,
      });

      // ✅ LOG ANTES DE ENVIAR PARA DEBUGGING
      console.log('🔍 VERIFICACIÓN PRE-ENVÍO:');
      console.log('  - distancia_recorrida:', finalData.distancia_recorrida, 'metros (', (finalData.distancia_recorrida / 1000).toFixed(2), 'km)');
      console.log('  - velocidad_maxima:', finalData.velocidad_maxima, 'km/h');
      console.log('  - velocidad_promedio:', finalData.velocidad_promedio, 'km/h');
      console.log('  - tiempo_total:', finalData.tiempo_total, 'minutos');
      console.log('  - user_id:', finalData.user_id);
      console.log('  - region:', finalData.region);
      
      const savedMovement = await movementService.createMovement(finalData);
      console.log('✅ Datos sincronizados exitosamente:', savedMovement._id);
      console.log('📊 Movimiento guardado con:', {
        distancia: savedMovement.distancia_recorrida,
        velocidad_max: savedMovement.velocidad_maxima,
        tiempo: savedMovement.tiempo_total,
      });
      
      finalData.server_id = savedMovement._id;
      finalData.synced = true;
    } catch (syncError) {
      console.warn('⚠️ Error sincronizando, guardando localmente:', syncError.message);
      console.error('📋 Detalles del error:', syncError.response?.data || syncError);
      console.error('📋 Stack trace:', syncError.stack);
      finalData.synced = false;
      await this.saveOfflineMovement(finalData);
    }

    await this.cleanup();
    await Notifications.cancelAllScheduledNotificationsAsync();

    console.log('✅ Background tracking detenido exitosamente', {
      distance: `${(finalData.distancia_recorrida / 1000).toFixed(2)} km`,
      time: `${totalTimeMinutes} min`,
      positions: positions.length,
      synced: finalData.synced,
    });

    return finalData;

  } catch (error) {
    console.error('❌ Error deteniendo background tracking:', error);
    await this.cleanup();
    throw new Error(`Error deteniendo tracking: ${error.message}`);
  }
}


  static async pauseBackgroundTracking() {
    try {
      const trackingData = await this.getStoredTrackingData();
      if (trackingData && trackingData.isActive) {
        trackingData.isPaused = true;
        trackingData.pauseTime = new Date().toISOString();
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trackingData));
        
        await this.showTrackingNotification(
          trackingData.totalDistance, 
          trackingData.maxSpeed, 
          0, 
          true
        );
        
        console.log('⏸️ Background tracking pausado');
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Error pausando tracking:', error);
      throw error;
    }
  }

  static async resumeBackgroundTracking() {
    try {
      const trackingData = await this.getStoredTrackingData();
      if (trackingData && trackingData.isActive && trackingData.isPaused) {
        trackingData.isPaused = false;
        
        if (trackingData.pauseTime) {
          const pausedTime = new Date() - new Date(trackingData.pauseTime);
          trackingData.totalPausedTime = (trackingData.totalPausedTime || 0) + pausedTime;
          delete trackingData.pauseTime;
        }
        
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trackingData));
        
        const stats = await this.getStoredStats();
        await this.showTrackingNotification(
          stats.totalDistance, 
          stats.maxSpeed, 
          0
        );
        
        console.log('▶️ Background tracking reanudado');
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Error reanudando tracking:', error);
      throw error;
    }
  }

  static async cancelBackgroundTracking() {
    try {
      console.log('🚫 Cancelando background tracking...');
      
      if (this.isTracking) {
        await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
        this.isTracking = false;
      }
      
      await this.cleanup();
      await Notifications.cancelAllScheduledNotificationsAsync();
      
      console.log('✅ Background tracking cancelado');
      return true;
    } catch (error) {
      console.error('❌ Error cancelando tracking:', error);
      throw error;
    }
  }

  // ================== PROCESAMIENTO DE UBICACIONES ==================

  /**
   * Procesa las ubicaciones recibidas en background
   */
  static async processBackgroundLocations(locations) {
    try {
      const trackingData = await this.getStoredTrackingData();
      if (!trackingData || !trackingData.isActive || trackingData.isPaused) {
        console.log('⏸️ Tracking inactivo o pausado');
        return;
      }

      const positions = await this.getStoredPositions();
      const stats = await this.getStoredStats();
      
      let totalDistance = stats.totalDistance || 0;
      let maxSpeed = stats.maxSpeed || 0;
      let positionsAdded = 0;
      let currentSpeed = 0;
      let lowSpeedCounter = stats.lowSpeedCounter || 0;

      console.log('📍 Procesando', locations.length, 'ubicaciones. Distancia actual:', totalDistance, 'metros (', (totalDistance / 1000).toFixed(2), 'km)');

      for (const location of locations) {
        if (this.isValidLocation(location)) {
          const processedPosition = await this.processLocation(
            location, 
            positions, 
            totalDistance,
            maxSpeed
          );

          if (processedPosition) {
            positions.push(processedPosition);
            totalDistance = processedPosition.cumulativeDistance; // ✅ ACUMULAR SIEMPRE
            maxSpeed = Math.max(maxSpeed, processedPosition.speed || 0);
            currentSpeed = processedPosition.speed || 0;
            positionsAdded++;

            // ✅ LOG DETALLADO
            console.log(`✅ Posición #${positions.length}:`, {
              distancia: processedPosition.distanceFromPrevious,
              acumulado: totalDistance,
              velocidad: currentSpeed.toFixed(1),
            });

            // Detectar inicio de movimiento (> 10 km/h)
            if (currentSpeed > 10 && !trackingData.movementStarted) {
              console.log('🚗 Movimiento detectado! Velocidad:', currentSpeed.toFixed(1), 'km/h');
              trackingData.movementStarted = true;
              trackingData.movementStartTime = new Date().toISOString();
            }

            // Detectar velocidad baja (< LOW_SPEED_THRESHOLD)
            if (currentSpeed < THRESHOLDS.LOW_SPEED_THRESHOLD && trackingData.movementStarted) {
              lowSpeedCounter++;
              console.log(`⏱️ Velocidad baja: ${lowSpeedCounter}/100 (${currentSpeed.toFixed(1)} km/h)`);
              
              // Si velocidad baja por más de 5 minutos (100 lecturas)
              if (lowSpeedCounter >= 100) {
                console.log('⏹️ Deteniendo tracking automáticamente...');
                await this.stopBackgroundTracking();
                return;
              }
            } else if (currentSpeed >= THRESHOLDS.LOW_SPEED_THRESHOLD) {
              if (lowSpeedCounter > 0) {
                console.log('🚀 Velocidad normal restaurada');
              }
              lowSpeedCounter = 0;
            }
          } else {
            console.log('⚠️ Posición rechazada por filtros');
          }
        } else {
          console.log('❌ Ubicación inválida:', {
            accuracy: location.coords.accuracy,
            lat: location.coords.latitude,
            lng: location.coords.longitude,
          });
        }
      }

      if (positionsAdded > 0) {
        // Actualizar estadísticas
        const updatedStats = {
          ...stats,
          totalDistance,
          maxSpeed,
          positionsCount: positions.length,
          lastUpdate: new Date().toISOString(),
          averageSpeed: this.calculateAverageSpeed(positions),
          lowSpeedCounter,
        };

        trackingData.totalDistance = totalDistance;
        trackingData.maxSpeed = maxSpeed;
        trackingData.positionsCount = positions.length;
        trackingData.lastUpdate = new Date().toISOString();
        trackingData.lowSpeedCounter = lowSpeedCounter;

        await Promise.all([
          AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trackingData)),
          AsyncStorage.setItem(POSITIONS_KEY, JSON.stringify(positions)),
          AsyncStorage.setItem(STATS_KEY, JSON.stringify(updatedStats)),
        ]);

        await this.showTrackingNotification(totalDistance, maxSpeed, positions.length);
        
        // ✅ LOG FINAL CON RESUMEN
        console.log('📊 RESUMEN:', {
          agregadas: positionsAdded,
          total: positions.length,
          distancia: `${totalDistance}m (${(totalDistance / 1000).toFixed(2)}km)`,
          velocidadMax: `${maxSpeed.toFixed(1)} km/h`,
          velocidadActual: `${currentSpeed.toFixed(1)} km/h`,
        });
      } else {
        console.log('⚠️ No se agregaron posiciones en este ciclo');
      }

    } catch (error) {
      console.error('❌ Error procesando ubicaciones:', error);
      await this.handleProcessingError(error);
    }
  }

  /**
   * Procesa una ubicación individual
   */
  static async processLocation(location, existingPositions, currentDistance, currentMaxSpeed) {
    try {
      const coords = location.coords;
      const timestamp = new Date(location.timestamp).toISOString();
      
      // Validar precisión
      if (coords.accuracy > THRESHOLDS.MIN_ACCURACY) {
        console.log(`⚠️ Ubicación descartada por baja precisión: ${coords.accuracy}m`);
        return null;
      }

      const position = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
        altitude: coords.altitude,
        heading: coords.heading,
        speed: coords.speed ? coords.speed * 3.6 : 0,
        timestamp,
      };

      // Calcular distancia desde la posición anterior
      if (existingPositions.length > 0) {
        const lastPosition = existingPositions[existingPositions.length - 1];
        
        const distance = getDistance(
          { latitude: lastPosition.latitude, longitude: lastPosition.longitude },
          { latitude: position.latitude, longitude: position.longitude }
        );

        // ✅ LOG ANTES DEL RETURN
        console.log('📏 Distancia calculada:', distance, 'metros');

        // Filtrar movimientos muy pequeños
        if (distance < THRESHOLDS.MIN_DISTANCE) {
          console.log(`⚠️ Movimiento descartado: ${distance}m < ${THRESHOLDS.MIN_DISTANCE}m`);
          return null;
        }

        // Calcular tiempo transcurrido
        const timeDiff = (new Date(timestamp) - new Date(lastPosition.timestamp)) / 1000;
        
        // Calcular velocidad basada en posición si no viene del GPS
        if (!coords.speed && timeDiff > 0) {
          position.calculatedSpeed = (distance / timeDiff) * 3.6;
          position.speed = position.calculatedSpeed;
        }

        // Validar velocidad realista
        if (position.speed > THRESHOLDS.MAX_SPEED) {
          console.log(`⚠️ Velocidad irreal detectada: ${position.speed.toFixed(1)}km/h`);
          position.speed = Math.min(position.speed, THRESHOLDS.MAX_SPEED);
        }

        // Agregar datos calculados
        position.distanceFromPrevious = distance;
        position.cumulativeDistance = currentDistance + distance;
        position.timeFromPrevious = timeDiff;

        // ✅ LOG DESPUÉS DE CALCULAR
        console.log('✅ Distancia acumulada:', position.cumulativeDistance, 'metros (', (position.cumulativeDistance / 1000).toFixed(2), 'km)');

      } else {
        // Primera posición
        position.distanceFromPrevious = 0;
        position.cumulativeDistance = currentDistance;
        position.timeFromPrevious = 0;
        console.log('🎯 Primera posición registrada');
      }

      return position;

    } catch (error) {
      console.error('❌ Error procesando ubicación individual:', error);
      return null;
    }
  }

  // ================== ESTADO Y CONSULTAS ==================

  static async getTrackingState() {
    try {
      const trackingData = await this.getStoredTrackingData();
      const stats = await this.getStoredStats();
      
      if (!trackingData) {
        return {
          isActive: false,
          isPaused: false,
          totalDistance: 0,
          maxSpeed: 0,
          averageSpeed: 0,
          elapsedTime: 0,
          positionsCount: 0,
        };
      }
      
      const elapsedTime = trackingData.startTime ? 
        Math.round((new Date() - new Date(trackingData.startTime)) / (1000 * 60)) : 0;
      
      return {
        isActive: trackingData.isActive || false,
        isPaused: trackingData.isPaused || false,
        totalDistance: stats?.totalDistance || 0,
        maxSpeed: stats?.maxSpeed || 0,
        averageSpeed: stats?.averageSpeed || 0,
        elapsedTime,
        positionsCount: stats?.positionsCount || 0,
        userId: trackingData.userId,
        region: trackingData.region,
        startTime: trackingData.startTime,
        lastUpdate: trackingData.lastUpdate,
      };
    } catch (error) {
      console.error('❌ Error obteniendo estado de tracking:', error);
      return {
        isActive: false,
        isPaused: false,
        totalDistance: 0,
        maxSpeed: 0,
        averageSpeed: 0,
        elapsedTime: 0,
        positionsCount: 0,
      };
    }
  }

  static async isTrackingActive() {
    try {
      const state = await this.getTrackingState();
      return state.isActive;
    } catch (error) {
      return false;
    }
  }

  // ================== UTILIDADES Y HELPERS ==================

  static async checkAndRequestPermissions() {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.error('❌ Permisos de ubicación en primer plano denegados');
        return false;
      }

      const backgroundStatus = await Location.requestBackgroundPermissionsAsync();
      if (backgroundStatus.status !== 'granted') {
        console.warn('⚠️ Permisos de background no concedidos - funcionalidad limitada');
      }

      console.log('✅ Permisos de ubicación concedidos');
      return true;
    } catch (error) {
      console.error('❌ Error verificando permisos:', error);
      return false;
    }
  }

  static async getCurrentLocation() {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.BestForNavigation,
        maximumAge: 10000,
        timeout: 15000,
      });
      
      console.log('📍 Ubicación actual obtenida:', {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
        accuracy: location.coords.accuracy,
      });
      
      return location;
    } catch (error) {
      console.error('❌ Error obteniendo ubicación actual:', error);
      return null;
    }
  }

  static isValidLocation(location) {
    if (!location || !location.coords) return false;
    
    const { coords } = location;
    
    if (!coords.latitude || !coords.longitude) return false;
    if (Math.abs(coords.latitude) > 90 || Math.abs(coords.longitude) > 180) return false;
    
    if (coords.accuracy && coords.accuracy > THRESHOLDS.MIN_ACCURACY) {
      console.log(`⚠️ Ubicación rechazada: precisión ${coords.accuracy.toFixed(1)}m > ${THRESHOLDS.MIN_ACCURACY}m`);
      return false;
    }

    if (coords.speed !== undefined && coords.speed < 0) {
      return false;
    }
    
    const locationTime = new Date(location.timestamp);
    const now = new Date();
    if (Math.abs(now - locationTime) > 60000) return false;
    
    return true;
  }

  static calculateAverageSpeed(positions) {
    if (positions.length < 2) return 0;
    
    let totalDistance = 0;
    let totalTime = 0;
    
    for (let i = 1; i < positions.length; i++) {
      if (positions[i].distanceFromPrevious && positions[i].timeFromPrevious) {
        totalDistance += positions[i].distanceFromPrevious;
        totalTime += positions[i].timeFromPrevious;
      }
    }
    
    if (totalTime === 0) return 0;
    return Math.round((totalDistance / totalTime) * 3.6);
  }

  static calculateTrackingQuality(positions, stats) {
    if (!positions || positions.length === 0) return 0;
    
    let qualityScore = 100;
    
    if (positions.length < 10) qualityScore -= 20;
    
    const avgAccuracy = positions.reduce((sum, pos) => sum + (pos.accuracy || 50), 0) / positions.length;
    if (avgAccuracy > 20) qualityScore -= 15;
    if (avgAccuracy > 35) qualityScore -= 15;
    
    const timeGaps = positions.filter((pos, i) => i > 0 && pos.timeFromPrevious > 30).length;
    qualityScore -= Math.min(timeGaps * 5, 25);
    
    return Math.max(0, Math.min(100, qualityScore));
  }

  static async getDeviceInfo() {
    try {
      return {
        platform: 'react-native',
        timestamp: new Date().toISOString(),
        version: '1.1.0',
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  // ================== NOTIFICACIONES ==================

  static async showTrackingNotification(distance, maxSpeed, positionsCount, isPaused = false) {
    try {
      const distanceKm = (distance / 1000).toFixed(1);
      const speedKmh = Math.round(maxSpeed);
      
      const title = isPaused ? '⏸️ Tracking Pausado - Supervitec' : '🚗 Tracking Activo - Supervitec';
      const body = isPaused ? 
        `📏 ${distanceKm}km • ⚡ ${speedKmh}km/h • ⏸️ Pausado` :
        `📏 ${distanceKm}km • ⚡ ${speedKmh}km/h • 📍 ${positionsCount} puntos`;

      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: { 
            type: 'tracking_update',
            distance: distanceKm,
            maxSpeed: speedKmh,
            isPaused,
          },
        },
        trigger: null,
      });
    } catch (error) {
      console.error('❌ Error mostrando notificación:', error);
    }
  }

  // ================== ALMACENAMIENTO ==================

  static async getStoredTrackingData() {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('❌ Error obteniendo datos de tracking:', error);
      return null;
    }
  }

  static async getStoredPositions() {
    try {
      const data = await AsyncStorage.getItem(POSITIONS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('❌ Error obteniendo posiciones:', error);
      return [];
    }
  }

  static async getStoredStats() {
    try {
      const data = await AsyncStorage.getItem(STATS_KEY);
      return data ? JSON.parse(data) : {
        totalDistance: 0,
        maxSpeed: 0,
        averageSpeed: 0,
        positionsCount: 0,
      };
    } catch (error) {
      console.error('❌ Error obteniendo estadísticas:', error);
      return {
        totalDistance: 0,
        maxSpeed: 0,
        averageSpeed: 0,
        positionsCount: 0,
      };
    }
  }

  static async saveOfflineMovement(movementData) {
    try {
      const offlineKey = '@supervitec_offline_movements';
      const existingData = await AsyncStorage.getItem(offlineKey);
      const offlineMovements = existingData ? JSON.parse(existingData) : [];
      
      offlineMovements.push({
        ...movementData,
        offline_id: Date.now().toString(),
        saved_at: new Date().toISOString(),
      });
      
      await AsyncStorage.setItem(offlineKey, JSON.stringify(offlineMovements));
      console.log('💾 Movimiento guardado offline para sincronización posterior');
    } catch (error) {
      console.error('❌ Error guardando movimiento offline:', error);
    }
  }

  // ================== MANEJO DE ERRORES ==================

  static async handleTaskError(error) {
    console.error('❌ Error en tarea de background:', error);
    
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '⚠️ Error de Tracking',
          body: 'Se detectó un problema con el tracking GPS',
        },
        trigger: { seconds: 1 },
      });
    } catch (notifError) {
      console.error('❌ Error enviando notificación de error:', notifError);
    }
  }

  static async handleProcessingError(error) {
    console.error('❌ Error procesando ubicaciones:', error);
    
    const state = await this.getTrackingState();
    if (state.isActive) {
      console.log('🔄 Intentando continuar tracking después del error...');
    }
  }

  static async cleanup() {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEY,
        POSITIONS_KEY,
        STATS_KEY,
        LOW_SPEED_TIMER_KEY,
      ]);
      
      this.isTracking = false;
      this.lastKnownPosition = null;
      
      console.log('🗑️ Cleanup completado');
    } catch (error) {
      console.error('❌ Error en cleanup:', error);
    }
  }

  // ================== MÉTODOS DE SINCRONIZACIÓN ==================

  static async syncOfflineMovements() {
    try {
      const offlineKey = '@supervitec_offline_movements';
      const data = await AsyncStorage.getItem(offlineKey);
      
      if (!data) return [];
      
      const offlineMovements = JSON.parse(data);
      const syncResults = [];
      
      for (const movement of offlineMovements) {
        try {
          const savedMovement = await movementService.createMovement(movement);
          syncResults.push({ 
            offline_id: movement.offline_id, 
            server_id: savedMovement._id, 
            success: true 
          });
        } catch (syncError) {
          console.warn('⚠️ Error sincronizando movimiento:', movement.offline_id);
          syncResults.push({ 
            offline_id: movement.offline_id, 
            success: false, 
            error: syncError.message 
          });
        }
      }
      
      const remainingMovements = offlineMovements.filter(movement => 
        !syncResults.find(result => 
          result.offline_id === movement.offline_id && result.success
        )
      );
      
      await AsyncStorage.setItem(offlineKey, JSON.stringify(remainingMovements));
      
      console.log(`✅ Sincronización completada: ${syncResults.filter(r => r.success).length}/${syncResults.length}`);
      return syncResults;
      
    } catch (error) {
      console.error('❌ Error sincronizando movimientos offline:', error);
      return [];
    }
  }
}

// ================== INICIALIZACIÓN AUTOMÁTICA ==================
BackgroundLocationService.initialize();

// ================== EXPORT DEFAULT ==================
export default BackgroundLocationService;
