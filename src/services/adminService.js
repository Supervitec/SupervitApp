import { api } from './api';
import { ENDPOINTS } from '../config/api.config';

/**
 * Servicio de administración
 * Maneja operaciones exclusivas para administradores
 */
class AdminService {
  /**
   * Obtener estadísticas del dashboard
   * @returns {Promise<Object>}
   */
  async getDashboardStats() {
    try {
      console.log('📊 AdminService.getDashboardStats');

      const response = await api.get(ENDPOINTS.ADMIN.DASHBOARD_STATS);
      
      console.log('✅ Estadísticas obtenidas');
      return response;
    } catch (error) {
      console.error('❌ AdminService.getDashboardStats error:', error);
      throw error;
    }
  }

  /**
   * Obtener lista de usuarios (admin)
   * @param {Object} filters - Filtros opcionales
   * @returns {Promise<Array>}
   */
  async getUsers(filters = {}) {
    try {
      console.log('👥 AdminService.getUsers', filters);

      const response = await api.get(ENDPOINTS.ADMIN.USERS, {
        params: filters,
      });
      
      console.log('✅ Usuarios obtenidos:', response.length || 0);
      return response;
    } catch (error) {
      console.error('❌ AdminService.getUsers error:', error);
      throw error;
    }
  }

  /**
   * Obtener detalles de un usuario
   * @param {string} userId 
   * @returns {Promise<Object>}
   */
  async getUserDetails(userId) {
  try {
    console.log('👤 AdminService.getUserDetails:', userId);
    const response = await api.get(ENDPOINTS.USER.DETAIL(userId));
    console.log('✅ Detalles de usuario obtenidos');
    return response.user || response.data || response;
  } catch (error) {
    console.error('❌ AdminService.getUserDetails error:', error);
    throw error;
  }
}

  /**
 * Obtener estadísticas de un usuario específico
 * @param {string} userId - ID del usuario
 * @returns {Promise}
 */

async getUserStats(userId) {
  try {
    console.log('📊 AdminService.getUserStats:', userId);
    const response = await api.get(`${ENDPOINTS.USER.DETAIL(userId)}/stats`);
    console.log('✅ Estadísticas de usuario obtenidas:', response);
    return response.data || response;
  } catch (error) {
    console.error('❌ AdminService.getUserStats error:', error);
    throw error;
  }
}

/**
 * Obtener movimientos de un usuario específico
 * @param {string} userId - ID del usuario
 * @param {Object} filters - Filtros opcionales
 * @returns {Promise}
 */
async getUserMovements(userId, filters = {}) {
  try {
    console.log('📍 AdminService.getUserMovements:', userId, filters);
    const response = await api.get(`${ENDPOINTS.USER.DETAIL(userId)}/movements`, {
      params: filters,
    });
    console.log('✅ Movimientos de usuario obtenidos:', response);
    // Extraer solo el array de data
    return response.data || response || [];
  } catch (error) {
    console.error('❌ AdminService.getUserMovements error:', error);
    throw error;
  }
}

  /**
   * Actualizar usuario 
   * @param {string} userId - ID del usuario
   * @param {Object} updateData - Datos a actualizar
   * @returns {Promise<Object>}
   */
  async updateUser(userId, updateData) {
    try {
      console.log('✏️ AdminService.updateUser:', userId);

      const response = await api.put(ENDPOINTS.USER.DETAIL(userId), updateData);
      
      console.log('Usuario actualizado');
      return response;
    } catch (error) {
      console.error('AdminService.updateUser error:', error);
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
      console.log('🗑️ AdminService.deleteUser:', userId);

      const response = await api.delete(ENDPOINTS.USER.DELETE(userId));
      
      console.log('✅ Usuario eliminado');
      return response;
    } catch (error) {
      console.error('AdminService.deleteUser error:', error);
      throw error;
    }
  }

  /**
   * Activar/Desactivar usuario
   * @param {string} userId - ID del usuario
   * @returns {Promise<Object>}
   */
  async toggleUserStatus(userId) {
    try {
      console.log('🔄 AdminService.toggleUserStatus:', userId);

      const response = await api.patch(ENDPOINTS.USER.TOGGLE_STATUS(userId));
      
      console.log('Estado de usuario cambiado');
      return response;
    } catch (error) {
      console.error('AdminService.toggleUserStatus error:', error);
      throw error;
    }
  }

