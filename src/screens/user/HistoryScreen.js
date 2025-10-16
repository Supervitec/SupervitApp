// screens/user/HistoryScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';

import { movementService } from '../../services/movementService';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { StyleSheet } from 'react-native';

const HistoryScreen = ({ navigation }) => {
  const user = useSelector(state => state.auth?.user);
  
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalMovements: 0,
    totalDistance: 0,
    totalTime: 0,
    averageSpeed: 0,
    maxSpeed: 0,
  });

  // ✅ Cargar movimientos al entrar a la pantalla
  useFocusEffect(
    useCallback(() => {
      loadMovements();
    }, [])
  );

  // ✅ FUNCIÓN PRINCIPAL: Cargar movimientos del usuario
  const loadMovements = async () => {
    try {
      setLoading(true);
      console.log('📋 Cargando historial de movimientos para usuario:', user?._id || user?.id);

      // Obtener movimientos del usuario actual usando tu servicio
      const response = await movementService.getMovements();
      
      console.log('📦 Respuesta del servidor:', response);

      // Normalizar respuesta (tu backend puede devolver diferentes formatos)
      let movementsData = [];
      
      if (Array.isArray(response)) {
        movementsData = response;
      } else if (response?.data && Array.isArray(response.data)) {
        movementsData = response.data;
      } else if (response?.movements && Array.isArray(response.movements)) {
        movementsData = response.movements;
      }

      console.log(`✅ ${movementsData.length} movimientos cargados`);

      // Ordenar por fecha más reciente primero
      const sortedMovements = movementsData.sort((a, b) => {
        const dateA = new Date(a.fecha || a.created_at);
        const dateB = new Date(b.fecha || b.created_at);
        return dateB - dateA;
      });

      setMovements(sortedMovements);

      // Calcular estadísticas
      calculateStats(sortedMovements);

    } catch (error) {
      console.error('❌ Error cargando movimientos:', error);
      Alert.alert(
        'Error', 
        'No se pudo cargar el historial. Verifica tu conexión e intenta nuevamente.',
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ✅ Calcular estadísticas del historial
  const calculateStats = (movementsData) => {
    const totalMovements = movementsData.length;
    
    const totalDistance = movementsData.reduce((sum, mov) => 
      sum + (mov.distancia_recorrida || 0), 0
    );
    
    const totalTime = movementsData.reduce((sum, mov) => 
      sum + (mov.tiempo_total || 0), 0
    );
    
    const averageSpeed = totalMovements > 0
      ? movementsData.reduce((sum, mov) => sum + (mov.velocidad_promedio || 0), 0) / totalMovements
      : 0;

    const maxSpeed = movementsData.length > 0
      ? Math.max(...movementsData.map(mov => mov.velocidad_maxima || 0))
      : 0;

    setStats({
      totalMovements,
      totalDistance: totalDistance / 1000, // Convertir a km
      totalTime, // minutos
      averageSpeed,
      maxSpeed,
    });

    console.log('📊 Estadísticas calculadas:', {
      movimientos: totalMovements,
      distancia: (totalDistance / 1000).toFixed(2) + ' km',
      tiempo: totalTime + ' min',
      velocidadProm: averageSpeed.toFixed(1) + ' km/h',
      velocidadMax: maxSpeed.toFixed(1) + ' km/h',
    });
  };

  // ✅ Refrescar datos
  const onRefresh = () => {
    setRefreshing(true);
    loadMovements();
  };

  // ✅ Ver detalle de un movimiento
  const viewMovementDetail = (movement) => {
    Alert.alert(
      'Detalle del Movimiento',
      `Fecha: ${format(new Date(movement.fecha || movement.created_at), 'dd/MM/yyyy HH:mm', { locale: es })}\n` +
      `Región: ${movement.region}\n` +
      `Distancia: ${(movement.distancia_recorrida / 1000).toFixed(2)} km\n` +
      `Velocidad Máxima: ${movement.velocidad_maxima?.toFixed(0)} km/h\n` +
      `Velocidad Promedio: ${movement.velocidad_promedio?.toFixed(0)} km/h\n` +
      `Tiempo Total: ${movement.tiempo_total} minutos\n` +
      `Transporte: ${movement.transporte_utilizado}\n` +
      `Estado: ${movement.estado}\n` +
      `Puntos GPS: ${movement.ruta_seguida?.length || 0}\n` +
      `${movement.observaciones ? '\nObservaciones:\n' + movement.observaciones : ''}`,
      [
        { text: 'Cerrar', style: 'cancel' },
      ]
    );
  };

  // ✅ Renderizar cada movimiento
  const renderMovementItem = ({ item }) => (
    <TouchableOpacity
      style={styles.movementCard}
      onPress={() => viewMovementDetail(item)}
      activeOpacity={0.7}
    >
      <View style={styles.movementHeader}>
        <View style={styles.movementIconContainer}>
          <Ionicons 
            name={item.transporte_utilizado === 'moto' ? 'bicycle' : 'car'} 
            size={24} 
            color={colors.primary} 
          />
        </View>
        
        <View style={styles.movementInfo}>
          <Text style={styles.movementDate}>
            {format(new Date(item.fecha || item.created_at), 'dd MMM yyyy, HH:mm', { locale: es })}
          </Text>
          <Text style={styles.movementRegion}>
            <Ionicons name="location" size={12} color={colors.textSecondary} />
            {' '}{item.region || 'N/A'}
          </Text>
        </View>

        <View style={styles.movementStatus}>
          <View style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.estado) }
          ]}>
            <Text style={styles.statusText}>{getStatusLabel(item.estado)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.movementStats}>
        <View style={styles.statItem}>
          <Ionicons name="navigate" size={16} color={colors.textSecondary} />
          <Text style={styles.statLabel}>Distancia</Text>
          <Text style={styles.statValue}>
            {(item.distancia_recorrida / 1000 || 0).toFixed(2)} km
          </Text>
        </View>

        <View style={styles.statItem}>
          <Ionicons name="speedometer" size={16} color={colors.textSecondary} />
          <Text style={styles.statLabel}>Vel. Máx</Text>
          <Text style={styles.statValue}>
            {(item.velocidad_maxima || 0).toFixed(0)} km/h
          </Text>
        </View>

        <View style={styles.statItem}>
          <Ionicons name="time" size={16} color={colors.textSecondary} />
          <Text style={styles.statLabel}>Tiempo</Text>
          <Text style={styles.statValue}>
            {item.tiempo_total || 0} min
          </Text>
        </View>
      </View>

      {item.observaciones && (
        <View style={styles.observationsContainer}>
          <Text style={styles.movementObservations} numberOfLines={2}>
            💬 {item.observaciones}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  // ✅ Color según estado
  const getStatusColor = (estado) => {
    const statusColors = {
      'completado': colors.success + '20',
      'en_progreso': colors.warning + '20',
      'pausado': colors.info + '20',
      'cancelado': colors.error + '20',
      'iniciado': colors.primary + '20',
    };
    return statusColors[estado] || colors.disabled;
  };

  // ✅ Etiqueta de estado
  const getStatusLabel = (estado) => {
    const labels = {
      'completado': '✓ Completado',
      'en_progreso': '◷ En Progreso',
      'pausado': '⏸ Pausado',
      'cancelado': '✗ Cancelado',
      'iniciado': '▶ Iniciado',
    };
    return labels[estado] || estado;
  };

  // ✅ Componente de estadísticas
  const StatsCard = () => (
    <View style={styles.statsContainer}>
      <Text style={styles.statsTitle}>📊 Estadísticas Totales</Text>
      
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Ionicons name="list" size={28} color={colors.primary} />
          <Text style={styles.statCardValue}>{stats.totalMovements}</Text>
          <Text style={styles.statCardLabel}>Recorridos</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="navigate" size={28} color={colors.success} />
          <Text style={styles.statCardValue}>{stats.totalDistance.toFixed(1)}</Text>
          <Text style={styles.statCardLabel}>km totales</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="time" size={28} color={colors.info} />
          <Text style={styles.statCardValue}>{Math.round(stats.totalTime / 60)}</Text>
          <Text style={styles.statCardLabel}>horas</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="speedometer" size={28} color={colors.warning} />
          <Text style={styles.statCardValue}>{stats.averageSpeed.toFixed(0)}</Text>
          <Text style={styles.statCardLabel}>km/h promedio</Text>
        </View>
      </View>

      {stats.maxSpeed > 0 && (
        <View style={styles.maxSpeedBanner}>
          <Ionicons name="flash" size={20} color={colors.warning} />
          <Text style={styles.maxSpeedText}>
            Velocidad máxima registrada: <Text style={styles.maxSpeedValue}>{stats.maxSpeed.toFixed(0)} km/h</Text>
          </Text>
        </View>
      )}
    </View>
  );

  // ✅ Pantalla vacía
  const EmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="map-outline" size={80} color={colors.disabled} />
      <Text style={styles.emptyTitle}>Sin Historial</Text>
      <Text style={styles.emptyText}>
        Aún no tienes recorridos registrados. {'\n'}
        Comienza a registrar tus viajes para ver tu historial aquí.
      </Text>
      <TouchableOpacity 
        style={styles.emptyButton}
        onPress={() => navigation.navigate('Tracking')}
      >
        <Ionicons name="add-circle" size={24} color={colors.surface} />
        <Text style={styles.emptyButtonText}>Iniciar Primer Recorrido</Text>
      </TouchableOpacity>
    </View>
  );

  // ✅ Renderizado principal
  if (loading && !refreshing) {
    return (
      <View style={[globalStyles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando historial...</Text>
      </View>
    );
  }

  return (
    <View style={globalStyles.container}>
      {movements.length > 0 ? (
        <FlatList
          data={movements}
          keyExtractor={(item) => item._id || item.id || Math.random().toString()}
          renderItem={renderMovementItem}
          ListHeaderComponent={<StatsCard />}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.emptyScrollContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        >
          <EmptyState />
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.textSecondary,
  },
  listContainer: {
    padding: 16,
  },
  statsContainer: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  statCardValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
  },
  statCardLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  maxSpeedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warning + '15',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    gap: 8,
  },
  maxSpeedText: {
    fontSize: 14,
    color: colors.text,
    flex: 1,
  },
  maxSpeedValue: {
    fontWeight: 'bold',
    color: colors.warning,
  },
  movementCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  movementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  movementIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  movementInfo: {
    flex: 1,
  },
  movementDate: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  movementRegion: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  movementStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text,
  },
  movementStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statItem: {
    alignItems: 'center',
    gap: 4,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  observationsContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  movementObservations: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  emptyScrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 25,
    gap: 8,
  },
  emptyButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default HistoryScreen;
