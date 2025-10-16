import { API_CONFIG } from '../config/api.config';
import AsyncStorage from '@react-native-async-storage/async-storage';

export class WebSocketService {
  constructor() {
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectInterval = null;
    this.isConnecting = false;
    this.listeners = new Map();
    this.messageQueue = [];
  }

  // Conectar al WebSocket
  async connect() {
    if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.OPEN)) {
      return;
    }

    try {
      this.isConnecting = true;
      const token = await AsyncStorage.getItem('@auth_token');
      
      if (!token) {
        throw new Error('No auth token available');
      }

      const wsUrl = `${API_CONFIG.wsUrl}?token=${token}`;
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = this.onOpen.bind(this);
      this.ws.onmessage = this.onMessage.bind(this);
      this.ws.onclose = this.onClose.bind(this);
      this.ws.onerror = this.onError.bind(this);

    } catch (error) {
      console.error('❌ Error conectando WebSocket:', error);
      this.isConnecting = false;
    }
  }

  // Manejar conexión abierta
  onOpen() {
    console.log('✅ WebSocket conectado');
    this.isConnecting = false;
    this.reconnectAttempts = 0;
    
    // Enviar mensajes en cola
    this.flushMessageQueue();
    
    // Notificar listeners
    this.emit('connected');
  }

  // Manejar mensajes recibidos
  onMessage(event) {
    try {
      const data = JSON.parse(event.data);
      console.log('📨 WebSocket mensaje:', data);
      
      // Emitir evento específico
      if (data.type) {
        this.emit(data.type, data.payload);
      }
      
      // Emitir evento genérico
      this.emit('message', data);
    } catch (error) {
      console.error('❌ Error procesando mensaje WebSocket:', error);
    }
  }

  // Manejar cierre de conexión
  onClose(event) {
    console.log('📴 WebSocket desconectado:', event.code, event.reason);
    this.isConnecting = false;
    
    // Notificar listeners
    this.emit('disconnected', { code: event.code, reason: event.reason });
    
    // Intentar reconexión si no fue intencional
    if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
      this.scheduleReconnect();
    }
  }

  // Manejar errores
  onError(error) {
    console.error('❌ Error WebSocket:', error);
    this.isConnecting = false;
    
    // Notificar listeners
    this.emit('error', error);
  }

  // Programar reconexión
  scheduleReconnect() {
    if (this.reconnectInterval) {
      clearTimeout(this.reconnectInterval);
    }

    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    console.log(`🔄 Reintentando conexión WebSocket en ${delay}ms (intento ${this.reconnectAttempts + 1}/${this.maxReconnectAttempts})`);

    this.reconnectInterval = setTimeout(() => {
      this.reconnectAttempts++;
      this.connect();
    }, delay);
  }

  // Enviar mensaje
  send(type, payload = {}) {
    const message = {
      type,
      payload,
      timestamp: new Date().toISOString(),
    };

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      // Agregar a cola si no está conectado
      this.messageQueue.push(message);
      
      // Intentar conectar si no está conectando
      if (!this.isConnecting) {
        this.connect();
      }
    }
  }

  // Vaciar cola de mensajes
  flushMessageQueue() {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      this.ws.send(JSON.stringify(message));
    }
  }

  // Desconectar
  disconnect() {
    if (this.reconnectInterval) {
      clearTimeout(this.reconnectInterval);
      this.reconnectInterval = null;
    }

    if (this.ws) {
      this.ws.close(1000, 'Desconexión intencional');
      this.ws = null;
    }

    this.reconnectAttempts = 0;
    this.isConnecting = false;
    this.listeners.clear();
    this.messageQueue = [];
  }

  // Agregar listener
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  // Remover listener
  off(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  // Emitir evento
  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`❌ Error en listener ${event}:`, error);
        }
      });
    }
  }

  // Estado de la conexión
  get isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN;
  }

  // Métodos específicos para la aplicación
  
  // Enviar ubicación en tiempo real (tracking)
  sendLocationUpdate(locationData) {
    this.send('location_update', {
      latitude: locationData.latitude,
      longitude: locationData.longitude,
      accuracy: locationData.accuracy,
      timestamp: locationData.timestamp,
      speed: locationData.speed,
    });
  }

  // Notificar inicio de tracking
  notifyTrackingStart(trackingId) {
    this.send('tracking_start', { trackingId });
  }

  // Notificar fin de tracking
  notifyTrackingEnd(trackingId, summary) {
    this.send('tracking_end', { trackingId, summary });
  }

  // Enviar heartbeat (mantener conexión viva)
  sendHeartbeat() {
    this.send('heartbeat', { timestamp: new Date().toISOString() });
  }
}

// Instancia singleton
const webSocketService = new WebSocketService();

export default webSocketService;