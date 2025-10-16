import React from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { colors } from '../../styles/colors';

// ✅ Función helper para formatear fechas de manera segura
const safeFormatTime = (dateString) => {
  try {
    // ✅ Verificar que dateString existe
    if (!dateString) {
      return 'Hora no disponible';
    }

    let dateObj;
    
    // ✅ Manejar diferentes tipos de entrada
    if (typeof dateString === 'string') {
      // Si es string ISO, usar parseISO
      if (dateString.includes('T') || dateString.includes('Z')) {
        dateObj = parseISO(dateString);
      } else {
        dateObj = new Date(dateString);
      }
    } else if (dateString instanceof Date) {
      dateObj = dateString;
    } else {
      console.warn('Invalid date type:', typeof dateString, dateString);
      return 'Hora inválida';
    }

    // ✅ Verificar que la fecha es válida
    if (!isValid(dateObj)) {
      console.warn('Invalid date value:', dateString);
      return 'Hora inválida';
    }

    // ✅ Formatear la fecha
    return format(dateObj, 'HH:mm', { locale: es });

  } catch (error) {
    console.error('Error formatting time:', error, 'Date value:', dateString);
    return 'Error en hora';
  }
};

const RecentUsersActivity = ({ activities = [], loading, onViewUser }) => {
  const renderActivity = ({ item }) => {
    // ✅ Verificar que item existe
    if (!item) {
      return null;
    }

    return (
      <TouchableOpacity
        style={styles.activityItem}
        onPress={() => onViewUser && onViewUser(item.userId)}
      >
        <View style={styles.activityIcon}>
          <Ionicons 
            name={getActivityIcon(item.type)} 
            size={16} 
            color={getActivityColor(item.type)} 
          />
        </View>
        
        <View style={styles.activityContent}>
          <Text style={styles.activityTitle} numberOfLines={1}>
            {/* ✅ Usar nullish coalescing para valores por defecto */}
            {item.userName ?? 'Usuario desconocido'}
          </Text>
          <Text style={styles.activityDescription} numberOfLines={1}>
            {getActivityDescription(item)}
          </Text>
        </View>
        
        <Text style={styles.activityTime}>
          {/* ✅ Usar función segura para formatear fecha */}
          {safeFormatTime(item.timestamp)}
        </Text>
      </TouchableOpacity>
    );
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'login': return 'log-in';
      case 'movement': return 'navigate';
      case 'movement_completed': return 'checkmark-circle';
      case 'movement_started': return 'play-circle';
      case 'incident_reported': return 'warning';
      case 'logout': return 'log-out';
      default: return 'person';
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case 'login': return colors.success;
      case 'movement': return colors.primary;
      case 'movement_completed': return colors.success;
      case 'movement_started': return colors.primary;
      case 'incident_reported': return colors.warning;
      case 'logout': return colors.textSecondary;
      default: return colors.textSecondary;
    }
  };

  const getActivityDescription = (activity) => {
    // ✅ Verificar que activity existe
    if (!activity) {
      return 'Actividad desconocida';
    }

    switch (activity.type) {
      case 'login':
        return 'Inició sesión';
      case 'movement':
        return `Completó recorrido (${activity.distance ?? 0}km)`;
      case 'movement_completed':
        return activity.description || 'Completó recorrido de seguridad';
      case 'movement_started':
        return activity.description || 'Inició nuevo recorrido';
      case 'incident_reported':
        return activity.description || 'Reportó incidente de seguridad';
      case 'logout':
        return 'Cerró sesión';
      default:
        return activity.description || 'Actividad';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="pulse" size={20} color={colors.primary} />
          <Text style={styles.title}>Actividad Reciente</Text>
        </View>
        
        <TouchableOpacity style={styles.viewAllButton}>
          <Text style={styles.viewAllText}>Ver todo</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Cargando actividad...</Text>
        </View>
      ) : (
        <FlatList
          data={activities}
          keyExtractor={(item, index) => item?.id?.toString() || `activity-${index}`}
          renderItem={renderActivity}
          showsVerticalScrollIndicator={false}
          style={styles.activityList}
          // ✅ Props adicionales para manejo de errores
          removeClippedSubviews={true}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No hay actividad reciente</Text>
            </View>
          }
          // ✅ Manejar errores del FlatList
          onError={(error) => {
            console.error('FlatList error:', error);
          }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginLeft: 8,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    color: colors.primary,
    marginRight: 4,
  },
  activityList: {
    maxHeight: 300,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  activityIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  activityDescription: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  activityTime: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  loadingContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textSecondary,
  },
  emptyContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
  },
});

export default RecentUsersActivity;
