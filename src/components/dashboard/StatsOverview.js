import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../styles/colors';

const StatsOverview = ({ todayStats, weeklyStats, loading }) => {
  const formatDistance = (km) => {
    if (km < 1) {
      return `${(km * 1000).toFixed(0)} m`;
    }
    return `${km.toFixed(1)} km`;
  };

  const formatTime = (minutes) => {
    if (minutes < 60) {
      return `${Math.round(minutes)} min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}h ${mins}m`;
  };

  const stats = [
    {
      id: 'today-distance',
      title: 'Distancia Hoy',
      value: loading ? '...' : formatDistance(todayStats.totalDistance),
      icon: 'speedometer',
      color: colors.primary,
      subtitle: `${todayStats.movements} recorrido${todayStats.movements !== 1 ? 's' : ''}`
    },
    {
      id: 'today-time',
      title: 'Tiempo Hoy',
      value: loading ? '...' : formatTime(todayStats.totalTime),
      icon: 'time',
      color: colors.info,
      subtitle: todayStats.avgSpeed > 0 ? `${todayStats.avgSpeed.toFixed(1)} km/h promedio` : 'Sin datos'
    },
    {
      id: 'month-total',
      title: 'Total del Mes',
      value: loading ? '...' : formatDistance(weeklyStats.totalDistance),
      icon: 'calendar',
      color: colors.success,
      subtitle: `${weeklyStats.totalMovements} recorridos`
    },
    {
      id: 'month-avg',
      title: 'Promedio Diario',
      value: loading ? '...' : formatDistance(weeklyStats.avgDistance),
      icon: 'trending-up',
      color: colors.secondary,
      subtitle: 'Este mes'
    }
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="analytics" size={20} color={colors.primary} />
          <Text style={styles.title}>Estadísticas</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        {stats.map((stat) => (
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

export default StatsOverview;
