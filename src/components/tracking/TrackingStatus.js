import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../styles/colors';
import { globalStyles } from '../../styles/globalStyles';

const TrackingStatus = ({ 
  distance, 
  maxSpeed, 
  elapsedTime, 
  positionsCount,
  isActive,
  isPaused 
}) => {
  const getStatusColor = () => {
    if (!isActive) return colors.disabled;
    if (isPaused) return colors.warning;
    return colors.success;
  };

  const getStatusText = () => {
    if (!isActive) return 'Inactivo';
    if (isPaused) return 'Pausado';
    return 'Activo';
  };

  return (
    <View style={styles.container}>
      <View style={styles.statusRow}>
        <View style={[styles.statusIndicator, { backgroundColor: getStatusColor() }]} />
        <Text style={styles.statusText}>{getStatusText()}</Text>
      </View>
      
      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Distancia</Text>
          <Text style={styles.statValue}>{distance}</Text>
        </View>
        
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Vel. Máxima</Text>
          <Text style={styles.statValue}>{maxSpeed}</Text>
        </View>
        
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Tiempo</Text>
          <Text style={styles.statValue}>{elapsedTime}</Text>
        </View>
        
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Puntos GPS</Text>
          <Text style={styles.statValue}>{positionsCount}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 15,
    marginVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '48%',
    alignItems: 'center',
    marginVertical: 5,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
  },
});

export default TrackingStatus;
