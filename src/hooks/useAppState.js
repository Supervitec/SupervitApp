import { useState, useEffect } from 'react';
import { AppState } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { syncOfflineData } from '../store/slices/apiSlice';
import { validateSession } from '../store/slices/authSlice';
import LoggingService from '../services/loggingService';

export const useAppState = () => {
  const dispatch = useDispatch();
  const [appState, setAppState] = useState(AppState.currentState);
  const { isAuthenticated } = useSelector(state => state.auth);
  const { isOnline } = useSelector(state => state.api.networkStatus);

  useEffect(() => {
    const handleAppStateChange = async (nextAppState) => {
      console.log('📱 App State:', appState, '->', nextAppState);
      
      if (appState.match(/inactive|background/) && nextAppState === 'active') {
        // App volvió al foreground
        await LoggingService.info('App returned to foreground');
        
        if (isAuthenticated) {
          // Validar sesión
          dispatch(validateSession());
          
          // Sincronizar datos si hay conexión
          if (isOnline) {
            dispatch(syncOfflineData());
          }
        }
      } else if (nextAppState === 'background') {
        // App fue a background
        await LoggingService.info('App went to background');
        
        // Guardar estado importante
        // (Redux Persist se encarga de esto automáticamente)
      }
      
      setAppState(nextAppState);
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => subscription?.remove();
  }, [appState, dispatch, isAuthenticated, isOnline]);

  return {
    appState,
    isActive: appState === 'active',
    isBackground: appState === 'background',
    isInactive: appState === 'inactive',
  };
};

export default useAppState;