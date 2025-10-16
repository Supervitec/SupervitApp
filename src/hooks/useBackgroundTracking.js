import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { AppState, Alert } from 'react-native';
import { BackgroundLocationService } from '../services/backgroundLocationService';
import { useLocation } from './useLocation';
import { movementService } from '../services/movementService';

export const useBackgroundTracking = () => {
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [trackingStats, setTrackingStats] = useState({
    totalDistance: 0,
    maxSpeed: 0,
    elapsedTime: 0,
    positionsCount: 0
  });

  // ✅ OBTENER USUARIO COMPLETO EN EL NIVEL SUPERIOR
  const user = useSelector(state => state.auth?.user);
  const userRegion = user?.region;
  const userId = user?._id || user?.id;

  const { getCurrentLocation } = useLocation();

  // Actualizar estado del tracking cada cierto tiempo
  const updateTrackingState = useCallback(async () => {
    try {
      const state = await BackgroundLocationService.getTrackingState();
      setIsActive(state.isActive);
      setIsPaused(state.isPaused);
      setTrackingStats({
        totalDistance: state.totalDistance,
        maxSpeed: state.maxSpeed,
        elapsedTime: state.elapsedTime,
        positionsCount: state.positionsCount
      });
    } catch (err) {
      console.error('Error actualizando estado:', err);
    }
  }, []);

  // Sincronizar estado cuando la app vuelve al foreground
  useEffect(() => {
    updateTrackingState();

    const handleAppStateChange = (nextAppState) => {
      if (nextAppState === 'active') {
        updateTrackingState();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    const interval = setInterval(updateTrackingState, 30000);

    return () => {
      subscription?.remove();
      clearInterval(interval);
    };
  }, [updateTrackingState]);

  // ✅ INICIAR BACKGROUND TRACKING CORREGIDO
  const startBackgroundTracking = async () => {
    try {
      setLoading(true);
      setError(null);

      // Validar usuario
      if (!userId) {
        throw new Error('No se encontró información del usuario. Por favor inicia sesión nuevamente.');
      }

      // Validar región
      if (!userRegion) {
        throw new Error('Tu perfil no tiene una región asignada. Por favor actualiza tu perfil.');
      }

      console.log('🚀 Iniciando background tracking para:', {
        userId,
        region: userRegion,
        userName: user?.nombre
      });

      // Obtener ubicación inicial
      const location = await getCurrentLocation();
      if (!location) {
        throw new Error('No se pudo obtener la ubicación inicial');
      }

      // ✅ LLAMAR CORRECTAMENTE CON VARIABLES DEL NIVEL SUPERIOR
      await BackgroundLocationService.startBackgroundTracking(
        userId,      // String: ID del usuario
        userRegion   // String: Región del usuario
      );

      setIsActive(true);
      setIsPaused(false);
      await updateTrackingState();

      Alert.alert(
        '✅ Tracking Iniciado',
        'El registro de tu recorrido ha comenzado.',
        [{ text: 'OK' }]
      );

    } catch (err) {
      console.error('❌ Error iniciando tracking:', err);
      setError(err.message);
      Alert.alert('Error', 'No se pudo iniciar el tracking: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // ✅ FINALIZAR Y GUARDAR TRACKING CORREGIDO
  const finishBackgroundTracking = async () => {
    try {
      setLoading(true);
      
      console.log('🏁 Finalizando background tracking...');
      
      const finalData = await BackgroundLocationService.stopBackgroundTracking();
      
      if (!finalData) {
        throw new Error('No se recibieron datos del tracking finalizado');
      }

      console.log('📊 Datos finales recibidos:', {
        distancia: finalData.distancia_recorrida,
        tiempo: finalData.tiempo_total,
        region: finalData.region,
        synced: finalData.synced
      });

      if (finalData.synced) {
        // Ya se guardó en el backend desde BackgroundLocationService
        Alert.alert(
          '✅ Recorrido Guardado',
          `Distancia: ${(finalData.distancia_recorrida / 1000).toFixed(2)} km\n` +
          `Tiempo: ${finalData.tiempo_total} min\n` +
          `Vel. máx: ${finalData.velocidad_maxima.toFixed(0)} km/h\n` +
          `Puntos GPS: ${finalData.total_positions}`,
          [{ text: 'OK' }]
        );
      } else {
        // Se guardó offline, mostrar mensaje diferente
        Alert.alert(
          '💾 Recorrido Guardado Localmente',
          'El recorrido se guardó en tu dispositivo y se sincronizará cuando tengas conexión.',
          [{ text: 'OK' }]
        );
      }

      setIsActive(false);
      setIsPaused(false);
      setTrackingStats({
        totalDistance: 0,
        maxSpeed: 0,
        elapsedTime: 0,
        positionsCount: 0
      });

    } catch (err) {
      console.error('❌ Error finalizando tracking:', err);
      setError(err.message);
      Alert.alert('Error', 'Error al finalizar tracking: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Pausar tracking
  const pauseBackgroundTracking = async () => {
    try {
      setLoading(true);
      await BackgroundLocationService.pauseBackgroundTracking();
      setIsPaused(true);
      Alert.alert('⏸️ Tracking Pausado', 'El registro ha sido pausado.');
    } catch (err) {
      setError(err.message);
      Alert.alert('Error', 'No se pudo pausar el tracking');
    } finally {
      setLoading(false);
    }
  };

  // Reanudar tracking
  const resumeBackgroundTracking = async () => {
    try {
      setLoading(true);
      await BackgroundLocationService.resumeBackgroundTracking();
      setIsPaused(false);
      Alert.alert('▶️ Tracking Reanudado', 'El registro ha continuado.');
    } catch (err) {
      setError(err.message);
      Alert.alert('Error', 'No se pudo reanudar el tracking');
    } finally {
      setLoading(false);
    }
  };

  // Cancelar tracking
  const cancelBackgroundTracking = async () => {
    try {
      setLoading(true);
      await BackgroundLocationService.cancelBackgroundTracking();
      setIsActive(false);
      setIsPaused(false);
      setTrackingStats({
        totalDistance: 0,
        maxSpeed: 0,
        elapsedTime: 0,
        positionsCount: 0
      });
      Alert.alert('❌ Tracking Cancelado', 'El recorrido ha sido descartado.');
    } catch (err) {
      setError(err.message);
      Alert.alert('Error', 'No se pudo cancelar el tracking');
    } finally {
      setLoading(false);
    }
  };

  // Formatear datos para mostrar
  const formatDistance = (meters) => {
    if (meters < 1000) {
      return `${Math.round(meters)} m`;
    } else {
      return `${(meters / 1000).toFixed(2)} km`;
    }
  };

  const formatSpeed = (kmh) => {
    return `${kmh.toFixed(1)} km/h`;
  };

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    } else {
      return `${mins}m`;
    }
  };

  return {
    // Estado
    isActive,
    isPaused,
    loading,
    error,

    // Info de usuario
    userId,
    userRegion,

    // Datos formateados
    distance: formatDistance(trackingStats.totalDistance),
    maxSpeed: formatSpeed(trackingStats.maxSpeed),
    elapsedTime: formatTime(trackingStats.elapsedTime),
    positionsCount: trackingStats.positionsCount,

    // Datos raw
    rawStats: trackingStats,

    // Acciones
    startTracking: startBackgroundTracking,
    finishTracking: finishBackgroundTracking,
    pauseTracking: pauseBackgroundTracking,
    resumeTracking: resumeBackgroundTracking,
    cancelTracking: cancelBackgroundTracking,
    
    // Utilidades
    clearError: () => setError(null),
    refreshState: updateTrackingState
  };
};
