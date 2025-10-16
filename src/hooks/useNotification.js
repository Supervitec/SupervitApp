import { useState, useEffect, useCallback } from 'react';
import { AppState } from 'react-native';
import NotificationService from '../services/notificationService';
import { useSelector } from 'react-redux';

export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const user = useSelector(state => state.auth.user);

  // Cargar notificaciones almacenadas
  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const storedNotifications = await NotificationService.getStoredNotifications();
      const unreadCount = await NotificationService.getUnreadNotificationsCount();
      
      setNotifications(storedNotifications);
      setUnreadCount(unreadCount);
    } catch (err) {
      setError(err.message);
      console.error('Error cargando notificaciones:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Marcar notificación como leída
  const markAsRead = useCallback(async (notificationId) => {
    try {
      await NotificationService.markNotificationAsRead(notificationId);
      await loadNotifications(); // Recargar para actualizar UI
    } catch (err) {
      setError(err.message);
    }
  }, [loadNotifications]);

  // Marcar todas como leídas
  const markAllAsRead = useCallback(async () => {
    try {
      await NotificationService.markAllAsRead();
      await loadNotifications();
    } catch (err) {
      setError(err.message);
    }
  }, [loadNotifications]);

  // Enviar notificación de tracking
  const sendTrackingNotification = useCallback(async (type, data) => {
    try {
      await NotificationService.sendTrackingNotification(type, data);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // Configurar recordatorios
  const setupReminders = useCallback(async () => {
    try {
      if (user) {
        await NotificationService.scheduleTrackingReminders();
      }
    } catch (err) {
      setError(err.message);
    }
  }, [user]);

  // Limpiar error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Actualizar cuando la app vuelva al foreground
  useEffect(() => {
    const handleAppStateChange = (nextAppState) => {
      if (nextAppState === 'active') {
        loadNotifications();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [loadNotifications]);

  // Cargar notificaciones inicialmente
  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Configurar recordatorios cuando el usuario esté disponible
  useEffect(() => {
    if (user) {
      setupReminders();
    }
  }, [user, setupReminders]);

  return {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    sendTrackingNotification,
    refreshNotifications: loadNotifications,
    clearError
  };
};