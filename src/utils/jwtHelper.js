import AsyncStorage from '@react-native-async-storage/async-storage';
import { decode as atob } from 'base-64';

/**
 * Utilidades para manejo de JWT en React Native
 * (Solo lectura, no generación de tokens)
 */
export const JWTHelper = {
  /**
   * Verificar si un token JWT ha expirado
   * @param {string} token - Token JWT
   * @returns {boolean}
   */
  isTokenExpired(token) {
    if (!token) return true;

    try {
      // Decodificar el payload del token (segunda parte)
      const payload = token.split('.')[1];
      const decodedPayload = JSON.parse(atob(payload));
      
      // Verificar expiración (exp viene en segundos)
      const expirationTime = decodedPayload.exp * 1000; // Convertir a milisegundos
      const currentTime = Date.now();
      
      return currentTime >= expirationTime;
    } catch (error) {
      console.error('❌ Error al verificar token:', error);
      return true;
    }
  },

  /**
   * Obtener el tiempo restante del token en minutos
   * @param {string} token - Token JWT
   * @returns {number} - Minutos restantes
   */
  getTokenTimeRemaining(token) {
    if (!token) return 0;

    try {
      const payload = token.split('.')[1];
      const decodedPayload = JSON.parse(atob(payload));
      const expirationTime = decodedPayload.exp * 1000;
      const currentTime = Date.now();
      const timeRemaining = expirationTime - currentTime;
      
      return Math.max(0, Math.floor(timeRemaining / 60000)); // Convertir a minutos
    } catch (error) {
      console.error('❌ Error al calcular tiempo restante:', error);
      return 0;
    }
  },

  /**
   * Decodificar payload del token
   * @param {string} token - Token JWT
   * @returns {Object|null} - Payload decodificado
   */
  decodeToken(token) {
    if (!token) return null;

    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload));
    } catch (error) {
      console.error('❌ Error al decodificar token:', error);
      return null;
    }
  },

  /**
   * Obtener información del usuario desde el token
   * @param {string} token - Token JWT
   * @returns {Object|null} - Info del usuario
   */
  getUserFromToken(token) {
    const decoded = this.decodeToken(token);
    if (!decoded) return null;

    return {
      id: decoded.id,
      correo_electronico: decoded.correo_electronico,
      rol: decoded.rol,
      nombre_completo: decoded.nombre_completo,
    };
  },

  /**
   * Guardar tokens en AsyncStorage
   * @param {string} token - Access token
   * @param {string} refreshToken - Refresh token
   */
  async saveTokens(token, refreshToken) {
    try {
      await AsyncStorage.multiSet([
        ['@auth_token', token],
        ['@refresh_token', refreshToken],
      ]);
      console.log('✅ Tokens guardados');
    } catch (error) {
      console.error('❌ Error guardando tokens:', error);
      throw error;
    }
  },

  /**
   * Obtener tokens de AsyncStorage
   * @returns {Object} - { token, refreshToken }
   */
  async getTokens() {
    try {
      const [[, token], [, refreshToken]] = await AsyncStorage.multiGet([
        '@auth_token',
        '@refresh_token',
      ]);
      return { token, refreshToken };
    } catch (error) {
      console.error('❌ Error obteniendo tokens:', error);
      return { token: null, refreshToken: null };
    }
  },

  
  async clearTokens() {
    try {
      await AsyncStorage.multiRemove([
        '@auth_token',
        '@refresh_token',
        '@user_data',
      ]);
      console.log('✅ Tokens limpiados');
    } catch (error) {
      console.error('❌ Error limpiando tokens:', error);
    }
  },
};

export default JWTHelper;
