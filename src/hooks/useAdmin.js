import { useState, useCallback } from 'react';
import AdminService from '../services/adminService';
import { useApi } from './useApi';
import { useInAppNotification } from '../context/NotificationProvider';

export const useAdmin = () => {
  const { makeRequest } = useApi();
  const { showError, showSuccess } = useInAppNotification();

  const [dashboardStats, setDashboardStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    todayMovements: 0,
    totalMovements: 0,
    avgMovementsPerUser: 0,
    topRegion: '',
    systemHealth: 100,
  });
  const [users, setUsers] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Cargar estadísticas del dashboard
  const loadDashboardStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await makeRequest(
        () => AdminService.getDashboardStats(),
        {
          cacheKey: 'admin_dashboard_stats',
          cacheDuration: 2 * 60 * 1000, // 2 minutos
        }
      );
      
      setDashboardStats(result.data);
      return result.data;
    } catch (err) {
      const errorMessage = err.message || 'Error cargando estadísticas';
      setError(errorMessage);
      showError('Error', errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [makeRequest, showError]);

  // Cargar actividad reciente
  const loadRecentActivity = useCallback(async (limit = 10) => {
    try {
      const result = await makeRequest(
        () => AdminService.getRecentActivity(limit),
        {
          cacheKey: `admin_recent_activity_${limit}`,
          cacheDuration: 1 * 60 * 1000, // 1 minuto
        }
      );
      
      setRecentActivity(result.data);
      return result.data;
    } catch (err) {
      console.error('Error cargando actividad reciente:', err);
      return [];
    }
  }, [makeRequest]);

  // Cargar usuarios
  const loadUsers = useCallback(async (filters = {}) => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await makeRequest(
        () => AdminService.getAllUsers(filters),
        {
          cacheKey: `admin_users_${JSON.stringify(filters)}`,
          cacheDuration: 3 * 60 * 1000, // 3 minutos
        }
      );
      
      setUsers(result.data);
      return result.data;
    } catch (err) {
      const errorMessage = err.message || 'Error cargando usuarios';
      setError(errorMessage);
      showError('Error', errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [makeRequest, showError]);

  // Obtener detalles de usuario
  const getUserDetails = useCallback(async (userId) => {
    try {
      const result = await makeRequest(
        () => AdminService.getUserDetails(userId),
        {
          cacheKey: `admin_user_details_${userId}`,
          cacheDuration: 5 * 60 * 1000, // 5 minutos
        }
      );
      
      return result.data;
    } catch (err) {
      showError('Error', err.message || 'Error cargando detalles del usuario');
      throw err;
    }
  }, [makeRequest, showError]);

  // Obtener estadísticas de usuario
  const getUserStats = useCallback(async (userId) => {
    try {
      const result = await makeRequest(
        () => AdminService.getUserStats(userId),
        {
          cacheKey: `admin_user_stats_${userId}`,
          cacheDuration: 5 * 60 * 1000, // 5 minutos
        }
      );
      
      return result.data;
    } catch (err) {
      showError('Error', err.message || 'Error cargando estadísticas del usuario');
      throw err;
    }
  }, [makeRequest, showError]);

  // Activar/desactivar usuario
  const toggleUserStatus = async () => {
  try {
    console.log('🔄 Toggleando estado del usuario:', userId);
    const result = await adminService.toggleUserStatus(userId);
    
    if (result.success) {
      const message = result.simulated 
        ? 'Estado del usuario actualizado (simulación)' 
        : `Usuario ${usuario.activo ? 'desactivado' : 'activado'} correctamente`;
        
      Alert.alert('Estado Actualizado', message);
      loadUserDetails(); // Recargar datos
    } else {
      throw new Error(result.error || 'Error desconocido');
    }
  } catch (error) {
    console.error('❌ Error toggleUserStatus:', error);
    Alert.alert('Error', 'No se pudo actualizar el estado del usuario');
  }
};

  // Eliminar usuario
  const deleteUser = useCallback(async (userId) => {
    try {
      const result = await makeRequest(
        () => AdminService.deleteUser(userId),
        { showGlobalLoading: true }
      );
      
      // Remover de lista local
      setUsers(prevUsers => prevUsers.filter(user => user._id !== userId));
      
      showSuccess('Usuario eliminado', 'El usuario se eliminó correctamente');
      
      return result.data;
    } catch (err) {
      showError('Error', err.message || 'Error eliminando usuario');
      throw err;
    }
  }, [makeRequest, showError, showSuccess]);

  // Obtener reportes por rango de fechas
  const getMovementsByDateRange = useCallback(async (startDate, endDate, filters = {}) => {
    try {
      const result = await makeRequest(
        () => AdminService.getMovementsByDateRange(startDate, endDate, filters),
        {
          cacheKey: `admin_movements_${startDate}_${endDate}_${JSON.stringify(filters)}`,
          cacheDuration: 5 * 60 * 1000, // 5 minutos
        }
      );
      
      return result.data;
    } catch (err) {
      showError('Error', err.message || 'Error cargando reportes');
      throw err;
    }
  }, [makeRequest, showError]);

  // Exportar datos
  const exportData = useCallback(async (startDate, endDate, options = {}) => {
    try {
      const result = await makeRequest(
        () => AdminService.exportMovementsExcel(startDate, endDate, options),
        { 
          showGlobalLoading: true,
          requiresNetwork: true 
        }
      );
      
      showSuccess('Exportación completada', 'Los datos se exportaron correctamente');
      
      return result.data;
    } catch (err) {
      showError('Error de exportación', err.message || 'Error exportando datos');
      throw err;
    }
  }, [makeRequest, showError, showSuccess]);

  // Obtener estadísticas por región
  const getRegionStats = useCallback(async () => {
    try {
      const result = await makeRequest(
        () => AdminService.getRegionStats(),
        {
          cacheKey: 'admin_region_stats',
          cacheDuration: 10 * 60 * 1000, // 10 minutos
        }
      );
      
      return result.data;
    } catch (err) {
      showError('Error', err.message || 'Error cargando estadísticas por región');
      throw err;
    }
  }, [makeRequest, showError]);

  // Limpiar error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    dashboardStats,
    users,
    recentActivity,
    loading,
    error,
    loadDashboardStats,
    loadRecentActivity,
    loadUsers,
    getUserDetails,
    getUserStats,
    toggleUserStatus,
    deleteUser,
    getMovementsByDateRange,
    exportData,
    getRegionStats,
    clearError,
  };
};

export default useAdmin;