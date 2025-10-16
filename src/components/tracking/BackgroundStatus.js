import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../styles/colors';

const BackgroundStatus = ({ 
  isActive, 
  isPaused, 
  distance, 
  elapsedTime,
  onToggleDetails 
}) => {
  if (!isActive) return null;

  const getStatusIcon = () => {
    if (isPaused) return 'pause-circle';
    return 'play-circle';
  };

  const getStatusColor = () => {
    if (isPaused) return colors.warning;
    return colors.success;
  };

  const getStatusText = () => {
    if (isPaused) return 'Tracking Pausado';
    return 'Tracking Activo en Background';
  };

  return (
    <TouchableOpacity 
      style={[styles.container, { borderLeftColor: getStatusColor() }]}
      onPress={onToggleDetails}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Ionicons 
            name={getStatusIcon()} 
            size={20} 
            color={getStatusColor()} 
          />
          <Text style={[styles.statusText, { color: getStatusColor() }]}>
            {getStatusText()}
          </Text>
        </View>
        
        <View style={styles.stats}>
          <Text style={styles.statText}>📍 {distance}</Text>
          <Text style={styles.statText}>⏱️ {elapsedTime}</Text>
        </View>
      </View>
      
      <Ionicons 
        name="chevron-forward" 
        size={20} 
        color={colors.textSecondary} 
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 12,
    marginVertical: 8,
    borderLeftWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 3,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  statusText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: 'bold',
  },
  stats: {
    flexDirection: 'row',
    gap: 15,
  },
  statText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});

export default BackgroundStatus;