  /**
   * Obtener todos los movimientos (admin)
   * @param {Object} filters - Filtros opcionales
   * @returns {Promise<Array>}
   */
  async getAllMovements(filters = {}) {
    try {
      console.log('AdminService.getAllMovements', filters);

      const response = await api.get(ENDPOINTS.ADMIN.MOVEMENTS, {
        params: filters,
      });
      
      console.log('Movimientos obtenidos:', response.length || 0);
      return response;
    } catch (error) {
      console.error('AdminService.getAllMovements error:', error);
      throw error;
    }
  }

  /**
   * Cambiar contraseña de un usuario
   * @param {string} userId - ID del usuario
   * @param {string} newPassword - Nueva contraseña
   * @returns {Promise}
   */
  async changeUserPassword(userId, newPassword) {
    try {
      console.log(`🔐 Cambiando contraseña del usuario: ${userId}`);
      const response = await api.post('/admin/change-user-password', {
        userId,
        newPassword,
      });
      console.log('✅ Contraseña cambiada:', response);
      return response;
    } catch (error) {
      console.error('❌ Error cambiando contraseña:', error);
      throw error;
    }
  }

  // ===== SISTEMA =====
  
  /**
   * Exportar todos los datos del sistema
   * @returns {Promise}
   */
  async exportAllData() {
    try {
      console.log('📤 Exportando todos los datos...');
      const response = await api.post('/admin/export-all-data');
      console.log('✅ Datos exportados:', response);
      return response;
    } catch (error) {
      console.error('❌ Error exportando datos:', error);
      throw error;
    }
  }

  /**
   * Reiniciar sistema
   * @returns {Promise}
   */
  async resetSystem() {
    try {
      console.log('🔄 Reiniciando sistema...');
      const response = await api.post('/admin/reset-system');
      console.log('✅ Sistema reiniciado:', response);
      return response;
    } catch (error) {
      console.error('❌ Error reiniciando sistema:', error);
      throw error;
    }
  }

  /**
 * Obtener movimientos por rango de fechas
 * @param {string} startDate - Fecha inicio (YYYY-MM-DD)
 * @param {string} endDate - Fecha fin (YYYY-MM-DD)
 * @returns {Promise<Array>}
 */
async getMovementsByDateRange(startDate, endDate) {
  try {
    console.log('AdminService.getMovementsByDateRange:', { startDate, endDate });

    const response = await api.get(ENDPOINTS.MOVEMENTS.LIST, {
      params: { 
        startDate, 
        endDate 
      },
    });
    
    console.log('Movimientos obtenidos:', response.length || 0);
    return response;
  } catch (error) {
    console.error('AdminService.getMovementsByDateRange error:', error);
    throw error;
  }
}

  /**
   * Exportar reporte
   * @param {Object} params - Parámetros del reporte
   * @returns {Promise<Blob>}
   */
  async exportReport(params = {}) {
    try {
      console.log('AdminService.exportReport', params);

      const response = await api.get(ENDPOINTS.ADMIN.EXPORT_REPORT, {
        params,
        responseType: 'blob', // Para archivos
      });
      
      console.log('Reporte exportado');
      return response;
    } catch (error) {
      console.error('AdminService.exportReport error:', error);
      throw error;
    }
  }

  /**
   * Obtener estadísticas por región
   * @param {string} region - Región (caldas, quindio, risaralda)
   * @returns {Promise<Object>}
   */
  async getRegionStats(region) {
    try {
      console.log(' AdminService.getRegionStats:', region);

      const response = await api.get(`${ENDPOINTS.ADMIN.DASHBOARD_STATS}?region=${region}`);
      
      console.log('Estadísticas de región obtenidas');
      return response;
    } catch (error) {
      console.error('AdminService.getRegionStats error:', error);
      throw error;
    }
  }

  /**
   * Obtener estadísticas por periodo
   * @param {string} startDate - Fecha inicio (YYYY-MM-DD)
   * @param {string} endDate - Fecha fin (YYYY-MM-DD)
   * @returns {Promise<Object>}
   */
  async getStatsByPeriod(startDate, endDate) {
    try {
      console.log('AdminService.getStatsByPeriod:', { startDate, endDate });

      const response = await api.get(ENDPOINTS.ADMIN.DASHBOARD_STATS, {
        params: { startDate, endDate },
      });
      
      console.log('Estadísticas por periodo obtenidas');
      return response;
    } catch (error) {
      console.error('AdminService.getStatsByPeriod error:', error);
      throw error;
    }
  }

