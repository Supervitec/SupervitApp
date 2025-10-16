import { api } from './api';
import { ENDPOINTS } from '../config/api.config';

export class NotificationApiService {
  // Registrar token de push notification
  static async registerPushToken(token, deviceInfo = {}) {
    try {
      const response = await api.post(ENDPOINTS.NOTIFICATIONS.REGISTER_TOKEN, {
        push_token: token,
        plataforma: Platform.OS,
        info_dispositivo: {
          nombre: deviceInfo.deviceName,
          version_os: deviceInfo.osVersion,
          tipo: deviceInfo.deviceType,
          version_app: deviceInfo.appVersion,
        },
      });
      
      return response;
    } catch (error) {
      console.warn('Error registrando push token:', error);
      // No fallar si no se puede registrar el token
      return null;
    }
  }

  // Obtener notificaciones del usuario
  static async getNotifications(page = 1, limit = 20) {
    try {
      const response = await api.get(ENDPOINTS.NOTIFICATIONS.LIST, {
        params: { pagina: page, limite: limit }
      });
      
      return {
        notifications: (response.notificaciones || []).map(this.mapNotification),
        pagination: response.paginacion || {},
        unreadCount: response.no_leidas || 0,
      };
    } catch (error) {
      throw error;
    }
  }

  // Marcar notificación como leída
  static async markAsRead(notificationId) {
    try {
      const response = await api.put(ENDPOINTS.NOTIFICATIONS.MARK_READ(notificationId));
      return response;
    } catch (error) {
      throw error;
    }
  }

  // Marcar todas como leídas
  static async markAllAsRead() {
    try {
      const response = await api.put(ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ);
      return response;
    } catch (error) {
      throw error;
    }
  }

  // Enviar notificación (solo admin)
  static async sendNotification(notificationData) {
    try {
      const response = await api.post(ENDPOINTS.NOTIFICATIONS.SEND, {
        destinatarios: notificationData.recipients, // array de user IDs o 'all'
        titulo: notificationData.title,
        mensaje: notificationData.message,
        tipo: notificationData.type, // 'info', 'warning', 'error', 'success'
        prioridad: notificationData.priority, // 'low', 'medium', 'high'
        datos_adicionales: notificationData.data || {},
        programada_para: notificationData.scheduledFor, // fecha ISO string
        canales: notificationData.channels || ['push', 'in-app'], // array de canales
      });
      
      return response;
    } catch (error) {
      throw error;
    }
  }

  // Obtener configuración de notificaciones del usuario
  static async getNotificationSettings() {
    try {
      const response = await api.get(ENDPOINTS.NOTIFICATIONS.SETTINGS);
      return response.configuracion || response.data || {};
    } catch (error) {
      throw error;
    }
  }

  // Actualizar configuración de notificaciones
  static async updateNotificationSettings(settings) {
    try {
      const response = await api.put(ENDPOINTS.NOTIFICATIONS.SETTINGS, {
        notificaciones_tracking: settings.trackingNotifications,
        notificaciones_admin: settings.adminNotifications,
        notificaciones_sistema: settings.systemNotifications,
        recordatorios: settings.reminderNotifications,
        sonido_habilitado: settings.soundEnabled,
        vibracion_habilitada: settings.vibrationEnabled,
        horario_silencioso: settings.quietHours,
        inicio_silencioso: settings.quietStart,
        fin_silencioso: settings.quietEnd,
      });
      
      return response;
    } catch (error) {
      throw error;
    }
  }

  // Eliminar token de push (logout)
  static async unregisterPushToken() {
    try {
      const response = await api.delete('/notifications/unregister-token');
      return response;
    } catch (error) {
      console.warn('Error eliminando push token:', error);
      return null;
    }
  }

  // Mapear notificación del backend al formato del frontend
  static mapNotification(notification) {
    return {
      id: notification.id,
      title: notification.titulo,
      body: notification.mensaje,
      type: notification.tipo,
      priority: notification.prioridad,
      read: notification.leida,
      timestamp: notification.fecha_creacion,
      data: notification.datos_adicionales || {},
      channel: notification.canal,
    };
  }

  // Obtener estadísticas de notificaciones (admin)
  static async getNotificationStats() {
    try {
      const response = await api.get('/admin/notifications/stats');
      return response.estadisticas || response.data || {};
    } catch (error) {
      throw error;
    }
  }

  // Obtener templates de notificaciones (admin)
  static async getNotificationTemplates() {
    try {
      const response = await api.get('/admin/notifications/templates');
      return response.plantillas || response.data || [];
    } catch (error) {
      throw error;
    }
  }
}

export default NotificationApiService;