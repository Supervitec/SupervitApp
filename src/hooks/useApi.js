import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  incrementPendingRequests, 
  decrementPendingRequests, 
  setCacheData,
  removeCacheData 
} from '../store/slices/apiSlice';
import useNetworkStatus from './useNetworkStatus';

export const useApi = () => {
  const dispatch = useDispatch();
  const { isOnline } = useNetworkStatus();
  const { cache } = useSelector(state => state.api);

  // Función genérica para hacer requests con manejo de estado
  const makeRequest = useCallback(async (
    requestFunction,
    options = {}
  ) => {
    const {
      cacheKey,
      cacheDuration = 5 * 60 * 1000, // 5 minutos por defecto
      showGlobalLoading = true,
      requiresNetwork = true,
    } = options;

    // Verificar cache si se especifica
    if (cacheKey && cache[cacheKey]) {
      const cached = cache[cacheKey];
      if (Date.now() < cached.expiresAt) {
        return { data: cached.data, fromCache: true };
      } else {
        dispatch(removeCacheData(cacheKey));
      }
    }

    // Verificar conectividad si es requerida
    if (requiresNetwork && !isOnline) {
      throw new Error('Sin conexión a internet');
    }

    try {
      if (showGlobalLoading) {
        dispatch(incrementPendingRequests());
      }

      const result = await requestFunction();

      // Cachear resultado si se especifica
      if (cacheKey && result) {
        dispatch(setCacheData({
          key: cacheKey,
          data: result,
          expiresAt: Date.now() + cacheDuration,
        }));
      }

      return { data: result, fromCache: false };
    } catch (error) {
      throw error;
    } finally {
      if (showGlobalLoading) {
        dispatch(decrementPendingRequests());
      }
    }
  }, [dispatch, isOnline, cache]);

  return { makeRequest };
};

// Hook específico para operaciones CRUD
export const useCrudApi = (service, entityName) => {
  const { makeRequest } = useApi();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Obtener lista
  const fetchList = useCallback(async (filters = {}) => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await makeRequest(
        () => service.getList ? service.getList(filters) : service.getAll(filters),
        {
          cacheKey: `${entityName}_list_${JSON.stringify(filters)}`,
          cacheDuration: 2 * 60 * 1000, // 2 minutos
        }
      );
      
      setData(result.data);
      return result.data;
    } catch (err) {
      setError(err.message || 'Error cargando datos');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [makeRequest, service, entityName]);

  // Crear nuevo elemento
  const create = useCallback(async (newData) => {
    try {
      setError(null);
      
      const result = await makeRequest(
        () => service.create(newData),
        { showGlobalLoading: true }
      );
      
      // Actualizar lista local
      setData(prevData => [result.data, ...prevData]);
      
      return result.data;
    } catch (err) {
      setError(err.message || 'Error creando elemento');
      throw err;
    }
  }, [makeRequest, service]);

  // Actualizar elemento
  const update = useCallback(async (id, updateData) => {
    try {
      setError(null);
      
      const result = await makeRequest(
        () => service.update(id, updateData),
        { showGlobalLoading: true }
      );
      
      // Actualizar lista local
      setData(prevData => 
        prevData.map(item => 
          item.id === id ? { ...item, ...result.data } : item
        )
      );
      
      return result.data;
    } catch (err) {
      setError(err.message || 'Error actualizando elemento');
      throw err;
    }
  }, [makeRequest, service]);

  // Eliminar elemento
  const remove = useCallback(async (id) => {
    try {
      setError(null);
      
      await makeRequest(
        () => service.delete(id),
        { showGlobalLoading: true }
      );
      
      // Remover de lista local
      setData(prevData => prevData.filter(item => item.id !== id));
      
      return true;
    } catch (err) {
      setError(err.message || 'Error eliminando elemento');
      throw err;
    }
  }, [makeRequest, service]);

  // Limpiar error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    data,
    loading,
    error,
    fetchList,
    create,
    update,
    remove,
    clearError,
    refetch: fetchList,
  };
};

export default useApi;