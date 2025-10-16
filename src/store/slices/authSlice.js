import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authService } from '../../services/authService';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ==================== ASYNC THUNKS ====================

/**
 * Login de usuario
 */
export const loginUser = createAsyncThunk(
  'auth/login',
  async ({ correo_electronico, contrasena }, { rejectWithValue }) => {
    try {
      console.log('🔐 authSlice.loginUser:', correo_electronico);
      const response = await authService.login(correo_electronico, contrasena);
      return response; // { token, refresh_token, usuario }
    } catch (error) {
      console.error('❌ authSlice.loginUser error:', error);
      return rejectWithValue(error.response?.data || { message: error.message });
    }
  }
);

/**
 * Registro de usuario
 */
export const registerUser = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      console.log('📝 authSlice.registerUser:', userData.correo_electronico);
      const response = await authService.register(userData);
      return response;
    } catch (error) {
      console.error('❌ authSlice.registerUser error:', error);
      return rejectWithValue(error.response?.data || { message: error.message });
    }
  }
);

/**
 * Logout de usuario
 */
export const logoutUser = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      console.log('👋 authSlice.logoutUser');
      await authService.logout();
      return true;
    } catch (error) {
      console.error('❌ authSlice.logoutUser error:', error);
      return rejectWithValue(error.response?.data || { message: error.message });
    }
  }
);

/**
 * Cargar sesión guardada
 */
export const loadStoredUser = createAsyncThunk(
  'auth/loadStored',
  async (_, { rejectWithValue }) => {
    try {
      console.log('🔍 authSlice.loadStoredUser');
      const session = await authService.loadStoredSession();
      
      if (!session) {
        return rejectWithValue({ message: 'No hay sesión guardada' });
      }
      
      return {
        token: session.token,
        refresh_token: session.refresh_token,
        usuario: session.user,
      };
    } catch (error) {
      console.error('❌ authSlice.loadStoredUser error:', error);
      return rejectWithValue({ message: error.message });
    }
  }
);

/**
 * Solicitar recuperación de contraseña
 */
export const forgotPassword = createAsyncThunk(
  'auth/forgotPassword',
  async (correo_electronico, { rejectWithValue }) => {
    try {
      console.log('📧 authSlice.forgotPassword:', correo_electronico);
      const response = await authService.forgotPassword(correo_electronico);
      return response;
    } catch (error) {
      console.error('❌ authSlice.forgotPassword error:', error);
      return rejectWithValue(error.response?.data || { message: error.message });
    }
  }
);

// ==================== SLICE ====================

const initialState = {
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  loading: false,
  error: null,
  message: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // Actions síncronos
    clearError: (state) => {
      state.error = null;
    },
    clearMessage: (state) => {
      state.message = null;
    },
    updateUser: (state, action) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
    setCredentials: (state, action) => {
      const { user, token, refresh_token } = action.payload;
      state.user = user;
      state.token = token;
      state.refreshToken = refresh_token;
      state.isAuthenticated = true;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // ========== LOGIN ==========
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.usuario;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refresh_token;
        state.isAuthenticated = true;
        state.message = 'Inicio de sesión exitoso';
        console.log('✅ Login exitoso:', action.payload.usuario.correo_electronico);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
        console.error('❌ Login falló:', action.payload);
      });

    // ========== REGISTER ==========
    builder
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.usuario;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refresh_token;
        state.isAuthenticated = true;
        state.message = 'Registro exitoso';
        console.log('✅ Registro exitoso:', action.payload.usuario.correo_electronico);
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
        console.error('❌ Registro falló:', action.payload);
      });

    // ========== LOGOUT ==========
    builder
      .addCase(logoutUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        // Resetear todo el estado
        state.loading = false;
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
        state.error = null;
        state.message = 'Sesión cerrada';
        console.log('✅ Logout exitoso');
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        // Aún así cerrar sesión localmente
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
      });

    // ========== LOAD STORED USER ==========
    builder
      .addCase(loadStoredUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(loadStoredUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.usuario;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refresh_token;
        state.isAuthenticated = true;
        console.log('✅ Sesión restaurada');
      })
      .addCase(loadStoredUser.rejected, (state) => {
        state.loading = false;
        state.isAuthenticated = false;
        state.error = null;
        console.log('No se puede restaurar la sesión debido a que esta no ha sido encontrada.')
      });

    // ========== FORGOT PASSWORD ==========
    builder
      .addCase(forgotPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.message = null;
      })
      .addCase(forgotPassword.fulfilled, (state) => {
        state.loading = false;
        state.message = 'Email de recuperación enviado';
      })
      .addCase(forgotPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

// ==================== EXPORTS ====================


// Selectores
export const selectCurrentUser = (state) => state.auth.user;
export const selectCurrentToken = (state) => state.auth.token;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectAuthLoading = (state) => state.auth.loading;
export const selectAuthError = (state) => state.auth.error;


export const { 
  clearError, 
  clearMessage, 
  updateUser, 
  setCredentials 
} = authSlice.actions;

export { 
  logoutUser as logout,  
};


export default authSlice.reducer;
