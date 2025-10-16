import React from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { colors } from '../../styles/colors';

const UserMovementsList = ({ movements, loading, onViewMovement, onViewAll }) => {
  const renderMovement = ({ item }) => (
    <TouchableOpacity
      style={styles.movementItem}
      onPress={() => onViewMovement(item)}
    >
      <View style={styles.movementIcon}>
        <Ionicons name="navigate" size={16} color={colors.primary} />
      </View>
      
      <View style={styles.movementContent}>
        <View style={styles.movementHeader}>
          <Text style={styles.movementDate}>
            {format(new Date(item.created_at), 'dd MMM', { locale: es })}
          </Text>
          <Text style={styles.movementTime}>
            {format(new Date(item.created_at), 'HH:mm', { locale: es })}
          </Text>
        </View>
        
        <View style={styles.movementStats}>
          <View style={styles.statBadge}>
            <Ionicons name="speedometer" size={12} color={colors.success} />
            <Text style={styles.statText}>{item.distancia_recorrida} km</Text>
          </View>
          
          <View style={styles.statBadge}>
            <Ionicons name="time" size={12} color={colors.info} />
            <Text style={styles.statText}>{item.tiempo_total} min</Text>
          </View>
          
          <View style={styles.statBadge}>
            <Ionicons name="location" size={12} color={colors.secondary} />
            <Text style={styles.statText}>{item.region}</Text>
          </View>
        </View>
      </View>
      
      <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Movimientos Recientes</Text>
        {movements.length > 0 && (
          <TouchableOpacity onPress={onViewAll} style={styles.viewAllButton}>
            <Text style={styles.viewAllText}>Ver todos</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.primary} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Cargando movimientos...</Text>
        </View>
      ) : (
        <FlatList
          data={movements}
          keyExtractor={(item, index) => `${item._id || index}`}
          renderItem={renderMovement}
          scrollEnabled={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="navigate-outline" size={48} color={colors.textSecondary} />
              <Text style={styles.emptyText}>No hay movimientos registrados</Text>
            </View>
          }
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
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  movementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  movementIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  movementContent: {
    flex: 1,
  },
  movementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  movementDate: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  movementTime: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  movementStats: {
    flexDirection: 'row',
    gap: 8,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 2,
  },
  statText: {
    fontSize: 10,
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
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 12,
  },
});

export default UserMovementsList;