  /**
   * Buscar usuarios con filtros avanzados
   * @param {Object} searchParams - Parámetros de búsqueda
   * @returns {Promise<Array>}
   */
  async searchUsers(searchParams) {
    try {
      console.log('AdminService.searchUsers:', searchParams);

      const queryParams = new URLSearchParams();
      
      Object.keys(searchParams).forEach(key => {
        if (searchParams[key] !== null && searchParams[key] !== undefined && searchParams[key] !== '') {
          queryParams.append(key, searchParams[key]);
        }
      });

      const response = await api.get(`${ENDPOINTS.ADMIN.USERS}?${queryParams.toString()}`);
      
      console.log('Búsqueda completada:', response.length || 0);
      return response;
    } catch (error) {
      console.error('AdminService.searchUsers error:', error);
      throw error;
    }
  }

  /**
   * Obtener actividad reciente del sistema
   * @param {number} limit - Límite de resultados
   * @returns {Promise<Array>}
   */
  async getRecentActivity(limit = 10) {
    try {
      console.log('AdminService.getRecentActivity');

      const response = await api.get(`${ENDPOINTS.ADMIN.DASHBOARD_STATS}/recent-activity`, {
        params: { limit },
      });
      
      console.log('Actividad reciente obtenida');
      return response;
    } catch (error) {
      console.error('AdminService.getRecentActivity error:', error);
      throw error;
    }
  }

  /**
   * Crear nuevo usuario (admin)
   * @param {Object} userData - Datos del usuario
   * @returns {Promise<Object>}
   */
  /**
 * Crear nuevo usuario
 * @param {Object} userData - Datos del usuario
 * @returns {Promise}
 */
async createUser(userData) {
  try {
    console.log('👤 Creando nuevo usuario:', userData.correo_electronico);
    const response = await api.post('/admin/users/create', {
      ...userData,
      correo_electronico: userData.correo_electronico.toLowerCase().trim(),
    });
    console.log('✅ Usuario creado:', response);
    return response;
  } catch (error) {
    console.error('❌ Error creando usuario:', error);
    throw error;
  }
}

  /**
   * Generar reporte personalizado
   * @param {Object} reportConfig - Configuración del reporte
   * @returns {Promise<Object>}
   */
  async generateCustomReport(reportConfig) {
    try {
      console.log('AdminService.generateCustomReport', reportConfig);

      const response = await api.post(`${ENDPOINTS.ADMIN.EXPORT_REPORT}/custom`, reportConfig);
      
      console.log('Reporte personalizado generado');
      return response;
    } catch (error) {
      console.error('AdminService.generateCustomReport error:', error);
      throw error;
    }
  }

  async getAdminConfig() {
  try {
    console.log('📋 Obteniendo configuración de administrador');
    const response = await api.get('/admin/config');
    console.log('✅ Configuración obtenida:', response.data);
    return response.data.config;
  } catch (error) {
    console.error('❌ Error obteniendo configuración:', error);
    throw error;
  }
}

/**
 * Actualizar configuración del administrador
 * @param {string} setting - Nombre de la configuración
 * @param {boolean} value - Nuevo valor
 */
async updateAdminConfig(setting, value) {
  try {
    console.log(`⚙️ Actualizando ${setting} a ${value}`);
    const response = await api.put('/admin/config', {
      setting,
      value,
    });
    console.log('✅ Configuración actualizada:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Error actualizando configuración:', error);
    throw error;
  }
}


async exportMovementsExcel(movements, filename = 'reporte.xlsx') {
    try {
      console.log('Exportando movimientos a Excel:', movements?.length || 0);
      
      // Validar que movements sea un array
      const movementsArray = Array.isArray(movements)
        ? movements
        : (movements?.movements && Array.isArray(movements.movements)
          ? movements.movements
          : (movements?.data && Array.isArray(movements.data)
            ? movements.data
            : []));

      if (movementsArray.length === 0) {
        return {
          success: false,
          message: 'No hay movimientos para exportar'
        };
      }

      // Preparar datos para Excel
      const excelData = movementsArray.map(mov => ({
        'Fecha': mov.fecha || mov.created_at || 'N/A',
        'Usuario': mov.user_id?.nombre_completo || 'N/A',
        'Región': mov.region || mov.user_id?.region || 'N/A',
        'Transporte': mov.user_id?.transporte || 'N/A',
        'Distancia (km)': mov.distancia_recorrida?.toFixed(2) || '0',
        'Tiempo (min)': mov.tiempo_total ? (mov.tiempo_total / 60).toFixed(0) : '0',
        'Velocidad Promedio (km/h)': mov.velocidad_promedio?.toFixed(1) || '0',
        'Velocidad Máxima (km/h)': mov.velocidad_maxima?.toFixed(1) || '0',
        'Lugar Inicio': mov.lugar_start || 'N/A',
        'Lugar Fin': mov.lugar_end || 'N/A',
      }));

      console.log('Datos preparados para exportar:', excelData.length);

      return {
        success: true,
        data: excelData,
        message: `${excelData.length} movimientos preparados para exportar`
      };
    } catch (error) {
      console.error('Error exportando a Excel:', error);
      return {
        success: false,
        error: error.message,
        message: 'Error al preparar la exportación'
      };
    }
  }

