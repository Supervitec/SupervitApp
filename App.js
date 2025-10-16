import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PersistGate } from 'redux-persist/integration/react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { store, persistor } from './src/store';
import AppNavigator from './src/navigation/AppNavigator';
import Toast from 'react-native-toast-message';

// Importación segura de servicios opcionales
let NotificationService, BackgroundLocationService;

try {
  NotificationService = require('./src/services/notificationService').default;
} catch (error) {
  console.warn('NotificationService no disponible:', error.message);
}

try {
  BackgroundLocationService = require('./src/services/backgroundLocationService').BackgroundLocationService;
} catch (error) {
  console.warn('⚠️ BackgroundLocationService no disponible:', error.message);
}

export default function App() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('🚀 Iniciando Supervitec App...');

        // Solo descomentar si necesitas resetear la app en desarrollo
        // await AsyncStorage.clear();
        // console.log('🗑️ AsyncStorage limpiado');

        // Inicializar NotificationService
        if (NotificationService) {
          try {
            await NotificationService.initialize();
            console.log('✅ NotificationService inicializado');
          } catch (err) {
            console.error('❌ Error NotificationService:', err.message);
          }
        }

        // Inicializar BackgroundLocationService
        if (BackgroundLocationService?.defineTask) {
          try {
            BackgroundLocationService.defineTask();
            console.log('✅ BackgroundLocationService inicializado');
          } catch (err) {
            console.error('❌ Error BackgroundLocationService:', err.message);
          }
        }

        console.log('✅ App inicializada correctamente');
        setIsReady(true);
      } catch (error) {
        console.error('❌ Error crítico al inicializar:', error);
        setIsReady(true);
      }
    };

    // Timeout de seguridad
    const timeout = setTimeout(() => {
      console.warn('⚠️ Timeout de inicialización alcanzado');
      setIsReady(true);
    }, 3000);

    initializeApp().finally(() => clearTimeout(timeout));

    // Cleanup al desmontar
    return () => {
      if (NotificationService?.cleanup) {
        try {
          NotificationService.cleanup();
        } catch (err) {
          console.warn('⚠️ Error en cleanup:', err.message);
        }
      }
    };
  }, []);

  // Pantalla de carga inicial
  if (!isReady) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.loadingTitle}>Supervitec</Text>
        <Text style={styles.loadingSubtitle}>Iniciando servicios...</Text>
      </View>
    );
  }

  return (
    <Provider store={store}>
      <PersistGate 
        loading={<LoadingComponent />} 
        persistor={persistor}
      >
        <SafeAreaProvider>
          <StatusBar style="auto" />
          <AppNavigator />
          <Toast />
        </SafeAreaProvider>
      </PersistGate>
    </Provider>
  );
}

// Componente de carga para PersistGate
const LoadingComponent = () => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color="#2E7D32" />
    <Text style={styles.loadingTitle}>Restaurando sesión...</Text>
  </View>
);

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  loadingTitle: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  loadingSubtitle: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});
