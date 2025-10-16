import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../styles/colors';

const SystemStatus = ({ health, loading }) => {
  const getHealthColor = () => {
    if (health >= 90) return colors.success;
    if (health >= 70) return colors.warning;
    return colors.error;
  };

  const getHealthIcon = () => {
    if (health >= 90) return 'checkmark-circle';
    if (health >= 70) return 'warning';
    return 'alert-circle';
  };

  const getHealthText = () => {
    if (health >= 90) return 'Sistema Operativo';
    if (health >= 70) return 'Atención Requerida';
    return 'Sistema Crítico';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
          <Text style={styles.title}>Estado del Sistema</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.healthIndicator}>
          <Ionicons 
            name={getHealthIcon()} 
            size={32} 
            color={getHealthColor()} 
          />
          <View style={styles.healthInfo}>
            <Text style={[styles.healthText, { color: getHealthColor() }]}>
              {loading ? 'Verificando...' : getHealthText()}
            </Text>
            <Text style={styles.healthPercentage}>
              {loading ? '...' : `${health}%`}
            </Text>
          </View>
        </View>

        <View style={styles.healthBar}>
          <View 
            style={[
              styles.healthBarFill, 
              { 
                width: `${health}%`,
                backgroundColor: getHealthColor()
              }
            ]} 
          />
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
  content: {
    alignItems: 'center',
  },
  healthIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  healthInfo: {
    marginLeft: 12,
    alignItems: 'flex-start',
  },
  healthText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  healthPercentage: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  healthBar: {
    width: '100%',
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  healthBarFill: {
    height: '100%',
    borderRadius: 3,
  },
});

export default SystemStatus;
