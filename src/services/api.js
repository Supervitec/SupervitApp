import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { API_CONFIG, ENDPOINTS, ERROR_CODES } from '../config/api.config';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

class ApiService {
  constructor() {
    this.client = axios.create({
      baseURL: API_CONFIG.apiUrl,
      timeout: API_CONFIG.timeout,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });

    console.log('✅ API Client inicializado');
    console.log('🌐 Base URL:', API_CONFIG.apiUrl);

    this.isRefreshing = false;
    this.failedQueue = [];
    this.setupInterceptors();
    this.setupNetworkMonitoring();
  }

  setupInterceptors() {
    // ==================== REQUEST INTERCEPTOR ====================
    this.client.interceptors.request.use(
      async (config) => {
        // Agregar token si existe
        const token = await AsyncStorage.getItem('@auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        // Agregar información del dispositivo
        config.headers['X-Device-Info'] = JSON.stringify({
          platform: Platform.OS,
          version: Constants.expoConfig?.version || '1.0.0',
        });

        console.log(`➡️ ${config.method.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error('❌ Error en request:', error.message);
        return Promise.reject(error);
      }
    );

    // ==================== RESPONSE INTERCEPTOR ====================
    this.client.interceptors.response.use(
      (response) => {
        console.log(`✅ ${response.config.method.toUpperCase()} ${response.config.url} - ${response.status}`);
        return response.data;
      },
      async (error) => {
        const originalRequest = error.config;

        // ===== MANEJO DE ERRORES DE RED =====
        if (!error.response) {
          console.error('❌ Error de red:', error.message);
          return Promise.reject({
            code: ERROR_CODES.NETWORK_ERROR,
            message: 'Sin conexión a internet',
            originalError: error,
          });
        }

        const status = error.response.status;
        console.error(`❌ ${originalRequest.method.toUpperCase()} ${originalRequest.url} - ${status}`);

        // ===== 401: TOKEN EXPIRADO - INTENTAR REFRESH =====
        if (status === 401 && !originalRequest._retry) {
          if (this.isRefreshing) {
            // Ya se está refrescando, agregar a la cola
            return new Promise((resolve, reject) => {
              this.failedQueue.push({ resolve, reject });
            })
              .then((token) => {
                originalRequest.headers.Authorization = `Bearer ${token}`;
                return this.client(originalRequest);
              })
              .catch((err) => Promise.reject(err));
          }

          originalRequest._retry = true;
          this.isRefreshing = true;

          try {
            const refreshToken = await AsyncStorage.getItem('@refresh_token');
            
            if (!refreshToken) {
              throw new Error('No refresh token available');
            }

            console.log('🔄 Refrescando token...');
            const response = await axios.post(
              `${API_CONFIG.apiUrl}${ENDPOINTS.AUTH.REFRESH}`,
              { refresh_token: refreshToken },
              { timeout: 10000 }
            );

            const { token: newToken } = response.data;
            
            // Guardar nuevo token
            await AsyncStorage.setItem('@auth_token', newToken);
            console.log('✅ Token refrescado exitosamente');

            // Procesar cola de requests fallidos
            this.failedQueue.forEach(({ resolve }) => resolve(newToken));
            this.failedQueue = [];

            // Reintentar request original
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return this.client(originalRequest);
          } catch (refreshError) {
            console.error('❌ Error al refrescar token:', refreshError.message);
            
            // Limpiar tokens y redirigir a login
            await AsyncStorage.multiRemove(['@auth_token', '@refresh_token', '@user_data']);
            
            this.failedQueue.forEach(({ reject }) => 
              reject(new Error('Session expired'))
            );
            this.failedQueue = [];

            return Promise.reject({
              code: ERROR_CODES.UNAUTHORIZED,
              message: 'Sesión expirada, por favor inicia sesión nuevamente',
            });
          } finally {
            this.isRefreshing = false;
          }
        }

        // ===== OTROS ERRORES HTTP =====
        const errorMessage = error.response?.data?.message || 
                           error.response?.data?.error || 
                           error.message || 
                           'Error desconocido';

        return Promise.reject({
          code: this.mapStatusToErrorCode(status),
          message: errorMessage,
          status,
          data: error.response?.data,
        });
      }
    );
  }

  setupNetworkMonitoring() {
    NetInfo.addEventListener((state) => {
      if (!state.isConnected) {
        console.warn('⚠️ Sin conexión a internet');
      } else {
        console.log('✅ Conexión a internet restaurada');
      }
    });
  }

  mapStatusToErrorCode(status) {
    const errorMap = {
      400: ERROR_CODES.BAD_REQUEST,
      401: ERROR_CODES.UNAUTHORIZED,
      403: ERROR_CODES.FORBIDDEN,
      404: ERROR_CODES.NOT_FOUND,
      408: ERROR_CODES.TIMEOUT,
      422: ERROR_CODES.VALIDATION_ERROR,
      500: ERROR_CODES.SERVER_ERROR,
      503: ERROR_CODES.SERVICE_UNAVAILABLE,
    };
    return errorMap[status] || ERROR_CODES.UNKNOWN_ERROR;
  }

  // ==================== MÉTODOS HTTP ====================
  async get(url, config = {}) {
    return this.client.get(url, config);
  }

  async post(url, data = {}, config = {}) {
    return this.client.post(url, data, config);
  }

  async put(url, data = {}, config = {}) {
    return this.client.put(url, data, config);
  }

  async patch(url, data = {}, config = {}) {
    return this.client.patch(url, data, config);
  }

  async delete(url, config = {}) {
    return this.client.delete(url, config);
  }

  // ==================== UTILIDADES ====================
  async checkConnection() {
    const state = await NetInfo.fetch();
    return state.isConnected;
  }

  setAuthToken(token) {
    if (token) {
      this.client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete this.client.defaults.headers.common['Authorization'];
    }
  }

  clearAuthToken() {
    delete this.client.defaults.headers.common['Authorization'];
  }
}

export const api = new ApiService();
export default ApiService;
