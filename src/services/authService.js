import { api } from './api';
import { ENDPOINTS } from '../config/api.config';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Servicio de autenticación
 */
class AuthService {
  /**
   * Login de usuario
   */
  async login(correo_electronico, contrasena) {
    try {
      console.log('🔐 AuthService.login:', correo_electronico);

      const response = await api.post(ENDPOINTS.AUTH.LOGIN, {
        correo_electronico: correo_electronico.toLowerCase().trim(),
        contrasena,
      });

      console.log('📦 Respuesta del backend:', response);

      // Guardar tokens INMEDIATAMENTE después de recibirlos
      if (response.token) {
        await AsyncStorage.setItem('userToken', response.token);
        console.log('✅ Token guardado:', response.token.substring(0, 20) + '...');
      }

      if (response.refresh_token) {
        await AsyncStorage.setItem('refreshToken', response.refresh_token);
        console.log('✅ Refresh token guardado');
      }

      if (response.usuario) {
        await AsyncStorage.setItem('user', JSON.stringify(response.usuario));
        console.log('✅ Usuario guardado:', response.usuario.correo_electronico);
      }

      // IMPORTANTE: Establecer el token en el cliente API
      api.setAuthToken(response.token);

      return response;
    } catch (error) {
      console.error('❌ AuthService.login error:', error);
      throw error;
    }
  }

  /**
   * Registro de usuario
   */
  async register(userData) {
    try {
      console.log('📝 AuthService.register:', userData.correo_electronico);

      const response = await api.post(ENDPOINTS.AUTH.REGISTER, {
        ...userData,
        correo_electronico: userData.correo_electronico.toLowerCase().trim(),
      });

      // Guardar tokens después del registro
      if (response.token) {
        await AsyncStorage.setItem('userToken', response.token);
        await AsyncStorage.setItem('refreshToken', response.refresh_token || '');
        await AsyncStorage.setItem('user', JSON.stringify(response.usuario));
        
        // Establecer token en API
        api.setAuthToken(response.token);
        
        console.log('✅ Tokens guardados después del registro');
      }

      return response;
    } catch (error) {
      console.error('❌ AuthService.register error:', error);
      throw error;
    }
  }

  /**
   * Logout
   */
  async logout() {
    try {
      console.log('👋 AuthService.logout');

      // Limpiar AsyncStorage
      await AsyncStorage.multiRemove(['userToken', 'refreshToken', 'user']);
      
      // Limpiar token del cliente API
      api.clearAuthToken();

      console.log('✅ Sesión cerrada y tokens eliminados');
    } catch (error) {
      console.error('❌ AuthService.logout error:', error);
      throw error;
    }
  }

  /**
   * Cargar sesión guardada
   */
  async loadStoredSession() {
    try {
      console.log('🔍 AuthService.loadStoredSession');

      const token = await AsyncStorage.getItem('userToken');
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      const userStr = await AsyncStorage.getItem('user');

      if (!token) {
        console.log('⚠️ No hay token guardado');
        return null;
      }

      const user = userStr ? JSON.parse(userStr) : null;

      // IMPORTANTE: Restaurar el token en el cliente API
      api.setAuthToken(token);

      console.log('✅ Sesión restaurada:', user?.correo_electronico);

      return {
        token,
        refresh_token: refreshToken,
        user,
      };
    } catch (error) {
      console.error('❌ AuthService.loadStoredSession error:', error);
      return null;
    }
  }

  /**
   * Solicitar recuperación de contraseña
   */
  async forgotPassword(correo_electronico) {
    try {
      console.log('📧 AuthService.forgotPassword:', correo_electronico);

      const response = await api.post(ENDPOINTS.AUTH.FORGOT_PASSWORD, {
        correo_electronico: correo_electronico.toLowerCase().trim(),
      });

      console.log('✅ Email de recuperación enviado');
      return response;
    } catch (error) {
      console.error('❌ AuthService.forgotPassword error:', error);
      throw error;
    }
  }

  /**
   * Verificar si el usuario está autenticado
   */
  async isAuthenticated() {
    try {
      const token = await AsyncStorage.getItem('userToken');
      return !!token;
    } catch (error) {
      return false;
    }
  }
}

// Exportar instancia única
export const authService = new AuthService();

// Exportar también la clase
export default AuthService;
