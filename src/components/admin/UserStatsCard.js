import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../styles/colors';

const UserStatsCard = ({ stats, loading }) => {
  const statItems = [
    {
      icon: 'trending-up',
      label: 'Total Movimientos',
      value: loading ? '...' : stats.totalMovements.toString(),
      color: colors.primary
    },
    {
      icon: 'speedometer',
      label: 'Distancia Total',
      value: loading ? '...' : `${stats.totalDistance.toFixed(1)} km`,
      color: colors.success
    },
    {
      icon: 'analytics',
      label: 'Promedio/Viaje',
      value: loading ? '...' : `${stats.averageDistance.toFixed(1)} km`,
      color: colors.info
    },
    {
      icon: 'flash',
      label: 'Vel. Máxima',
      value: loading ? '...' : `${stats.maxSpeed.toFixed(0)} km/h`,
      color: colors.secondary
    }
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Estadísticas del Usuario</Text>
      
      <View style={styles.statsGrid}>
        {statItems.map((stat, index) => (
          <View key={index} style={styles.statCard}>
            <View style={[styles.iconContainer, { backgroundColor: stat.color + '15' }]}>
              <Ionicons name={stat.icon} size={20} color={stat.color} />
            </View>
            <Text style={styles.statLabel}>{stat.label}</Text>
            <Text style={[styles.statValue, { color: stat.color }]}>
              {stat.value}
            </Text>
          </View>
        ))}
      </View>

      {stats.lastActivity && (
        <View style={styles.lastActivity}>
          <Ionicons name="time" size={16} color={colors.textSecondary} />
          <Text style={styles.lastActivityText}>
            Última actividad: {new Date(stats.lastActivity).toLocaleDateString()}
          </Text>
        </View>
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
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  statCard: {
    width: '48%',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.background,
    borderRadius: 8,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  lastActivity: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 6,
  },
  lastActivityText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});

export default UserStatsCard;