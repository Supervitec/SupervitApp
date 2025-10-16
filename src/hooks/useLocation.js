import { useState, useEffect, useRef } from 'react';
import * as Location from 'expo-location';
import { Alert, Platform } from 'react-native';

export const useLocation = () => {
  const [location, setLocation] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState(null);
  const [permissionStatus, setPermissionStatus] = useState('undetermined');
  const subscriptionRef = useRef(null);

  // ✅ SOLICITAR PERMISOS CORRECTAMENTE
  const requestLocationPermission = async () => {
    try {
      console.log('🔐 Solicitando permisos de ubicación...');

      // Primero verificar si el GPS está activado
      const enabled = await Location.hasServicesEnabledAsync();
      if (!enabled) {
        setError('GPS desactivado. Por favor actívalo en la configuración.');
        Alert.alert(
          'GPS Desactivado',
          'Por favor activa el GPS en la configuración de tu dispositivo para usar el tracking.',
          [{ text: 'OK' }]
        );
        return false;
      }

      // Solicitar permisos de foreground
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      
      if (foregroundStatus !== 'granted') {
        setError('Permiso de ubicación denegado');
        setPermissionStatus('denied');
        Alert.alert(
          'Permisos Requeridos',
          'Supervitec necesita acceso a tu ubicación para registrar recorridos. Por favor habilita los permisos en Configuración de tu dispositivo.',
          [{ text: 'OK' }]
        );
        return false;
      }

      console.log('✅ Permisos de foreground concedidos');

      // Solicitar permisos de background (solo Android 10+)
      if (Platform.OS === 'android' && Platform.Version >= 29) {
        try {
          const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
          
          if (backgroundStatus !== 'granted') {
            console.log('⚠️ Permiso de background no concedido');
            Alert.alert(
              'Tracking Continuo',
              'Para mejor tracking, habilita "Permitir siempre" en los permisos de ubicación. Esto permite registrar tu recorrido incluso cuando la app está en segundo plano.',
              [{ text: 'Entendido' }]
            );
          } else {
            console.log('✅ Permisos de background concedidos');
          }
        } catch (bgError) {
          console.warn('⚠️ No se pudieron solicitar permisos de background:', bgError);
        }
      }

      setPermissionStatus('granted');
      setError(null);
      return true;

    } catch (err) {
      console.error('❌ Error al solicitar permisos:', err);
      setError('Error al solicitar permisos: ' + err.message);
      return false;
    }
  };

  const getCurrentLocation = async () => {
  try {
    console.log('📍 Obteniendo ubicación actual...');

    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      console.log('❌ Sin permisos, no se puede obtener ubicación');
      return null;
    }

    // ✅ USAR PRECISIÓN BAJA PARA EXPO GO (High causa error en Android)
    let currentLocation = null;
    let intentos = 0;
    const maxIntentos = 3;

    while (intentos < maxIntentos && !currentLocation) {
      try {
        currentLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Lowest, // ⚠️ CAMBIO CRÍTICO: Lowest funciona en Expo Go
          maximumAge: 10000,
          timeout: 15000,
        });
      } catch (err) {
        intentos++;
        console.log(`Intento ${intentos} falló:`, err.message);
        
        if (intentos < maxIntentos) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }

    // Fallback: última ubicación conocida
    if (!currentLocation) {
      console.log('⚠️ Usando última ubicación conocida...');
      currentLocation = await Location.getLastKnownPositionAsync({
        maxAge: 60000,
        requiredAccuracy: 100,
      });
    }

    if (currentLocation) {
      console.log('✅ Ubicación obtenida:', {
        lat: currentLocation.coords.latitude.toFixed(6),
        lon: currentLocation.coords.longitude.toFixed(6),
        accuracy: currentLocation.coords.accuracy?.toFixed(0) + 'm'
      });

      setLocation(currentLocation);
      setError(null);
      return currentLocation;
    } else {
      throw new Error('No se pudo obtener ubicación después de múltiples intentos');
    }

  } catch (err) {
    console.error('❌ Error al obtener ubicación:', err);
    const errorMsg = err.message || 'No se pudo obtener la ubicación';
    setError(errorMsg);
    
    Alert.alert(
      'Error de Ubicación',
      'No se pudo obtener tu ubicación. Asegúrate de tener GPS activado y estar en área con buena señal.',
      [{ text: 'OK' }]
    );
    
    return null;
  }
};

 const startTracking = async () => {
  try {
    console.log('🚀 Iniciando tracking continuo...');

    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      console.log('❌ Sin permisos, no se puede iniciar tracking');
      return false;
    }

    // Primero obtener ubicación inicial
    const initialLocation = await getCurrentLocation();
    if (!initialLocation) {
      throw new Error('No se pudo obtener ubicación inicial');
    }

    setIsTracking(true);
    setError(null);

    // ✅ USAR BALANCED EN LUGAR DE BestForNavigation PARA EXPO GO
    const subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced, // ⚠️ CAMBIO CRÍTICO: Balanced funciona mejor en Expo Go
        timeInterval: 5000, // Cada 5 segundos (más estable)
        distanceInterval: 10, // Cada 10 metros
        mayShowUserSettingsDialog: true,
      },
      (newLocation) => {
        console.log('📍 Nueva posición:', {
          lat: newLocation.coords.latitude.toFixed(6),
          lon: newLocation.coords.longitude.toFixed(6),
          accuracy: newLocation.coords.accuracy?.toFixed(0) + 'm',
          speed: newLocation.coords.speed ? (newLocation.coords.speed * 3.6).toFixed(1) + ' km/h' : 'N/A'
        });

        setLocation(newLocation);
        setError(null);
      }
    );

    subscriptionRef.current = subscription;
    console.log('✅ Tracking iniciado correctamente');
    return true;

  } catch (err) {
    console.error('❌ Error al iniciar tracking:', err);
    const errorMsg = 'Error al iniciar tracking: ' + (err.message || 'Error desconocido');
    setError(errorMsg);
    setIsTracking(false);
    
    Alert.alert(
      'Error de Tracking',
      'No se pudo iniciar el tracking GPS. Verifica que el GPS esté activado y tengas buena señal.',
      [{ text: 'OK' }]
    );
    
    return false;
  }
};

  // Detener tracking
  const stopTracking = () => {
    console.log('🛑 Deteniendo tracking...');
    
    if (subscriptionRef.current) {
      subscriptionRef.current.remove();
      subscriptionRef.current = null;
      console.log('✅ Tracking detenido');
    }
    
    setIsTracking(false);
  };

  // Verificar estado del GPS
  const checkGPSStatus = async () => {
    try {
      const enabled = await Location.hasServicesEnabledAsync();
      return enabled;
    } catch (error) {
      console.error('Error verificando GPS:', error);
      return false;
    }
  };

  // Limpiar subscripción al desmontar componente
  useEffect(() => {
    return () => {
      console.log('🧹 Limpiando useLocation...');
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
      }
    };
  }, []);

  return {
    location,
    isTracking,
    error,
    permissionStatus,
    getCurrentLocation,
    startTracking,
    stopTracking,
    requestLocationPermission,
    checkGPSStatus
  };
};
