import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../styles/colors';

const { width } = Dimensions.get('window');
const chartWidth = width - 80;

const WeeklySummary = ({ weeklyData, loading }) => {
  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Ionicons name="bar-chart" size={20} color={colors.primary} />
            <Text style={styles.title}>Últimos 7 Días</Text>
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Cargando...</Text>
        </View>
      </View>
    );
  }

  const maxDistance = Math.max(...weeklyData.map(day => day.distance), 1);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="bar-chart" size={20} color={colors.primary} />
          <Text style={styles.title}>Últimos 7 Días</Text>
        </View>
      </View>

      <View style={styles.chartContainer}>
        <View style={styles.chart}>
          {weeklyData.map((day, index) => {
            const barHeight = maxDistance > 0 ? (day.distance / maxDistance) * 60 : 0;
            const hasData = day.distance > 0;
            
            return (
              <View key={index} style={styles.barContainer}>
                <View style={styles.barColumn}>
                  <View 
                    style={[
                      styles.bar, 
                      { 
                        height: Math.max(barHeight, hasData ? 4 : 2),
                        backgroundColor: hasData ? colors.primary : colors.disabled
                      }
                    ]} 
                  />
                </View>
                <Text style={styles.dayLabel}>{day.day}</Text>
                {hasData && (
                  <Text style={styles.distanceLabel}>
                    {day.distance < 1 ? 
                      `${(day.distance * 1000).toFixed(0)}m` : 
                      `${day.distance.toFixed(1)}km`
                    }
                  </Text>
                )}
              </View>
            );
          })}
        </View>

        <View style={styles.summary}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {weeklyData.reduce((sum, day) => sum + day.movements, 0)}
            </Text>
            <Text style={styles.summaryLabel}>Recorridos</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {weeklyData.reduce((sum, day) => sum + day.distance, 0).toFixed(1)} km
            </Text>
            <Text style={styles.summaryLabel}>Total</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {(weeklyData.reduce((sum, day) => sum + day.distance, 0) / 7).toFixed(1)} km
            </Text>
            <Text style={styles.summaryLabel}>Promedio</Text>
          </View>
        </View>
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
  loadingContainer: {
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textSecondary,
  },
  chartContainer: {
    alignItems: 'center',
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 80,
    paddingBottom: 10,
    gap: 8,
  },
  barContainer: {
    flex: 1,
    alignItems: 'center',
    minHeight: 60,
  },
  barColumn: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    minHeight: 60,
  },
  bar: {
    width: 20,
    borderRadius: 2,
    minHeight: 2,
  },
  dayLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  distanceLabel: {
    fontSize: 8,
    color: colors.primary,
    marginTop: 2,
    textAlign: 'center',
  },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 2,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});

export default WeeklySummary;
