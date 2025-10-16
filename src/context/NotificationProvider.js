import React, { createContext, useContext, useState, useCallback } from 'react';
import InAppNotification from '../components/notifications/InAppNotification';

const NotificationContext = createContext({});

export const useInAppNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useInAppNotification debe ser usado dentro de NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [notification, setNotification] = useState(null);
  const [queue, setQueue] = useState([]);

  const showNotification = useCallback(({
    title,
    message,
    type = 'info',
    duration = 4000,
    onPress,
    actionText,
    onAction,
  }) => {
    const newNotification = {
      id: Date.now(),
      title,
      message,
      type,
      duration,
      onPress,
      actionText,
      onAction,
    };

    if (notification) {
      // Si ya hay una notificación visible, agregar a la cola
      setQueue(prev => [...prev, newNotification]);
    } else {
      setNotification(newNotification);
    }
  }, [notification]);

  const hideNotification = useCallback(() => {
    setNotification(null);
    
    // Mostrar siguiente notificación de la cola
    setTimeout(() => {
      setQueue(prev => {
        if (prev.length > 0) {
          const [next, ...rest] = prev;
          setNotification(next);
          return rest;
        }
        return prev;
      });
    }, 300);
  }, []);

  const showSuccess = useCallback((title, message, options = {}) => {
    showNotification({ title, message, type: 'success', ...options });
  }, [showNotification]);

  const showError = useCallback((title, message, options = {}) => {
    showNotification({ title, message, type: 'error', ...options });
  }, [showNotification]);

  const showWarning = useCallback((title, message, options = {}) => {
    showNotification({ title, message, type: 'warning', ...options });
  }, [showNotification]);

  const showInfo = useCallback((title, message, options = {}) => {
    showNotification({ title, message, type: 'info', ...options });
  }, [showNotification]);

  const value = {
    showNotification,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    hideNotification,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <InAppNotification
        visible={!!notification}
        title={notification?.title}
        message={notification?.message}
        type={notification?.type}
        duration={notification?.duration}
        onPress={notification?.onPress}
        onDismiss={hideNotification}
        actionText={notification?.actionText}
        onAction={notification?.onAction}
      />
    </NotificationContext.Provider>
  );
};