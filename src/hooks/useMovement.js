import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { movementService } from '../services/movementService';
import { useApi } from './useApi';
import { useInAppNotification } from '../context/NotificationProvider';

export const useMovements = (options = {}) => {
  const { 
    autoLoad = true, 
    filters = {},
    cacheKey = 'user_movements' 
  } = options;

  const { makeRequest } = useApi();
  const { showError, showSuccess } = useInAppNotification();
  const user = useSelector(state => state.auth.user);

  const [movements, setMovements] = useState([]);
  const [stats, setStats] = useState({
    totalMovements: 0,
    totalDistance: 0,
    averageDistance: 0,
    totalTime: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadMovements = useCallback(async (newFilters = {}) => {
    try {
      setLoading(true);
      setError(null);
      
      const combinedFilters = { ...filters, ...newFilters };
      const result = await makeRequest(
        () => movementService.getMovements(combinedFilters),
        {
          cacheKey: `${cacheKey}_${JSON.stringify(combinedFilters)}`,
          cacheDuration: 3 * 60 * 1000, // 3 minutos
        }
      );
      
      setMovements(result.data);
      
      // Calcular estadísticas locales
      const localStats = calculateStats(result.data);
      setStats(localStats);
      
      return result.data;
    } catch (err) {
      const errorMessage = err.message || 'Error cargando movimientos';
      setError(errorMessage);
      
      if (!err.message?.includes('cache')) {
        showError('Error', errorMessage);
      }
      
      throw err;
    } finally {
      setLoading(false);
    }
  }, [makeRequest, filters, cacheKey, showError]);

  // Cargar estadísticas del servidor
  const loadStats = useCallback(async (statsFilters = {}) => {
    try {
      const result = await makeRequest(
        () => movementService.getMovementStats(statsFilters),
        {
          cacheKey: `movement_stats_${JSON.stringify(statsFilters)}`,
          cacheDuration: 5 * 60 * 1000, // 5 minutos
        }
      );
      
      setStats(result.data);
      return result.data;
    } catch (err) {
      console.error('Error cargando estadísticas:', err);
      // No mostrar error, usar estadísticas locales
      return stats;
    }
  }, [makeRequest, stats]);

  // Crear nuevo movimiento
  const createMovement = useCallback(async (movementData) => {
    try {
      // Validar datos antes de enviar
      const validation = movementService.validateMovementData(movementData);
      if (!validation.isValid) {
        const errorMsg = Object.values(validation.errors);
        showError('Datos inválidos', errorMsg);
        throw new Error(errorMsg);
      }

      const result = await makeRequest(
        () => movementService.createMovement(movementData),
        { showGlobalLoading: true }
      );
      
      // Agregar a la lista local
      setMovements(prev => [result.data, ...prev]);
      
      // Recalcular estadísticas
      const newStats = calculateStats([result.data, ...movements]);
      setStats(newStats);
      
      showSuccess('Movimiento guardado', 'Tu recorrido se registró correctamente');
      
      return result.data;
    } catch (err) {
      if (err.message.includes('Sin conexión')) {
        showError('Sin conexión', 'El movimiento se guardó localmente');
      } else {
        showError('Error', err.message || 'Error guardando movimiento');
      }
      throw err;
    }
  }, [makeRequest, movements, showError, showSuccess]);

  // Actualizar movimiento
  const updateMovement = useCallback(async (id, updateData) => {
    try {
      const result = await makeRequest(
        () => movementService.updateMovement(id, updateData),
        { showGlobalLoading: true }
      );
      
      // Actualizar en lista local
      setMovements(prev => 
        prev.map(movement => 
          movement.id === id ? { ...movement, ...result.data } : movement
        )
      );
      
      showSuccess('Actualizado', 'Movimiento actualizado correctamente');
      
      return result.data;
    } catch (err) {
      showError('Error', err.message || 'Error actualizando movimiento');
      throw err;
    }
  }, [makeRequest, showError, showSuccess]);

  // Eliminar movimiento
  const deleteMovement = useCallback(async (id) => {
    try {
      await makeRequest(
        () => movementService.deleteMovement(id),
        { showGlobalLoading: true }
      );
      
      // Remover de lista local
      setMovements(prev => prev.filter(movement => movement.id !== id));
      
      // Recalcular estadísticas
      const updatedMovements = movements.filter(m => m.id !== id);
      const newStats = calculateStats(updatedMovements);
      setStats(newStats);
      
      showSuccess('Eliminado', 'Movimiento eliminado correctamente');
      
      return true;
    } catch (err) {
      showError('Error', err.message || 'Error eliminando movimiento');
      throw err;
    }
  }, [makeRequest, movements, showError, showSuccess]);

  // Obtener movimientos por rango de fechas
  const getMovementsByDateRange = useCallback(async (startDate, endDate) => {
    try {
      const result = await makeRequest(
        () => movementService.getMovementsByDateRange(startDate, endDate),
        {
          cacheKey: `movements_range_${startDate}_${endDate}`,
          cacheDuration: 10 * 60 * 1000, // 10 minutos
        }
      );
      
      return result.data;
    } catch (err) {
      showError('Error', err.message || 'Error cargando movimientos');
      throw err;
    }
  }, [makeRequest, showError]);

  // Sincronizar movimientos offline
  const syncOfflineMovements = useCallback(async () => {
    try {
      const result = await movementService.syncOfflineMovements();
      
      if (result.synced > 0) {
        showSuccess(
          'Sincronización completada', 
          `${result.synced} movimientos sincronizados`
        );
        
        // Recargar movimientos
        await loadMovements();
      }
      
      return result;
    } catch (err) {
      showError('Error de sincronización', err.message);
      throw err;
    }
  }, [loadMovements, showError, showSuccess]);

  // Calcular estadísticas localmente
  const calculateStats = useCallback((movementsList) => {
    if (!movementsList || movementsList.length === 0) {
      return {
        totalMovements: 0,
        totalDistance: 0,
        averageDistance: 0,
        totalTime: 0,
      };
    }

    const totalDistance = movementsList.reduce((sum, m) => sum + (m.distancia_recorrida || 0), 0);
    const totalTime = movementsList.reduce((sum, m) => sum + (m.tiempo_total || 0), 0);
    
    return {
      totalMovements: movementsList.length,
      totalDistance: parseFloat(totalDistance.toFixed(2)),
      averageDistance: parseFloat((totalDistance / movementsList.length).toFixed(2)),
      totalTime: totalTime,
    };
  }, []);

  // Limpiar error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Cargar datos inicialmente si autoLoad está activado
  useEffect(() => {
    if (autoLoad && user) {
      loadMovements();
    }
  }, [autoLoad, user]); // Solo loadMovements cuando cambie el user

  return {
    movements,
    stats,
    loading,
    error,
    loadMovements,
    loadStats,
    createMovement,
    updateMovement,
    deleteMovement,
    getMovementsByDateRange,
    syncOfflineMovements,
    clearError,
    refetch: loadMovements,
  };
};

export default useMovements;