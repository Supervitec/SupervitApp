import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../styles/colors';

const TrackingQuickActions = ({ 
  isActive, 
  isPaused, 
  onAction, 
  onViewTracking 
}) => {
  const getMainAction = () => {
    if (!isActive) {
      return {
        title: 'Iniciar Recorrido',
        icon: 'play-circle',
        color: colors.success,
        action: 'start'
      };
    }

    if (isPaused) {
      return {
        title: 'Reanudar',
        icon: 'play-circle',
        color: colors.success,
        action: 'resume'
      };
    }

    return {
      title: 'Pausar',
      icon: 'pause-circle',
      color: colors.warning,
      action: 'pause'
    };
  };

  const mainAction = getMainAction();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="navigate" size={20} color={colors.primary} />
          <Text style={styles.title}>Control de Recorrido</Text>
        </View>
      </View>

      <View style={styles.actionsGrid}>
        {/* Acción principal */}
        <TouchableOpacity
          style={[styles.mainAction, { backgroundColor: mainAction.color + '15' }]}
          onPress={() => onAction(mainAction.action)}
        >
          <Ionicons 
            name={mainAction.icon} 
            size={32} 
            color={mainAction.color} 
          />
          <Text style={[styles.mainActionText, { color: mainAction.color }]}>
            {mainAction.title}
          </Text>
        </TouchableOpacity>

        {/* Acciones secundarias */}
        <View style={styles.secondaryActions}>
          {isActive && (
            <TouchableOpacity
              style={styles.secondaryAction}
              onPress={() => onAction('finish')}
            >
              <Ionicons name="stop-circle" size={24} color={colors.error} />
              <Text style={styles.secondaryActionText}>Finalizar</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.secondaryAction}
            onPress={onViewTracking}
          >
            <Ionicons name="analytics" size={24} color={colors.info} />
            <Text style={styles.secondaryActionText}>Ver Detalles</Text>
          </TouchableOpacity>
        </View>
      </View>

      {isActive && (
        <View style={styles.statusBanner}>
          <View style={[styles.statusIndicator, { 
            backgroundColor: isPaused ? colors.warning : colors.success 
          }]} />
          <Text style={styles.statusText}>
            {isPaused ? 'Recorrido pausado' : 'Recorrido en progreso'}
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
  actionsGrid: {
    gap: 12,
  },
  mainAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  mainActionText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  secondaryActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 12,
  },
  secondaryAction: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.background,
    borderRadius: 8,
    gap: 4,
  },
  secondaryActionText: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    padding: 8,
    backgroundColor: colors.background,
    borderRadius: 6,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
});

export default TrackingQuickActions;
