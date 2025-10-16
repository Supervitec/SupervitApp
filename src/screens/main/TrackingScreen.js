import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ScrollView,
  SafeAreaView,
  RefreshControl,
  Platform,
  TouchableOpacity,
  Switch
} from 'react-native';
import { useSelector } from 'react-redux'; // ✅ AGREGAR
import { useTracking } from '../../hooks/useTracking';
import TrackingStatus from '../../components/tracking/TrackingStatus';
import Button from '../../components/common/Button';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { Ionicons } from '@expo/vector-icons';

const TrackingScreen = () => {
  const {
    isActive,
    isPaused,
    distance,
    maxSpeed,
    averageSpeed,
    elapsedTime,
    positionsCount,
    loading,
    error,
    autoStartEnabled,
    toggleAutoStart,
    startTracking,
    finishTracking,
    pauseTracking,
    resumeTracking,
    cancelTracking,
    clearError,
    isLocationAvailable,
    hasLocationPermission,
    isCheckingPermissions,
    currentLocation,
    refreshState,
    totalDistance,
    elapsedTimeRaw
  } = useTracking();

  // ✅ OBTENER USUARIO PARA LA REGIÓN
  const user = useSelector(state => state.auth?.user);

  const [showLocationDetails, setShowLocationDetails] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showDebugPanel, setShowDebugPanel] = useState(__DEV__); 

  // ===== LOGS PARA DEBUGGING =====
  useEffect(() => {
    console.log('📍 TrackingScreen - Estado actualizado:', {
      isLocationAvailable,
      hasLocationPermission,
      hasCurrentLocation: !!currentLocation,
      isActive,
      isPaused,
      distance,
      totalDistance,
      positionsCount,
      autoStartEnabled,
      userRegion: user?.region
    });
  }, [isLocationAvailable, hasLocationPermission, currentLocation, isActive, isPaused, distance, totalDistance, positionsCount, autoStartEnabled, user]);

  // ===== MANEJO DE ERRORES =====
  useEffect(() => {
    if (error) {
      Alert.alert('Error', error, [
        { text: 'OK', onPress: clearError }
      ]);
    }
  }, [error, clearError]);

  // ===== REFRESH =====
  const onRefresh = async () => {
    setRefreshing(true);
    await refreshState();
    setRefreshing(false);
  };

  // ===== MANEJO DE INICIO =====
  const handleStartTracking = async () => {
    if (!isLocationAvailable || !hasLocationPermission) {
      Alert.alert(
        'GPS No Disponible',
        'No se puede iniciar el tracking. Verifica que:\n\n• El GPS esté activado\n• Los permisos de ubicación estén concedidos\n• Tengas conexión a satélites GPS',
        [
          { text: 'Revisar permisos', onPress: refreshState },
          { text: 'Cancelar', style: 'cancel' }
        ]
      );
      return;
    }

    // ✅ VERIFICAR QUE HAYA UBICACIÓN ACTUAL
    if (!currentLocation) {
      Alert.alert(
        'Ubicación No Disponible',
        'Esperando señal GPS. Por favor espera unos segundos e intenta nuevamente.',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Iniciar Tracking',
      autoStartEnabled 
        ? '🚀 Modo Auto-inicio ACTIVADO\n\nEl tracking se iniciará automáticamente cuando detecte velocidad > 10 km/h.\n\n¿O deseas iniciarlo manualmente ahora?'
        : '¿Estás listo para comenzar a registrar tu recorrido?\n\nAsegúrate de tener buena señal GPS.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: autoStartEnabled ? 'Iniciar Ya' : 'Iniciar', 
          onPress: async () => {
            const started = await startTracking(false); // Inicio manual
            if (started) {
              Alert.alert(
                '✅ Tracking Iniciado', 
                'Tu recorrido está siendo registrado.\n\nMuévete para registrar datos.'
              );
            }
          },
          style: 'default'
        }
      ]
    );
  };

  // ===== MANEJO DE FINALIZACIÓN =====
  const handleFinishTracking = () => {
    // ✅ VALIDAR QUE HAYA UBICACIÓN ACTUAL
    if (!currentLocation) {
      Alert.alert(
        'Error',
        'No se puede finalizar el tracking sin ubicación actual',
        [{ text: 'OK' }]
      );
      return;
    }

    // ✅ VALIDAR QUE SE HAYA MOVIDO AL MENOS UN POCO
    if (totalDistance < 50) { // Menos de 50 metros
      Alert.alert(
        'Recorrido Muy Corto',
        '⚠️ Has recorrido menos de 50 metros.\n\n¿Estás seguro de que deseas guardar este recorrido?',
        [
          { text: 'Continuar tracking', style: 'cancel' },
          { 
            text: 'Finalizar de todos modos', 
            onPress: () => finalizarRecorridoConfirmado(),
            style: 'destructive'
          }
        ]
      );
      return;
    }

    finalizarRecorridoConfirmado();
  };

  // ✅ FUNCIÓN AUXILIAR PARA FINALIZAR
  const finalizarRecorridoConfirmado = () => {
    const distanceKm = (totalDistance / 1000).toFixed(2);
    const timeMin = Math.floor(elapsedTimeRaw / 60);
    const timeSec = elapsedTimeRaw % 60;

    Alert.alert(
      'Finalizar Tracking',
      `¿Deseas finalizar y guardar este recorrido?\n\n` +
      `📏 Distancia: ${distanceKm} km\n` +
      `⏱️ Tiempo: ${timeMin}m ${timeSec}s\n` +
      `🚀 Vel. Máxima: ${Math.round(maxSpeed)} km/h\n` +
      `📊 Vel. Promedio: ${Math.round(averageSpeed)} km/h\n` +
      `📍 Puntos: ${positionsCount}`,
      [
        { text: 'Continuar', style: 'cancel' },
        { 
          text: 'Finalizar y Guardar', 
          onPress: async () => {
            try {
              console.log('🏁 Finalizando tracking con datos:', {
                finalLocation: currentLocation?.coords,
                region: user?.region,
                distancia: totalDistance,
                puntos: positionsCount
              });

              // ✅ PASAR currentLocation Y region CORRECTAMENTE
              await finishTracking({
                finalLocation: currentLocation,
                region: user?.region || 'Caldas'
              });

              Alert.alert(
                '✅ Recorrido Guardado',
                `Tu recorrido de ${distanceKm} km ha sido guardado exitosamente.`,
                [{ text: 'OK' }]
              );
            } catch (error) {
              console.error('❌ Error al finalizar:', error);
              Alert.alert(
                'Error al Guardar',
                'No se pudo guardar el recorrido. Por favor intenta nuevamente.',
                [{ text: 'OK' }]
              );
            }
          },
          style: 'default'
        }
      ]
    );
  };

  // ===== MANEJO DE CANCELACIÓN =====
  const handleCancelTracking = () => {
    Alert.alert(
      'Cancelar Tracking',
      '⚠️ ¿Estás seguro? Se perderán todos los datos del recorrido actual.',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Sí, cancelar', 
          onPress: () => {
            cancelTracking();
            Alert.alert('Tracking Cancelado', 'El recorrido ha sido descartado');
          },
          style: 'destructive'
        }
      ]
    );
  };

  // ===== SIMULACIÓN PARA TESTING (SOLO DESARROLLO) =====
  const handleSimulateRoute = () => {
    Alert.alert(
      '🧪 Modo Simulación',
      'Esto simulará un recorrido de prueba con datos GPS ficticios.\n\n' +
      '📍 Ruta: Pereira → Armenia\n' +
      '🚗 Velocidad: 40-60 km/h\n' +
      '📏 Distancia: ~70 km\n' +
      '⏱️ Duración: ~10 min simulados',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: '🚀 Simular', 
          onPress: async () => {
            console.log('🧪 Iniciando simulación...');
            Alert.alert(
              '🧪 Simulación',
              'Para simular:\n\n1. Usa un emulador\n2. Envía coordenadas GPS desde el emulador\n3. O usa una app "Fake GPS" en dispositivo físico',
              [{ text: 'OK' }]
            );
          }
        }
      ]
    );
  };

  // ===== RENDER: ESTADO GPS =====
  const renderGPSStatus = () => {
    if (isCheckingPermissions) {
      return (
        <View style={styles.gpsStatusCard}>
          <Ionicons name="hourglass-outline" size={24} color={colors.warning} />
          <View style={styles.statusTextContainer}>
            <Text style={styles.gpsStatusTitle}>Verificando...</Text>
            <Text style={styles.gpsStatusSubtitle}>Comprobando permisos GPS</Text>
          </View>
        </View>
      );
    }

    if (!hasLocationPermission) {
      return (
        <View style={[styles.gpsStatusCard, styles.gpsStatusError]}>
          <Ionicons name="alert-circle" size={24} color={colors.error} />
          <View style={styles.statusTextContainer}>
            <Text style={[styles.gpsStatusTitle, { color: colors.error }]}>
              Sin Permisos
            </Text>
            <Text style={[styles.gpsStatusSubtitle, { color: colors.error }]}>
              Habilita los permisos de ubicación
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.refreshButton}
            onPress={refreshState}
          >
            <Ionicons name="refresh" size={20} color={colors.error} />
          </TouchableOpacity>
        </View>
      );
    }

    if (!isLocationAvailable) {
      return (
        <View style={[styles.gpsStatusCard, styles.gpsStatusWarning]}>
          <Ionicons name="location-outline" size={24} color={colors.warning} />
          <View style={styles.statusTextContainer}>
            <Text style={[styles.gpsStatusTitle, { color: colors.warning }]}>
              Esperando GPS...
            </Text>
            <Text style={[styles.gpsStatusSubtitle, { color: colors.warning }]}>
              Buscando satélites
            </Text>
          </View>
          <View style={styles.pulseIndicator}>
            <View style={[styles.pulse, styles.pulseAnimation]} />
          </View>
        </View>
      );
    }

    return (
      <View style={[styles.gpsStatusCard, styles.gpsStatusSuccess]}>
        <Ionicons name="checkmark-circle" size={24} color={colors.success} />
        <View style={styles.statusTextContainer}>
          <Text style={[styles.gpsStatusTitle, { color: colors.success }]}>
            GPS Conectado
          </Text>
          <Text style={[styles.gpsStatusSubtitle, { color: colors.success }]}>
            Precisión: {currentLocation?.coords.accuracy?.toFixed(0) || '?'}m
          </Text>
        </View>
        <Ionicons name="radio-button-on" size={16} color={colors.success} />
      </View>
    );
  };

  // ===== RENDER: AUTO-INICIO TOGGLE =====
  const renderAutoStartToggle = () => {
    return (
      <View style={styles.autoStartCard}>
        <View style={styles.autoStartLeft}>
          <Ionicons 
            name={autoStartEnabled ? "flash" : "flash-outline"} 
            size={24} 
            color={autoStartEnabled ? colors.primary : colors.textSecondary} 
          />
          <View style={styles.autoStartText}>
            <Text style={styles.autoStartTitle}>Auto-inicio Inteligente</Text>
            <Text style={styles.autoStartSubtitle}>
              {autoStartEnabled 
                ? 'Se iniciará automáticamente a >10 km/h' 
                : 'Debes iniciar el tracking manualmente'}
            </Text>
          </View>
        </View>
        <Switch
          value={autoStartEnabled}
          onValueChange={toggleAutoStart}
          trackColor={{ false: colors.disabled, true: `${colors.primary}50` }}
          thumbColor={autoStartEnabled ? colors.primary : colors.surface}
        />
      </View>
    );
  };

  // ===== RENDER: CONTROLES =====
  const renderTrackingControls = () => {
    if (!isActive) {
      return (
        <View style={styles.controlsWrapper}>
          <Button
            title="🚀 Iniciar Recorrido"
            onPress={handleStartTracking}
            loading={loading}
            disabled={!isLocationAvailable || !hasLocationPermission || loading}
            style={styles.primaryButton}
          />
          
          {/* Botón de simulación solo en desarrollo */}
          {__DEV__ && showDebugPanel && (
            <TouchableOpacity 
              style={styles.debugButton}
              onPress={handleSimulateRoute}
            >
              <Ionicons name="flask" size={18} color={colors.info} />
              <Text style={styles.debugButtonText}>🧪 Simular Recorrido</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    return (
      <View style={styles.controlsContainer}>
        <View style={styles.controlRow}>
          <Button
            title={isPaused ? '▶️ Reanudar' : '⏸️ Pausar'}
            onPress={isPaused ? resumeTracking : pauseTracking}
            variant={isPaused ? 'primary' : 'outline'}
            style={styles.controlButton}
            disabled={loading}
          />
          
          <Button
            title="🏁 Finalizar"
            onPress={handleFinishTracking}
            loading={loading}
            style={styles.controlButton}
            disabled={!currentLocation} // ✅ Deshabilitar si no hay ubicación
          />
        </View>
        
        <Button
          title="❌ Cancelar Recorrido"
          onPress={handleCancelTracking}
          variant="outline"
          textStyle={{ color: colors.error }}
          style={[styles.cancelButton, { borderColor: colors.error }]}
          disabled={loading}
        />
      </View>
    );
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={globalStyles.title}>🗺️ Tracking GPS</Text>
          <View style={styles.statusBadge}>
            <View style={[
              styles.statusDot, 
              { backgroundColor: isActive ? colors.success : colors.disabled }
            ]} />
            <Text style={styles.subtitle}>
              {isActive ? (isPaused ? 'Pausado' : 'En curso') : 'Listo para iniciar'}
            </Text>
          </View>
        </View>

        {/* ✅ MOSTRAR REGIÓN DEL USUARIO */}
        {user?.region && (
          <View style={styles.regionBadge}>
            <Ionicons name="location" size={14} color={colors.primary} />
            <Text style={styles.regionText}>Región: {user.region}</Text>
          </View>
        )}

        {/* Estado GPS */}
        {renderGPSStatus()}

        {/* Auto-inicio Toggle */}
        {!isActive && renderAutoStartToggle()}

        {/* Detalles de ubicación */}
        {currentLocation && (
          <View style={styles.locationCard}>
            <View style={styles.locationHeader}>
              <View style={styles.locationHeaderLeft}>
                <Ionicons name="location" size={20} color={colors.success} />
                <Text style={styles.locationTitle}>Ubicación Actual</Text>
              </View>
              <TouchableOpacity onPress={() => setShowLocationDetails(!showLocationDetails)}>
                <Text style={styles.locationToggle}>
                  {showLocationDetails ? '🔼 Ocultar' : '🔽 Mostrar'}
                </Text>
              </TouchableOpacity>
            </View>

            {showLocationDetails && (
              <View style={styles.locationDetails}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>📍 Latitud:</Text>
                  <Text style={styles.detailValue}>
                    {currentLocation.coords.latitude.toFixed(6)}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>📍 Longitud:</Text>
                  <Text style={styles.detailValue}>
                    {currentLocation.coords.longitude.toFixed(6)}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>🎯 Precisión:</Text>
                  <Text style={styles.detailValue}>
                    {currentLocation.coords.accuracy?.toFixed(0)}m
                  </Text>
                </View>
                {currentLocation.coords.altitude && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>⛰️ Altitud:</Text>
                    <Text style={styles.detailValue}>
                      {currentLocation.coords.altitude.toFixed(0)}m
                    </Text>
                  </View>
                )}
                {currentLocation.coords.speed !== null && currentLocation.coords.speed !== undefined && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>🚗 Velocidad:</Text>
                    <Text style={styles.detailValue}>
                      {(currentLocation.coords.speed * 3.6).toFixed(1)} km/h
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {/* Estadísticas del tracking */}
        <TrackingStatus
          distance={distance}
          maxSpeed={maxSpeed}
          elapsedTime={elapsedTime}
          positionsCount={positionsCount}
          isActive={isActive}
          isPaused={isPaused}
        />

        {/* Controles */}
        <View style={styles.controlsSection}>
          {renderTrackingControls()}
        </View>

        {/* Información adicional */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>💡 Consejos para mejor tracking</Text>
          <View style={styles.infoList}>
            <View style={styles.infoItem}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.infoText}>Mantén el GPS activado durante el recorrido</Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.infoText}>Evita áreas con edificios altos</Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.infoText}>El tracking funciona en segundo plano</Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.infoText}>Los datos se guardan automáticamente</Text>
            </View>
          </View>
          
          {!isLocationAvailable && hasLocationPermission && (
            <View style={[styles.infoItem, { marginTop: 15, backgroundColor: colors.warningLight, padding: 10, borderRadius: 8 }]}>
              <Ionicons name="alert-circle" size={16} color={colors.warning} />
              <Text style={[styles.infoText, { color: colors.warning, fontWeight: 'bold' }]}>
                Asegúrate de estar en un área con buena señal GPS
              </Text>
            </View>
          )}

          {!hasLocationPermission && (
            <View style={[styles.infoItem, { marginTop: 15, backgroundColor: colors.errorLight, padding: 10, borderRadius: 8 }]}>
              <Ionicons name="close-circle" size={16} color={colors.error} />
              <Text style={[styles.infoText, { color: colors.error, fontWeight: 'bold' }]}>
                Habilita los permisos de ubicación para usar el tracking
              </Text>
            </View>
          )}
        </View>

        {/* Debug Panel */}
        {__DEV__ && (
          <TouchableOpacity 
            style={styles.debugToggle}
            onPress={() => setShowDebugPanel(!showDebugPanel)}
          >
            <Text style={styles.debugToggleText}>
              🛠️ {showDebugPanel ? 'Ocultar' : 'Mostrar'} Panel Debug
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.surface,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  // ✅ NUEVO: Badge de región
  regionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${colors.primary}15`,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 16,
    alignSelf: 'center',
  },
  regionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
    marginLeft: 4,
  },
  gpsStatusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  gpsStatusSuccess: {
    backgroundColor: `${colors.success}15`,
    borderWidth: 1,
    borderColor: `${colors.success}30`,
  },
  gpsStatusWarning: {
    backgroundColor: `${colors.warning}15`,
    borderWidth: 1,
    borderColor: `${colors.warning}30`,
  },
  gpsStatusError: {
    backgroundColor: `${colors.error}15`,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
  },
  statusTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  gpsStatusTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  gpsStatusSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  refreshButton: {
    padding: 8,
  },
  pulseIndicator: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.warning,
  },
  autoStartCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  autoStartLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  autoStartText: {
    marginLeft: 12,
    flex: 1,
  },
  autoStartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  autoStartSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  locationCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  locationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  locationHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationTitle: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  locationToggle: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  locationDetails: {
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  detailLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  controlsSection: {
    marginVertical: 20,
  },
  controlsWrapper: {
    gap: 12,
  },
  primaryButton: {
    paddingVertical: 16,
  },
  controlsContainer: {
    gap: 12,
  },
  controlRow: {
    flexDirection: 'row',
    gap: 12,
  },
  controlButton: {
    flex: 1,
  },
  cancelButton: {
    marginTop: 4,
  },
  debugButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${colors.info}15`,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: `${colors.info}30`,
    gap: 8,
  },
  debugButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.info,
  },
  debugToggle: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 20,
    marginBottom: 20,
  },
  debugToggleText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginTop: 20,
    marginBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 12,
  },
  infoList: {
    gap: 8,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});

export default TrackingScreen;
