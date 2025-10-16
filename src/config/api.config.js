import Constants from 'expo-constants';
import { Platform } from 'react-native';


function getDevApiUrl() {
  return 'https://back-end-fjnh.onrender.com/api/v1';
}

function getDevWsUrl() {
  return 'wss://back-end-fjnh.onrender.com';
}

// Configuración de ambientes
const ENV = {
  development: {
    apiUrl: getDevApiUrl(),
    wsUrl: getDevWsUrl(),
    timeout: 10000,
    retries: 3,
  },
  staging: {
    apiUrl: 'https://back-end-fjnh.onrender.com/api/v1',
    wsUrl: 'wss://back-end-fjnh.onrender.com',
    timeout: 15000,
    retries: 3,
  },
  production: {
    apiUrl: 'https://back-end-fjnh.onrender.com/api/v1',
    wsUrl: 'wss://back-end-fjnh.onrender.com',
    timeout: 20000,
    retries: 2,
  },
};

// Determinar ambiente actual
const getEnvironment = () => {
  if (__DEV__) return 'development';
  const releaseChannel = Constants.expoConfig?.releaseChannel;
  if (releaseChannel === 'staging') return 'staging';
  return 'production';
};

const currentEnv = getEnvironment();
export const API_CONFIG = ENV[currentEnv];

// Endpoints de la API
export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    FORGOT_PASSWORD: '/auth/solicitar-recuperacion',
    RESET_PASSWORD: '/auth/cambiar-contrasena',
  },
  USER: {
    PROFILE: '/users/profile',
    UPDATE_PROFILE: '/users/profile',
    LIST: '/users',
    DETAIL: (id) => `/users/${id}`,
    DELETE: (id) => `/users/${id}`,
    TOGGLE_STATUS: (id) => `/users/${id}/toggle-status`,
  },
  MOVEMENTS: {
    CREATE: '/movements',
    LIST: '/movements',
    DETAIL: (id) => `/movements/${id}`,
    UPDATE: (id) => `/movements/${id}`,
    DELETE: (id) => `/movements/${id}`,
    DAILY: (date) => `/movements/daily/${date}`,
    MONTHLY: (month, year) => `/movements/monthly/${month}/${year}`,
    BY_USER: (userId) => `/movements?userId=${userId}`,
    BY_REGION: (region) => `/movements?region=${region}`,
  },
  ADMIN: {
    DASHBOARD_STATS: '/dashboard/stats',
    USERS: '/admin/users',
    MOVEMENTS: '/admin/movements',
    EXPORT_REPORT: '/admin/export',
    CONFIG: '/admin/config',
    CREATE_USER: '/admin/users/create', 
    EDIT_USER: (userId) => `/admin/users/edit/${userId}`,
    DELETE_USER: (userId) => `/admin/users/delete/${userId}`,
    MANAGEMENT: '/admin/users/management',
    CHANGE_PASSWORD: '/admin/change-user-password',
    EXPORT_DATA: '/admin/export-all-data',
    RESET_SYSTEM: '/admin/reset-system',
  },
};

// ✅ NUEVO: Códigos de error estandarizados
export const ERROR_CODES = {
  // Errores de red
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  
  // Errores de autenticación
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  
  // Errores del cliente
  BAD_REQUEST: 'BAD_REQUEST',
  NOT_FOUND: 'NOT_FOUND',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  
  // Errores del servidor
  SERVER_ERROR: 'SERVER_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  
  // Otros
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
};

// Configuración de reintentos
export const RETRY_CONFIG = {
  maxRetries: API_CONFIG.retries,
  retryDelay: 1000, // 1 segundo
  retryableStatusCodes: [408, 429, 500, 502, 503, 504],
};

console.log(`🌍 Ambiente: ${currentEnv}`);
console.log(`🔗 API URL: ${API_CONFIG.apiUrl}`);
