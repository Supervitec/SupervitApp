import { api } from '../../src/services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MovementService from '../../src/services/movementService';

// Mocks
jest.mock('@react-native-async-storage/async-storage');
jest.mock('@react-native-community/netinfo');

describe('API Integration Tests', () => {
  beforeEach(() => {
    // Limpiar mocks antes de cada test
    jest.clearAllMocks();
    AsyncStorage.getItem.mockClear();
    AsyncStorage.setItem.mockClear();
  });

  describe('Authentication Flow', () => {
    it('should add auth token to requests', async () => {
      const mockToken = 'test-token-123';
      AsyncStorage.getItem.mockResolvedValue(mockToken);

      // Mock de axios
      const mockAxios = {
        request: jest.fn().mockResolvedValue({ data: { success: true } }),
      };
      
      // Interceptar request y verificar token
      const requestConfig = {
        method: 'GET',
        url: '/test',
        headers: {},
      };

      // Simular interceptor
      await api.client.interceptors.request.handlers.fulfilled(requestConfig);

      expect(requestConfig.headers.Authorization).toBe(`Bearer ${mockToken}`);
    });

    it('should handle token refresh on 401', async () => {
      const mockRefreshToken = 'refresh-token-123';
      const mockNewToken = 'new-token-456';
      
      AsyncStorage.getItem
        .mockResolvedValueOnce(null) // auth token
        .mockResolvedValueOnce(mockRefreshToken); // refresh token
      
      // Mock de response 401
      const mockError = {
        response: { status: 401 },
        config: { _retry: undefined },
      };

      // Mock de refresh exitoso
      api.post = jest.fn().mockResolvedValue({ 
        token: mockNewToken,
        refresh_token: 'new-refresh-token' 
      });

      // Verificar que se guarde el nuevo token
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('@auth_token', mockNewToken);
    });
  });

  describe('Movement Service', () => {
    it('should create movement successfully', async () => {
      const mockMovementData = {
        start_location: { latitude: 4.6097, longitude: -74.0817 },
        end_location: { latitude: 4.6117, longitude: -74.0837 },
        distancia_recorrida: 2.5,
        tiempo_total: 30,
        velocidad_promedio: 25,
        velocidad_maxima: 35,
      };

      const mockResponse = {
        id: 'movement-123',
        ...mockMovementData,
      };

      api.post = jest.fn().mockResolvedValue(mockResponse);

      const result = await MovementService.createMovement(mockMovementData);

      expect(api.post).toHaveBeenCalledWith('/movements', expect.objectContaining({
        start_location: mockMovementData.start_location,
        end_location: mockMovementData.end_location,
        distancia_recorrida: 2.5,
      }));

      expect(result).toEqual(mockResponse);
    });

    it('should save movement offline when network fails', async () => {
      const mockMovementData = {
        start_location: { latitude: 4.6097, longitude: -74.0817 },
        end_location: { latitude: 4.6117, longitude: -74.0837 },
        distancia_recorrida: 2.5,
      };

      // Mock de error de red
      const networkError = new Error('Network Error');
      networkError.code = 'NETWORK_ERROR';
      
      api.post = jest.fn().mockRejectedValue(networkError);
      
      AsyncStorage.getItem.mockResolvedValue('[]'); // Array vacío de movimientos offline
      AsyncStorage.setItem.mockResolvedValue();

      await expect(MovementService.createMovement(mockMovementData)).rejects.toThrow('Sin conexión');

      // Verificar que se guardó offline
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        '@offline_movements',
        expect.stringContaining('"createdOffline":true')
      );
    });

    it('should sync offline movements when online', async () => {
      const mockOfflineMovements = [
        {
          id: 'offline_123',
          start_location: { latitude: 4.6097, longitude: -74.0817 },
          end_location: { latitude: 4.6117, longitude: -74.0837 },
          distancia_recorrida: 2.5,
          createdOffline: true,
        },
      ];

      AsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockOfflineMovements));
      api.post = jest.fn().mockResolvedValue({ id: 'synced-123' });
      AsyncStorage.setItem.mockResolvedValue();

      const result = await MovementService.syncOfflineMovements();

      expect(result.synced).toBe(1);
      expect(result.failed).toBe(0);
      expect(api.post).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Handling', () => {
    it('should handle different error types correctly', () => {
      const testCases = [
        {
          error: { response: { status: 400, data: { message: 'Bad Request' } } },
          expectedCode: 'VALIDATION_ERROR',
        },
        {
          error: { response: { status: 401, data: { message: 'Unauthorized' } } },
          expectedCode: 'UNAUTHORIZED',
        },
        {
          error: { response: { status: 403, data: { message: 'Forbidden' } } },
          expectedCode: 'FORBIDDEN',
        },
        {
          error: { response: { status: 500, data: { message: 'Server Error' } } },
          expectedCode: 'SERVER_ERROR',
        },
        {
          error: { code: 'ECONNABORTED' },
          expectedCode: 'TIMEOUT',
        },
        {
          error: { message: 'Network Error' },
          expectedCode: 'NETWORK_ERROR',
        },
      ];

      testCases.forEach(({ error, expectedCode }) => {
        const handledError = api.handleError(error);
        expect(handledError.code).toBe(expectedCode);
      });
    });
  });

  describe('Caching', () => {
    it('should return cached data when available', async () => {
      const cacheKey = 'test_cache_key';
      const cachedData = { 
        data: [{ id: 1, name: 'Test' }],
        expiresAt: Date.now() + 10000,
        cachedAt: Date.now() - 1000,
      };

      AsyncStorage.getItem.mockResolvedValue(JSON.stringify(cachedData));

      // Simular hook useApi
      const mockRequestFunction = jest.fn();
      
      // El cache debería retornar los datos sin llamar a la función
      const result = await api.getFromCache(cacheKey);
      
      expect(result).toEqual(cachedData);
      expect(mockRequestFunction).not.toHaveBeenCalled();
    });

    it('should fetch fresh data when cache expired', async () => {
      const cacheKey = 'test_cache_key';
      const expiredData = { 
        data: [{ id: 1, name: 'Test' }],
        expiresAt: Date.now() - 10000, // Expirado
        cachedAt: Date.now() - 20000,
      };

      AsyncStorage.getItem.mockResolvedValue(JSON.stringify(expiredData));

      // Debería remover el cache expirado
      const result = await api.getFromCache(cacheKey);
      
      expect(result).toBeNull();
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('@cache_test_cache_key');
    });
  });
});