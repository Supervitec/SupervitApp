import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { StyleSheet, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

const MovementDetailsScreen = ({ route, navigation }) => {
  const { movement } = route.params;
  const [showMap, setShowMap] = useState(true);

  const movementDetails = [
    {
      icon: 'calendar',
      label: 'Fecha',
      value: format(new Date(movement.created_at), 'dd MMMM yyyy', { locale: es })
    },
    {
      icon: 'time',
      label: 'Hora de inicio',
      value: format(new Date(movement.fecha_inicio), 'HH:mm', { locale: es })
    },
    {
      icon: 'time',
      label: 'Duración',
      value: `${movement.tiempo_total} minutos`
    },
    {
      icon: 'speedometer',
      label: 'Distancia',
      value: `${movement.distancia_recorrida} km`
    },
    {
      icon: 'flash',
      label: 'Velocidad promedio',
      value: `${movement.velocidad_promedio.toFixed(1)} km/h`
    },
    {
      icon: 'trending-up',
      label: 'Velocidad máxima',
      value: `${movement.velocidad_maxima.toFixed(1)} km/h`
    },
    {
      icon: 'location',
      label: 'Región',
      value: movement.region
    }
  ];

  const userDetails = [
    {
      icon: 'person',
      label: 'Usuario',
      value: movement.user_id?.nombre_completo || 'N/A'
    },
    {
      icon: 'mail',
      label: 'Email',
      value: movement.user_id?.correo_electronico || 'N/A'
    },
    {
      icon: 'briefcase',
      label: 'Rol',
      value: movement.user_id?.rol || 'N/A'
    },
    {
      icon: 'car',
      label: 'Transporte',
      value: movement.user_id?.transporte || 'N/A'
    }
  ];

  const locationDetails = [
    {
      icon: 'play-circle',
      label: 'Punto de inicio',
      value: `${movement.start_location?.latitude?.toFixed(6)}, ${movement.start_location?.longitude?.toFixed(6)}`
    },
    {
      icon: 'stop-circle',
      label: 'Punto final',
      value: `${movement.end_location?.latitude?.toFixed(6)}, ${movement.end_location?.longitude?.toFixed(6)}`
    }
  ];

  const getMapRegion = () => {
    if (!movement.start_location || !movement.end_location) return null;

    const padding = 0.01;
    const minLat = Math.min(movement.start_location.latitude, movement.end_location.latitude) - padding;
    const maxLat = Math.max(movement.start_location.latitude, movement.end_location.latitude) + padding;
    const minLon = Math.min(movement.start_location.longitude, movement.end_location.longitude) - padding;
    const maxLon = Math.max(movement.start_location.longitude, movement.end_location.longitude) + padding;

    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLon + maxLon) / 2,
      latitudeDelta: maxLat - minLat,
      longitudeDelta: maxLon - minLon,
    };
  };

  const handleAction = (action) => {
    switch (action) {
      case 'view_user':
        if (movement.user_id?._id) {
          navigation.navigate('UserDetails', { 
            userId: movement.user_id._id, 
            user: movement.user_id 
          });
        }
        break;
      case 'export_data':
        Alert.alert('Exportar', 'Función de exportación en desarrollo');
        break;
      case 'delete_movement':
        confirmDeleteMovement();
        break;
      default:
        Alert.alert('Info', 'Función en desarrollo');
    }
  };

  const confirmDeleteMovement = () => {
    Alert.alert(
      'Eliminar Movimiento',
      '¿Estás seguro de que deseas eliminar este registro de movimiento?\n\nEsta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: deleteMovement
        }
      ]
    );
  };

  const deleteMovement = () => {
    // Implementar eliminación del movimiento
    Alert.alert('Movimiento Eliminado', 'El registro ha sido eliminado correctamente');
    navigation.goBack();
  };

  const renderDetailSection = (title, details, iconColor = colors.primary) => (
    <View style={styles.detailSection}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.detailsCard}>
        {details.map((detail, index) => (
          <View key={index} style={styles.detailRow}>
            <View style={[styles.detailIcon, { backgroundColor: iconColor + '15' }]}>
              <Ionicons name={detail.icon} size={16} color={iconColor} />
            </View>
            <View style={styles.detailText}>
              <Text style={styles.detailLabel}>{detail.label}</Text>
              <Text style={styles.detailValue}>{detail.value}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  const mapRegion = getMapRegion();

  return (
    <View style={globalStyles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header con estadísticas principales */}
        <View style={styles.statsHeader}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{movement.distancia_recorrida}</Text>
            <Text style={styles.statLabel}>km recorridos</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{movement.tiempo_total}</Text>
            <Text style={styles.statLabel}>minutos</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{movement.velocidad_maxima.toFixed(0)}</Text>
            <Text style={styles.statLabel}>km/h máx</Text>
          </View>
        </View>

        {/* Mapa (si hay datos de ubicación) */}
        {mapRegion && showMap && (
          <View style={styles.mapSection}>
            <View style={styles.mapHeader}>
              <Text style={styles.sectionTitle}>Ruta del Recorrido</Text>
              <TouchableOpacity onPress={() => setShowMap(!showMap)}>
                <Ionicons name="eye-off" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>
            <View style={styles.mapContainer}>
              <MapView
                style={styles.map}
                region={mapRegion}
                showsUserLocation={false}
                showsMyLocationButton={false}
                showsCompass={false}
                scrollEnabled={true}
                zoomEnabled={true}
              >
                {/* Marcador de inicio */}
                <Marker
                  coordinate={{
                    latitude: movement.start_location.latitude,
                    longitude: movement.start_location.longitude
                  }}
                  pinColor={colors.success}
                  title="Inicio"
                />
                
                {/* Marcador de fin */}
                <Marker
                  coordinate={{
                    latitude: movement.end_location.latitude,
                    longitude: movement.end_location.longitude
                  }}
                  pinColor={colors.error}
                  title="Final"
                />
                
                {/* Línea de ruta */}
                <Polyline
                  coordinates={[
                    {
                      latitude: movement.start_location.latitude,
                      longitude: movement.start_location.longitude
                    },
                    {
                      latitude: movement.end_location.latitude,
                      longitude: movement.end_location.longitude
                    }
                  ]}
                  strokeColor={colors.primary}
                  strokeWidth={3}
                />
              </MapView>
            </View>
          </View>
        )}

        {!showMap && mapRegion && (
          <TouchableOpacity
            style={styles.showMapButton}
            onPress={() => setShowMap(true)}
          >
            <Ionicons name="map" size={20} color={colors.primary} />
            <Text style={styles.showMapText}>Mostrar Mapa</Text>
          </TouchableOpacity>
        )}

        {/* Detalles del movimiento */}
        {renderDetailSection('Detalles del Movimiento', movementDetails)}

        {/* Información del usuario */}
        {renderDetailSection('Usuario', userDetails, colors.info)}

        {/* Ubicaciones */}
        {renderDetailSection('Coordenadas', locationDetails, colors.success)}

        {/* Acciones */}
        <View style={styles.actionsSection}>
          <Text style={styles.sectionTitle}>Acciones</Text>
          
          <View style={styles.actionsGrid}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.info + '15' }]}
              onPress={() => handleAction('view_user')}
            >
              <Ionicons name="person" size={20} color={colors.info} />
              <Text style={[styles.actionText, { color: colors.info }]}>
                Ver Usuario
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.primary + '15' }]}
              onPress={() => handleAction('export_data')}
            >
              <Ionicons name="download" size={20} color={colors.primary} />
              <Text style={[styles.actionText, { color: colors.primary }]}>
                Exportar
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.error + '15' }]}
              onPress={() => handleAction('delete_movement')}
            >
              <Ionicons name="trash" size={20} color={colors.error} />
              <Text style={[styles.actionText, { color: colors.error }]}>
                Eliminar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    padding: 16,
  },
  statsHeader: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginHorizontal: 16,
  },
  mapSection: {
    marginBottom: 16,
  },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  mapContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  map: {
    width: '100%',
    height: 200,
  },
  showMapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  showMapText: {
    color: colors.primary,
    fontWeight: '600',
  },
  detailSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 12,
  },
  detailsCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  detailText: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  actionsSection: {
    marginBottom: 20,
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 6,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

export default MovementDetailsScreen;