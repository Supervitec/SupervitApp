import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../styles/colors';

const AdminStatsOverview = ({ stats, loading }) => {
  const statsCards = [
    {
      id: 'users',
      title: 'Total Usuarios',
      value: loading ? '...' : stats.totalUsers.toString(),
      icon: 'people',
      color: colors.primary,
      subtitle: `${stats.activeUsers} activos`
    },
    {
      id: 'movements-today',
      title: 'Movimientos Hoy',
      value: loading ? '...' : stats.todayMovements.toString(),
      icon: 'trending-up',
      color: colors.success,
      subtitle: 'En las últimas 24h'
    },
    {
      id: 'total-movements',
      title: 'Total Movimientos',
      value: loading ? '...' : stats.totalMovements.toString(),
      icon: 'analytics',
      color: colors.info,
      subtitle: 'Histórico'
    },
    {
      id: 'avg-movements',
      title: 'Promedio por Usuario',
      value: loading ? '...' : stats.avgMovementsPerUser.toFixed(1),
      icon: 'calculator',
      color: colors.secondary,
      subtitle: `Región líder: ${stats.topRegion}`
    }
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="bar-chart" size={20} color={colors.primary} />
          <Text style={styles.title}>Estadísticas Generales</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        {statsCards.map((stat) => (
          <View key={stat.id} style={styles.statCard}>
            <View style={[styles.iconContainer, { backgroundColor: stat.color + '15' }]}>
              <Ionicons name={stat.icon} size={20} color={stat.color} />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statTitle}>{stat.title}</Text>
              <Text style={[styles.statValue, { color: stat.color }]}>
                {stat.value}
              </Text>
              <Text style={styles.statSubtitle}>{stat.subtitle}</Text>
            </View>
          </View>
        ))}
      </View>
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
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  statCard: {
    width: '48%',
    padding: 12,
    backgroundColor: colors.background,
    borderRadius: 10,
    alignItems: 'center',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statContent: {
    alignItems: 'center',
  },
  statTitle: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  statSubtitle: {
    fontSize: 10,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

export default AdminStatsOverview;
