import { useCallback } from 'react';
import { useNotifications } from './useNotifications';
import { useInAppNotification } from '../context/NotificationProvider';
import NotificationService from '../services/notificationService';

export const useTrackingNotifications = () => {
  const { sendTrackingNotification } = useNotifications();
  const { showSuccess, showInfo, showWarning } = useInAppNotification();

  const notifyTrackingStarted = useCallback(async () => {
    await sendTrackingNotification('tracking_started', {});
    showSuccess('Tracking Iniciado', 'Tu recorrido está siendo registrado');
  }, [sendTrackingNotification, showSuccess]);

  const notifyTrackingPaused = useCallback(async () => {
    await sendTrackingNotification('tracking_paused', {});
    showWarning('Tracking Pausado', 'El registro está temporalmente pausado');
  }, [sendTrackingNotification, showWarning]);

  const notifyTrackingFinished = useCallback(async (data) => {
    await sendTrackingNotification('tracking_finished', {
      distance: data.distance,
      time: data.time,
      maxSpeed: data.maxSpeed
    });
    
    showSuccess(
      'Recorrido Completado', 
      `${data.distance}km en ${data.time} minutos`,
      {
        actionText: 'Ver Detalles',
        onAction: () => {
          // Navegar a detalles del recorrido
        }
      }
    );
  }, [sendTrackingNotification, showSuccess]);

  const notifyTrackingProgress = useCallback(async (data) => {
    // Solo enviar notificación de progreso cada cierto tiempo
    const now = Date.now();
    const lastProgress = await AsyncStorage.getItem('@last_progress_notification');
    const shouldNotify = !lastProgress || (now - parseInt(lastProgress)) > 5 * 60 * 1000; // 5 minutos

    if (shouldNotify) {
      await sendTrackingNotification('tracking_progress', data);
      await AsyncStorage.setItem('@last_progress_notification', now.toString());
    }
  }, [sendTrackingNotification]);

  const notifyGPSIssue = useCallback(() => {
    showWarning(
      'Problema de GPS', 
      'La señal GPS es débil. Verifica tu ubicación.',
      {
        actionText: 'Configurar',
        onAction: () => {
          // Abrir configuración de ubicación
        }
      }
    );
  }, [showWarning]);

  const notifyBatteryOptimization = useCallback(() => {
    showInfo(
      'Optimización de Batería', 
      'Desactiva la optimización de batería para mejor tracking',
      {
        actionText: 'Configurar',
        onAction: () => {
          // Abrir configuración de batería
        }
      }
    );
  }, [showInfo]);

  return {
    notifyTrackingStarted,
    notifyTrackingPaused,
    notifyTrackingFinished,
    notifyTrackingProgress,
    notifyGPSIssue,
    notifyBatteryOptimization,
  };
};