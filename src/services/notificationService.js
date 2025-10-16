import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api'; // Asegúrate de que apunte a tu api.js

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const shouldShow = await shouldShowNotification(notification);
    return {
      shouldShowBanner: shouldShow,
      shouldShowList: shouldShow,
      shouldSetBadge: shouldShow,
    };
  },
});

// Función helper para decidir si mostrar based on settings
async function shouldShowNotification(notification) {
  try {
    const settings = await AsyncStorage.getItem('@notification_settings');
    const parsed = settings ? JSON.parse(settings) : {};
    const type = notification.request.content.data?.type;
    switch (type) {
      case 'tracking': return parsed.trackingNotifications ?? true;
      case 'admin': return parsed.adminNotifications ?? true;
      case 'system': return parsed.systemNotifications ?? true;
      case 'reminder': return parsed.reminderNotifications ?? true;
      default: return true;
    }
  } catch (error) {
    console.error('Error checking settings:', error);
    return true;
  }
}

export class NotificationService {
  static expoPushToken = null;
  static notificationListener = null;
  static responseListener = null;

  static async initialize() {
    if (__DEV__) {
      console.log('⚠️ Notificaciones push deshabilitadas en desarrollo (Expo Go).');
      if (Platform.OS === 'android') await this.setupAndroidChannel();
      this.setupLocalNotificationListeners();
      await this.scheduleTrackingReminders(); // Aún schedule local en dev para testing
      return false;
    }

    if (!Device.isDevice) {
      console.log('⚠️ Notificaciones push requieren dispositivo físico');
      return false;
    }

    await this.registerForPushNotificationsAsync();
    this.setupNotificationListeners();
    if (Platform.OS === 'android') await this.setupAndroidChannel();
    await this.scheduleTrackingReminders();
    console.log('✅ Servicio de notificaciones inicializado');
    return true;
  }

  static async registerForPushNotificationsAsync() {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      console.warn('⚠️ Permisos de notificación denegados');
      return null;
    }

    try {
      const token = (await Notifications.getExpoPushTokenAsync()).data;
      this.expoPushToken = token;
      await api.post('/notifications/register-token', {
        pushToken: token,
        platform: Platform.OS,
        deviceInfo: {
          deviceName: Device.deviceName,
          osVersion: Device.osVersion,
          deviceType: Device.deviceType,
        },
      });
      console.log('✅ Token de push registrado');
      return token;
    } catch (error) {
      console.error('❌ Error registrando token de push:', error);
      return null;
    }
  }

  static setupNotificationListeners() {
    this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('🔔 Notificación recibida:', notification);
      this.handleNotificationReceived(notification);
    });

    this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('👆 Interacción con notificación:', response);
      this.handleNotificationResponse(response);
    });
  }

  static setupLocalNotificationListeners() { // Para dev/testing
    this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('🔔 Notificación local recibida:', notification);
      this.handleNotificationReceived(notification);
    });

    this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('👆 Interacción con notificación local:', response);
      this.handleNotificationResponse(response);
    });
  }

  static async setupAndroidChannel() {
    await Notifications.setNotificationChannelAsync('supervitec-notifications', {
      name: 'Supervitec Notifications',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2E7D32',
    });
    // Agrega más channels si necesitas (e.g., tracking-channel)
  }

  static async scheduleTrackingReminders() {
    // Recordatorio 7AM Lunes-Sábado
    await Notifications.scheduleNotificationAsync({
      content: { title: '⏰ Iniciar Jornada', body: '¿Confirmas inicio de tracking?' },
      trigger: { weekday: [2,3,4,5,6,7], hour: 7, minute: 0, repeats: true }, // Lunes-Sáb
    });
    // Recordatorio fin de día 7PM
    await Notifications.scheduleNotificationAsync({
      content: { title: '🌅 Fin de Jornada', body: 'No olvides finalizar tracking' },
      trigger: { weekday: [2,3,4,5,6,7], hour: 19, minute: 0, repeats: true },
    });
  }

  static async showTrackingNotification(totalDistance, maxSpeed) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🚗 Tracking en curso',
        body: `${(totalDistance / 1000).toFixed(2)} km recorridos | Vel. máx ${maxSpeed.toFixed(0)} km/h`,
        data: { type: 'tracking' },
      },
      trigger: null,
    });
  }

  static handleNotificationReceived(notification) {
    // Lógica para almacenar o actualizar UI (e.g., badge)
    this.storeNotification(notification.request.content);
  }

  static handleNotificationResponse(response) {
    // Maneja clics (e.g., navega a screen)
    const data = response.notification.request.content.data;
    console.log('Acción:', data.action); // Integra con navigation si necesitas
  }

  static async storeNotification(content) {
    // Almacena en AsyncStorage para lista de notifs
    const notifications = await AsyncStorage.getItem('@stored_notifications') || '[]';
    const parsed = JSON.parse(notifications);
    parsed.push({ ...content, read: false });
    await AsyncStorage.setItem('@stored_notifications', JSON.stringify(parsed.slice(0, 50)));
  }

  static async cleanup() {
    if (this.notificationListener) Notifications.removeNotificationSubscription(this.notificationListener);
    if (this.responseListener) Notifications.removeNotificationSubscription(this.responseListener);
  }
}

export default NotificationService;