  /**
   * Obtener configuración del administrador
   * @returns {Promise}
   */
  async getAdminConfig() {
    try {
      console.log('📋 Obteniendo configuración de administrador');
      const response = await api.get('/admin/config');
      console.log('✅ Configuración obtenida:', response);
      return response.config;
    } catch (error) {
      console.error('❌ Error obteniendo configuración:', error);
      throw error;
    }
  }

  /**
   * Actualizar configuración del administrador
   * @param {string} setting - Nombre de la configuración
   * @param {boolean} value - Nuevo valor
   * @returns {Promise}
   */
  async updateAdminConfig(setting, value) {
    try {
      console.log(`⚙️ Actualizando ${setting} a ${value}`);
      const response = await api.put('/admin/config', {
        setting,
        value,
      });
      console.log('✅ Configuración actualizada:', response);
      return response;
    } catch (error) {
      console.error('❌ Error actualizando configuración:', error);
      throw error;
    }
  }

  // ===== SEGURIDAD =====
  
  /**
   * Cambiar contraseña de un usuario
   * @param {string} userId - ID del usuario
   * @param {string} newPassword - Nueva contraseña
   * @returns {Promise}
   */
  async changeUserPassword(userId, newPassword) {
    try {
      console.log(`🔐 Cambiando contraseña del usuario: ${userId}`);
      const response = await api.post('/admin/change-user-password', {
        userId,
        newPassword,
      });
      console.log('✅ Contraseña cambiada:', response);
      return response;
    } catch (error) {
      console.error('❌ Error cambiando contraseña:', error);
      throw error;
    }
  }

  // ===== GESTIÓN DE USUARIOS =====
  
  /**
   * Obtener todos los usuarios para gestión
   * @param {string} search - Término de búsqueda
   * @returns {Promise}
   */
  async getAllUsersForManagement(search = '') {
    try {
      console.log('👥 Obteniendo usuarios para gestión');
      const response = await api.get('/admin/users/management', {
        params: { search }
      });
      console.log('✅ Usuarios obtenidos:', response);
      return response;
    } catch (error) {
      console.error('❌ Error obteniendo usuarios:', error);
      throw error;
    }
  }

  /**
   * Editar usuario
   * @param {string} userId - ID del usuario
   * @param {Object} userData - Datos a actualizar
   * @returns {Promise}
   */
  async editUser(userId, userData) {
    try {
      console.log(`✏️ Editando usuario: ${userId}`, userData);
      const response = await api.put(`/admin/users/edit/${userId}`, userData);
      console.log('✅ Usuario editado:', response);
      return response;
    } catch (error) {
      console.error('❌ Error editando usuario:', error);
      throw error;
    }
  }

  /**
   * Eliminar usuario permanentemente
   * @param {string} userId - ID del usuario
   * @returns {Promise}
   */
  async deleteUser(userId) {
    try {
      console.log(`🗑️ Eliminando usuario: ${userId}`);
      const response = await api.delete(`/admin/users/delete/${userId}`);
      console.log('✅ Usuario eliminado:', response);
      return response;
    } catch (error) {
      console.error('❌ Error eliminando usuario:', error);
      throw error;
    }
  }

  // ===== SISTEMA =====
  
  /**
   * Exportar todos los datos del sistema
   * @returns {Promise}
   */
  async exportAllData() {
    try {
      console.log('📤 Exportando todos los datos...');
      const response = await api.post('/admin/export-all-data');
      console.log('✅ Datos exportados:', response);
      return response;
    } catch (error) {
      console.error('❌ Error exportando datos:', error);
      throw error;
    }
  }

  /**
   * Reiniciar sistema (limpiar caché)
   * @returns {Promise}
   */
  async resetSystem() {
    try {
      console.log('🔄 Reiniciando sistema...');
      const response = await api.post('/admin/reset-system');
      console.log('✅ Sistema reiniciado:', response);
      return response;
    } catch (error) {
      console.error('❌ Error reiniciando sistema:', error);
      throw error;
    }
  }
}

const adminServiceInstance = new AdminService();
export default adminServiceInstance;
export { adminServiceInstance as adminService };