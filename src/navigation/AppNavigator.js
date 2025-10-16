import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { NavigationContainer } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { loadStoredUser } from '../store/slices/authSlice';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import AdminNavigator from './AdminNavigator';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { colors } from '../styles/colors';

const AppNavigator = () => {
  const dispatch = useDispatch();
  const { isAuthenticated, loading, user } = useSelector(state => state.auth);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
  const initializeApp = async () => {
    console.log('🚢 AppNavigator: Iniciando...');
    console.log('🔐 Estado auth actual:', { isAuthenticated, loading, userExists: !!user });

    try {
      // ✅ Timeout de seguridad: 3 segundos
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('TIMEOUT')), 3000)
      );

      const loadPromise = dispatch(loadStoredUser()).unwrap();

      // Intentar cargar sesión con timeout
      const session = await Promise.race([loadPromise, timeoutPromise]);
      
      console.log('✅ Sesión restaurada exitosamente:', session?.usuario?.correo_electronico);

      // 🔑 CRÍTICO: Establecer el token en el cliente API
      if (session?.token) {
        api.setAuthToken(session.token);
        console.log('🔑 Token restaurado en headers de API');
      }

    } catch (error) {
      // ✅ No mostrar error si es timeout o sesión inexistente
      if (error.message === 'TIMEOUT') {
        console.warn('⚠️ Timeout al cargar sesión (3s), continuando...');
      } else if (error.message === 'No hay sesión guardada') {
        console.log('ℹ️ No hay sesión previa, usuario debe hacer login');
      } else {
        console.warn('⚠️ Error al cargar sesión:', error.message);
      }
    } finally {
      // Marcar como inicializado después de intentar cargar sesión
      setIsInitialized(true);
      console.log('✅ AppNavigator inicializado');
    }
  };

  initializeApp();
}, [dispatch]);

// ✅ Mostrar loading mientras se inicializa
if (!isInitialized) {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.loadingText}>Cargando...</Text>
    </View>
  );
}

// ✅ Determinar navegador basado en autenticación y rol
console.log('🎨 AppNavigator: Renderizando NavigationContainer');
console.log('🎯 Determinando navegador:', { isAuthenticated, userRole: user?.rol });

let Navigator;
if (!isAuthenticated) {
  console.log('📱 Mostrando AuthNavigator');
  Navigator = AuthNavigator;
} else if (user?.rol === 'admin') {
  console.log('👔 Mostrando AdminNavigator');
  Navigator = AdminNavigator;
} else {
  console.log('👤 Mostrando MainNavigator');
  Navigator = MainNavigator;
}

return (
  <NavigationContainer>
    <Navigator />
  </NavigationContainer>
)};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: colors.textSecondary,
  },
});

export default AppNavigator;
