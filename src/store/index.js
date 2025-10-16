import { configureStore } from '@reduxjs/toolkit';
import { combineReducers } from '@reduxjs/toolkit';
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Importar reducers
import authReducer from './slices/authSlice';
import movementReducer from './slices/movementSlice';
import apiReducer from './slices/apiSlice';
import notificationReducer from './slices/notificationSlice';
import uiReducer from './slices/uiSlice';
import trackingReducer from './slices/trackingSlice';

// Importar middlewares personalizados
import authMiddleware from './middlewares/authMiddleware';

// ==================== CONFIGURACIÓN DE REDUX PERSIST ====================
const persistConfig = {
  key: 'root',
  version: 1,
  storage: AsyncStorage,
  whitelist: ['auth', 'ui'], // Solo persistir auth y ui
  blacklist: ['api', 'movement', 'notification', 'tracking'], // No persistir estos
};

const rootReducer = combineReducers({
  auth: authReducer,
  movement: movementReducer,
  api: apiReducer,
  notification: notificationReducer,
  ui: uiReducer,
  tracking: trackingReducer,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

// ==================== MIDDLEWARE PERSONALIZADO ====================
const loggingMiddleware = (store) => (next) => (action) => {
  // Solo en desarrollo
  if (__DEV__) {
    if (action.type.includes('/pending')) {
      console.log('🔄 Pending:', action.type);
    } else if (action.type.includes('/fulfilled')) {
      console.log('✅ Success:', action.type);
    } else if (action.type.includes('/rejected')) {
      console.log('❌ Error:', action.type, action.payload);
    }
  }
  return next(action);
};

// ==================== CONFIGURAR STORE ====================
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignorar acciones de redux-persist
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    })
      .concat(loggingMiddleware)
      .concat(authMiddleware),
  devTools: __DEV__, // Solo en desarrollo
});

export const persistor = persistStore(store);
console.log('✅ Redux Store configurado');
