import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../../services/api';

// Estados de carga globales
const initialState = {
  loading: false,
  error: null,
  networkStatus: {
    isOnline: true,
    lastSync: null,
    pendingRequests: 0,
  },
  cache: {},
};

// Thunk para sincronizar datos offline
export const syncOfflineData = createAsyncThunk(
  'api/syncOfflineData',
  async (_, { rejectWithValue }) => {
    try {
      // Sincronizar movimientos offline
      const movementSync = await MovementService.syncOfflineMovements();
      
      // Sincronizar cola de API offline
      await api.syncOfflineQueue();
      
      return {
        movementsSync: movementSync,
        syncedAt: new Date().toISOString(),
      };
    } catch (error) {
      return rejectWithValue(error.message || 'Error sincronizando datos offline');
    }
  }
);

// Thunk para limpiar cache
export const clearApiCache = createAsyncThunk(
  'api/clearCache',
  async (_, { rejectWithValue }) => {
    try {
      await api.clearCache();
      return true;
    } catch (error) {
      return rejectWithValue(error.message || 'Error limpiando cache');
    }
  }
);

const apiSlice = createSlice({
  name: 'api',
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    updateNetworkStatus: (state, action) => {
      state.networkStatus = {
        ...state.networkStatus,
        ...action.payload,
      };
    },
    incrementPendingRequests: (state) => {
      state.networkStatus.pendingRequests += 1;
      state.loading = state.networkStatus.pendingRequests > 0;
    },
    decrementPendingRequests: (state) => {
      state.networkStatus.pendingRequests = Math.max(0, state.networkStatus.pendingRequests - 1);
      state.loading = state.networkStatus.pendingRequests > 0;
    },
    setCacheData: (state, action) => {
      const { key, data, expiresAt } = action.payload;
      state.cache[key] = {
        data,
        expiresAt,
        cachedAt: Date.now(),
      };
    },
    removeCacheData: (state, action) => {
      delete state.cache[action.payload];
    },
    clearAllCache: (state) => {
      state.cache = {};
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(syncOfflineData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(syncOfflineData.fulfilled, (state, action) => {
        state.loading = false;
        state.networkStatus.lastSync = action.payload.syncedAt;
      })
      .addCase(syncOfflineData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(clearApiCache.fulfilled, (state) => {
        state.cache = {};
      });
  },
});

export const {
  setLoading,
  setError,
  clearError,
  updateNetworkStatus,
  incrementPendingRequests,
  decrementPendingRequests,
  setCacheData,
  removeCacheData,
  clearAllCache,
} = apiSlice.actions;

export default apiSlice.reducer;