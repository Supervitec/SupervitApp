// src/store/middlewares/apiMiddleware.js
import { logout } from '../slices/authSlice'; // Importa actions, no store

const apiMiddleware = (store) => (next) => (action) => {
  // Asume que usas createAsyncThunk para API calls; intercepta rejected
  if (action.type.endsWith('/rejected')) {
    const error = action.payload;
    if (error?.code === 'UNAUTHORIZED') {
      store.dispatch(logout()); // Dispatch logout
    } else if (error?.code === 'NETWORK_ERROR') {
      // Maneja offline, e.g., update network status
      store.dispatch({ type: 'api/updateNetworkStatus', payload: { isOnline: false } });
    }
  }
  return next(action);
};

export default apiMiddleware;
