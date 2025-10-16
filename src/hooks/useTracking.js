import { useSelector, useDispatch } from 'react-redux';
import { useLocation } from './useLocation';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import * as Location from 'expo-location';
import { 
  startTracking, 
  finishTracking, 
  updateLocation, 
  pauseTracking, 
  resumeTracking,
  resetTracking,
  clearError
} from '../store/slices/trackingSlice';
import { locationService } from '../services/locationService';

// ⚙️ CONFIGURACIÓN
const SPEED_THRESHOLD_KMH = 10; // Velocidad mínima para auto-inicio (km/h)
const SPEED_THRESHOLD_MS = SPEED_THRESHOLD_KMH / 3.6; // Convertir a m/s
const MIN_ACCURACY = 50; // Precisión mínima en metros
const MIN_DISTANCE_METERS = 10; // Distancia mínima para considerar movimiento

export const useTracking = () => {
  const dispatch = useDispatch();
  const trackingState = useSelector(state => state.tracking || {
    isActive: false,
    isPaused: false,
    loading: false,
    error: null,
    totalDistance: 0,
    maxSpeed: 0,
    averageSpeed: 0,
    elapsedTime: 0,
    positionsCount: 0,
    currentLocation: null
  });
  const user = useSelector(state => state.auth?.user);
  const userRegion = user?.region;
  
  const { 
    location, 
    isTracking: isLocationTracking, 
    startTracking: startLocationTracking,
    stopTracking: stopLocationTracking,
    error: locationError 
  } = useLocation();

  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [isCheckingPermissions, setIsCheckingPermissions] = useState(true);
  const [autoStartEnabled, setAutoStartEnabled] = useState(false);
  const [isWaitingForSpeed, setIsWaitingForSpeed] = useState(false);
  
  const intervalRef = useRef(null);
  const startTimeRef = useRef(null);
  const lastLocationRef = useRef(null);
  const speedCheckCountRef = useRef(0);
  const elapsedTimeRef = useRef(0); // ✅ Para tracking de tiempo

  // ✅ VERIFICAR PERMISOS AL MONTAR
  useEffect(() => {
    checkLocationPermissions();
  }, []);

  // ✅ FUNCIÓN PARA VERIFICAR Y SOLICITAR PERMISOS GPS
  const checkLocationPermissions = async () => {
    try {
      console.log('🔐 Verificando permisos de ubicación...');
      setIsCheckingPermissions(true);

      // Verificar permisos actuales
      const { status: foregroundStatus } = await Location.getForegroundPermissionsAsync();
      
      if (foregroundStatus !== 'granted') {
        console.log('⚠️ Permiso de ubicación no concedido, solicitando...');
        const { status } = await Location.requestForegroundPermissionsAsync();
        
        if (status !== 'granted') {
          Alert.alert(
            'Permisos Requeridos',
            'Supervitec necesita acceso a tu ubicación para registrar recorridos. Por favor habilita los permisos en Configuración.',
            [{ text: 'OK' }]
          );
          setHasLocationPermission(false);
          setIsCheckingPermissions(false);
          return false;
        }
      }

      // Si es Android, solicitar permiso de background
      if (Platform.OS === 'android') {
        const { status: backgroundStatus } = await Location.getBackgroundPermissionsAsync();
        
        if (backgroundStatus !== 'granted') {
          console.log('⚠️ Permiso de ubicación en segundo plano no concedido');
          const { status } = await Location.requestBackgroundPermissionsAsync();
          
          if (status !== 'granted') {
            Alert.alert(
              'Permiso Adicional',
              'Para mejor tracking, habilita "Permitir siempre" en los permisos de ubicación.',
              [{ text: 'Entendido' }]
            );
          }
        }
      }

      console.log('✅ Permisos de ubicación concedidos');
      setHasLocationPermission(true);
      setIsCheckingPermissions(false);
      return true;

    } catch (error) {
      console.error('❌ Error verificando permisos:', error);
      setHasLocationPermission(false);
      setIsCheckingPermissions(false);
      return false;
    }
  };

  // 🚀 DETECTAR AUTO-INICIO BASADO EN VELOCIDAD
  useEffect(() => {
    if (!location || !autoStartEnabled || trackingState.isActive) return;

    const speedMps = location.coords.speed || 0;
    const speedKmh = speedMps * 3.6;
    const accuracy = location.coords.accuracy || 999;

    console.log(`📡 Velocidad actual: ${speedKmh.toFixed(1)} km/h (precisión: ${accuracy.toFixed(0)}m)`);

    // Verificar si cumple condiciones para auto-inicio
    if (speedKmh >= SPEED_THRESHOLD_KMH && accuracy <= MIN_ACCURACY) {
      speedCheckCountRef.current += 1;
      console.log(`🏃 Velocidad detectada: ${speedKmh.toFixed(1)} km/h (${speedCheckCountRef.current}/3)`);

      // Confirmar con 3 lecturas consecutivas
      if (speedCheckCountRef.current >= 3) {
        console.log('🚀 AUTO-INICIO: Velocidad sostenida detectada');
        handleStartTracking(true); // Auto-inicio
        speedCheckCountRef.current = 0;
      }
    } else {
      // Reset contador si velocidad baja
      if (speedCheckCountRef.current > 0) {
        console.log('⏸️ Velocidad por debajo del umbral, reseteando contador');
      }
      speedCheckCountRef.current = 0;
    }
  }, [location, autoStartEnabled, trackingState.isActive]);

  // ✅ ACTUALIZAR POSICIÓN CUANDO CAMBIE LA UBICACIÓN
  useEffect(() => {
    if (location && trackingState.isActive && !trackingState.isPaused) {
      const speedMps = location.coords.speed || 0;
      const speedKmh = speedMps * 3.6;
      const accuracy = location.coords.accuracy || 999;

      console.log('📍 Nueva ubicación recibida:', {
        lat: location.coords.latitude.toFixed(6),
        lon: location.coords.longitude.toFixed(6),
        accuracy: accuracy.toFixed(0),
        speed: speedKmh.toFixed(1) + ' km/h'
      });

      // Validar precisión antes de agregar
      if (accuracy > MIN_ACCURACY) {
        console.warn(`⚠️ Precisión baja (${accuracy.toFixed(0)}m), esperando mejor señal...`);
        return;
      }

      // ✅ CALCULAR DISTANCIA USANDO GEOLIB (locationService usa geolib)
      if (lastLocationRef.current) {
        const { getDistance } = require('geolib');
        const distance = getDistance(
          {
            latitude: lastLocationRef.current.coords.latitude,
            longitude: lastLocationRef.current.coords.longitude
          },
          {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude
          }
        );

        // Solo actualizar si hay movimiento significativo
        if (distance < MIN_DISTANCE_METERS) {
          console.log(`📌 Movimiento muy pequeño (${distance.toFixed(1)}m), omitiendo...`);
          return;
        }

        console.log(`✅ Movimiento válido: ${distance.toFixed(1)}m a ${speedKmh.toFixed(1)} km/h`);
      }

      // Actualizar Redux
      dispatch(updateLocation({ location }));
      
      // ✅ AGREGAR POSICIÓN AL LOCATIONSERVICE
      const trackingUpdate = locationService.addPosition(location);
      
      if (trackingUpdate) {
        console.log('📊 Tracking actualizado:', {
          distance: `${(trackingUpdate.totalDistance / 1000).toFixed(2)} km`,
          maxSpeed: `${trackingUpdate.maxSpeed.toFixed(1)} km/h`,
          positions: trackingUpdate.positionsCount
        });
      }

      lastLocationRef.current = location;
    }
  }, [location, trackingState.isActive, trackingState.isPaused, dispatch]);

  // ⏱️ CALCULAR TIEMPO TRANSCURRIDO
  useEffect(() => {
    if (trackingState.isActive && !trackingState.isPaused) {
      if (!startTimeRef.current) {
        startTimeRef.current = Date.now();
      }

      intervalRef.current = setInterval(() => {
        if (startTimeRef.current) {
          const elapsedSeconds = Math.floor((Date.now() - startTimeRef.current) / 1000);
          elapsedTimeRef.current = elapsedSeconds;
        }
      }, 1000);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
  }, [trackingState.isActive, trackingState.isPaused]);

  // ✅ INICIAR TRACKING CON VERIFICACIÓN DE PERMISOS
  const handleStartTracking = async (isAutoStart = false) => {
    try {
      console.log(isAutoStart ? '🚀 AUTO-INICIO...' : '▶️ INICIO MANUAL...');

      // ✅ VALIDAR REGIÓN DEL USUARIO
      if (!userRegion || userRegion === '') {
        Alert.alert(
          'Región No Configurada',
          'Tu perfil no tiene una región asignada. Por favor actualiza tu perfil antes de iniciar recorridos.',
          [{ text: 'OK' }]
        );
        return false;
      }

      // Verificar permisos primero
      const hasPermissions = await checkLocationPermissions();
      if (!hasPermissions) {
        throw new Error('No se tienen permisos de ubicación');
      }

      // Verificar que el GPS esté activado
      const enabled = await Location.hasServicesEnabledAsync();
      if (!enabled) {
        Alert.alert(
          'GPS Desactivado',
          'Por favor activa el GPS en la configuración de tu dispositivo.',
          [{ text: 'OK' }]
        );
        return false;
      }

      // Iniciar tracking de ubicación
      const started = await startLocationTracking();
      if (!started) {
        throw new Error('No se pudo iniciar el tracking de ubicación');
      }

      // Esperar ubicación inicial
      let attempts = 0;
      let currentLocation = location;
      
      while (!currentLocation && attempts < 10) {
        await new Promise(resolve => setTimeout(resolve, 500));
        currentLocation = location;
        attempts++;
      }

      if (currentLocation) {
        console.log('✅ Ubicación inicial obtenida');
        startTimeRef.current = Date.now();
        elapsedTimeRef.current = 0;
        lastLocationRef.current = currentLocation;
        
        // Despachar acción a Redux
        await dispatch(startTracking(currentLocation)).unwrap();

        if (isAutoStart) {
          Alert.alert(
            '🚗 Tracking Iniciado',
            'Se detectó movimiento y el tracking se inició automáticamente',
            [{ text: 'OK' }]
          );
        }

        return true;
      } else {
        throw new Error('No se pudo obtener la ubicación inicial después de 5 segundos');
      }

    } catch (error) {
      console.error('❌ Error al iniciar tracking:', error);
      Alert.alert('Error', error.message || 'No se pudo iniciar el tracking');
      return false;
    }
  };

  // ⏹️ FINALIZAR TRACKING
  const handleFinishTracking = async ({ finalLocation, region } = {}) => {
    try {
      console.log('🏁 Finalizando tracking...');

      // ✅ USAR location SI NO SE PASA finalLocation
      const locationToUse = finalLocation || location;

      if (!locationToUse) {
        throw new Error('No hay ubicación actual disponible');
      }

      // ✅ USAR userRegion SI NO SE PASA region
      const regionToUse = region || userRegion || 'Caldas';

      // ✅ VALIDAR POSICIONES MÍNIMAS
      const currentData = locationService.getCurrentTrackingData();
      
      if (currentData.positionsCount < 2) {
        Alert.alert(
          'Recorrido Muy Corto',
          `Solo se registraron ${currentData.positionsCount} punto(s). ¿Deseas guardarlo de todos modos?`,
          [
            { text: 'No, Cancelar', style: 'cancel', onPress: () => handleCancelTracking() },
            { 
              text: 'Sí, Guardar',
              onPress: async () => {
                await finishTrackingProcess(locationToUse, regionToUse);
              }
            }
          ]
        );
        return;
      }

      await finishTrackingProcess(locationToUse, regionToUse);

    } catch (error) {
      console.error('❌ Error al finalizar tracking:', error);
      Alert.alert('Error', error.message || 'No se pudo finalizar el tracking');
      throw error; // ✅ Propagar error para que TrackingScreen lo maneje
    }
  };

  const finishTrackingProcess = async (finalLocation, region) => {
    try {
      console.log('📦 Procesando finalización con:', {
        finalLocation: finalLocation?.coords,
        region,
        trackingActive: trackingState.isActive
      });

      // ✅ FINALIZAR EN REDUX Y BACKEND
      const result = await dispatch(finishTracking({ 
        finalLocation, 
        region 
      })).unwrap();

      console.log('✅ Respuesta de finishTracking:', result);

      // Detener tracking de ubicación
      stopLocationTracking();

      // Limpiar referencias
      startTimeRef.current = null;
      lastLocationRef.current = null;
      speedCheckCountRef.current = 0;
      elapsedTimeRef.current = 0;

      console.log('✅ Tracking finalizado correctamente');

      // ✅ USAR CAMPOS CORRECTOS DEL RESULTADO
      const distanciaKm = result.distanciaRecorrida || 0;
      const velocidadMax = result.velocidadMaxima || 0;
      const velocidadProm = result.velocidadPromedio || 0;
      const tiempoMin = result.tiempoTotal || 0;
      const puntos = result.totalPositions || locationService.trackingData.positions.length;

      console.log('📊 Resumen:', {
        distance: `${distanciaKm} km`,
        maxSpeed: `${velocidadMax} km/h`,
        avgSpeed: `${velocidadProm} km/h`,
        duration: `${tiempoMin} min`,
        points: puntos
      });

      // Mostrar resumen
      Alert.alert(
        '✅ Recorrido Guardado',
        `Distancia: ${distanciaKm} km\n` +
        `Velocidad máx: ${velocidadMax.toFixed(1)} km/h\n` +
        `Velocidad prom: ${velocidadProm.toFixed(1)} km/h\n` +
        `Duración: ${tiempoMin} min\n` +
        `Puntos GPS: ${puntos}`,
        [{ text: 'OK' }]
      );

      return true;
    } catch (error) {
      console.error('❌ Error en finishTrackingProcess:', error);
      throw error;
    }
  };

  // ⏸️ PAUSAR TRACKING
  const handlePauseTracking = () => {
    console.log('⏸️ Pausando tracking...');
    dispatch(pauseTracking());
  };

  // ▶️ REANUDAR TRACKING
  const handleResumeTracking = () => {
    console.log('▶️ Reanudando tracking...');
    dispatch(resumeTracking());
  };

  // ❌ CANCELAR TRACKING
  const handleCancelTracking = () => {
    console.log('❌ Cancelando tracking...');
    
    stopLocationTracking();
    dispatch(resetTracking());
    startTimeRef.current = null;
    lastLocationRef.current = null;
    speedCheckCountRef.current = 0;
    elapsedTimeRef.current = 0;
    console.log('✅ Tracking cancelado');
  };

  // 🔄 REFRESCAR ESTADO
  const refreshState = async () => {
    console.log('🔄 Refrescando estado...');
    await checkLocationPermissions();
  };

  // 🎛️ HABILITAR/DESHABILITAR AUTO-INICIO
  const toggleAutoStart = () => {
    const newValue = !autoStartEnabled;
    setAutoStartEnabled(newValue);
    console.log(`🚀 Auto-inicio ${newValue ? 'HABILITADO' : 'DESHABILITADO'}`);
    
    Alert.alert(
      newValue ? 'Auto-inicio Habilitado' : 'Auto-inicio Deshabilitado',
      newValue 
        ? `El tracking se iniciará automáticamente cuando detecte velocidad mayor a ${SPEED_THRESHOLD_KMH} km/h`
        : 'Deberás iniciar el tracking manualmente',
      [{ text: 'OK' }]
    );
  };

  // ✅ OBTENER DATOS ACTUALES DE LOCATIONSERVICE
  const getCurrentTrackingData = () => {
    if (trackingState.isActive) {
      return locationService.getCurrentTrackingData();
    }
    return {
      totalDistance: 0,
      maxSpeed: 0,
      elapsedTime: 0,
      positionsCount: 0
    };
  };

  // 📊 FORMATEAR DATOS PARA MOSTRAR
  const getFormattedData = () => {
    const currentData = getCurrentTrackingData();
    const distance = currentData.totalDistance;
    const maxSpeed = currentData.maxSpeed;
    const elapsedTime = elapsedTimeRef.current;

    return {
      distance: distance < 1000 
        ? `${Math.round(distance)} m` 
        : `${(distance / 1000).toFixed(2)} km`,
      maxSpeed: `${Math.round(maxSpeed)} km/h`,
      averageSpeed: `${Math.round(trackingState.averageSpeed || 0)} km/h`,
      elapsedTime: elapsedTime < 60 
        ? `${Math.round(elapsedTime)} seg` 
        : `${Math.floor(elapsedTime / 60)} min ${elapsedTime % 60} seg`,
      positionsCount: currentData.positionsCount,
      currentLocation: location
    };
  };

  return {
    // Estado
    isActive: trackingState.isActive,
    isPaused: trackingState.isPaused,
    loading: trackingState.loading || isCheckingPermissions,
    error: trackingState.error || locationError,
    
    // Datos formateados
    ...getFormattedData(),
    
    // ✅ Datos raw (necesarios para TrackingScreen)
    totalDistance: getCurrentTrackingData().totalDistance,
    maxSpeed: getCurrentTrackingData().maxSpeed,
    averageSpeed: trackingState.averageSpeed || 0,
    elapsedTime: getCurrentTrackingData().elapsedTime,
    elapsedTimeRaw: elapsedTimeRef.current, // ✅ AGREGAR para TrackingScreen
    positionsCount: getCurrentTrackingData().positionsCount,
    rawData: trackingState,
    currentLocation: location,
    
    // Acciones
    startTracking: handleStartTracking,
    finishTracking: handleFinishTracking,
    pauseTracking: handlePauseTracking,
    resumeTracking: handleResumeTracking,
    cancelTracking: handleCancelTracking,
    clearError: () => dispatch(clearError()),
    refreshState,
    
    // Auto-inicio
    autoStartEnabled,
    toggleAutoStart,
    isWaitingForSpeed,
    
    // Estado de permisos
    isLocationAvailable: hasLocationPermission && !!location,
    hasLocationPermission,
    isCheckingPermissions,
    isLocationTracking
  };
};
