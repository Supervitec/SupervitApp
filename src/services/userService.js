import { api } from './api';
import { ENDPOINTS } from '../config/api.config';

/**
 * Servicio de usuarios
 */
class UserService {
  /**
   * Obtener todos los usuarios (admin)
   * @returns {Promise<Array>}
   */
  async getAllUsers() {
    try {
      console.log('👥 UserService.getAllUsers');
      const response = await api.get(ENDPOINTS.USER.LIST);
      console.log('✅ Usuarios obtenidos:', response.length || 0);
      return response;
    } catch (error) {
      console.error('❌ UserService.getAllUsers error:', error);
      throw error;
    }
  }

  /**
   * Obtener perfil del usuario actual
   * @returns {Promise<Object>}
   */
  async getProfile() {
    try {
      console.log('👤 UserService.getProfile');
      const response = await api.get(ENDPOINTS.USER.PROFILE);
      console.log('✅ Perfil obtenido');
      return response;
    } catch (error) {
      console.error('❌ UserService.getProfile error:', error);
      throw error;
    }
  }

  /**
   * Actualizar perfil del usuario actual
   * @param {Object} updateData - Datos a actualizar
   * @returns {Promise<Object>}
   */
  async updateProfile(updateData) {
    try {
      console.log('✏️ UserService.updateProfile');
      const response = await api.put(ENDPOINTS.USER.PROFILE, updateData);
      console.log('✅ Perfil actualizado');
      return response;
    } catch (error) {
      console.error('❌ UserService.updateProfile error:', error);
      throw error;
    }
  }

  /**
   * Obtener usuario por ID (admin)
   * @param {string} userId - ID del usuario
   * @returns {Promise<Object>}
   */
  async getUserById(userId) {
    try {
      console.log('👤 UserService.getUserById:', userId);
      const response = await api.get(ENDPOINTS.USER.DETAIL(userId));
      console.log('✅ Usuario obtenido');
      return response;
    } catch (error) {
      console.error('❌ UserService.getUserById error:', error);
      throw error;
    }
  }

  /**
   * Actualizar usuario por ID (admin o propio usuario)
   * @param {string} userId - ID del usuario
   * @param {Object} updateData - Datos a actualizar
   * @returns {Promise<Object>}
   */
  async updateUser(userId, updateData) {
    try {
      console.log('✏️ UserService.updateUser:', userId);
      const response = await api.put(ENDPOINTS.USER.DETAIL(userId), updateData);
      console.log('✅ Usuario actualizado');
      return response;
    } catch (error) {
      console.error('❌ UserService.updateUser error:', error);
      throw error;
    }
  }

  /**
   * Eliminar usuario (admin)
   * @param {string} userId - ID del usuario
   * @returns {Promise<Object>}
   */
  async deleteUser(userId) {
    try {
      console.log('🗑️ UserService.deleteUser:', userId);
      const response = await api.delete(ENDPOINTS.USER.DELETE(userId));
      console.log('✅ Usuario eliminado');
      return response;
    } catch (error) {
      console.error('❌ UserService.deleteUser error:', error);
      throw error;
    }
  }

  /**
   * Cambiar contraseña del usuario actual
   * @param {string} currentPassword - Contraseña actual
   * @param {string} newPassword - Nueva contraseña
   * @returns {Promise<Object>}
   */
  async changePassword(currentPassword, newPassword) {
    try {
      console.log('🔒 UserService.changePassword');
      const response = await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      console.log('✅ Contraseña actualizada');
      return response;
    } catch (error) {
      console.error('❌ UserService.changePassword error:', error);
      throw error;
    }
  }

  /**
   * Obtener estadísticas del usuario
   * @param {string} userId - ID del usuario
   * @returns {Promise<Object>}
   */
  async getUserStats(userId) {
    try {
      console.log('📊 UserService.getUserStats:', userId);
      const response = await api.get(`/users/${userId}/stats`);
      console.log('✅ Estadísticas obtenidas');
      return response.data || response;
    } catch (error) {
      console.error('❌ UserService.getUserStats error:', error);
      // Retornar valores por defecto si falla
      return {
        totalMovements: 0,
        totalDistance: 0,
        averageSpeed: 0,
        maxSpeed: 0,
      };
    }
  }
}

// Exportar instancia única
export const userService = new UserService();

// Exportar también la clase
export default userService;
