import { logoutUser } from '../slices/authSlice';

/**
 * Middleware para manejar la expiración de sesión
 * Escucha errores de autenticación y cierra sesión automáticamente
 */
const authMiddleware = (store) => (next) => (action) => {
  // Detectar errores de autenticación (401, 403)
  if (action.type.includes('/rejected')) {
    const error = action.payload;
    
    // Si el error es de autenticación no autorizada
    if (
      error?.code === 'UNAUTHORIZED' ||
      error?.code === 'TOKEN_EXPIRED' ||
      error?.status === 401
    ) {
      console.warn('⚠️ Sesión expirada, cerrando sesión automáticamente');
      
      // Despachar logout automático
      store.dispatch(logoutUser());
    }
  }

  return next(action);
};

export default authMiddleware;
