import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../styles/colors';

const QuickActions = ({ onAction }) => {
  const actions = [
    {
      id: 'users',
      title: 'Gestionar\nUsuarios',
      icon: 'people',
      color: colors.primary,
    },
    {
      id: 'reports',
      title: 'Ver\nReportes',
      icon: 'analytics',
      color: colors.info,
    },
    {
      id: 'export',
      title: 'Exportar\nDatos',
      icon: 'download',
      color: colors.success,
    },
    {
      id: 'settings',
      title: 'Configurar\nSistema',
      icon: 'settings',
      color: colors.secondary,
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="flash" size={20} color={colors.primary} />
          <Text style={styles.title}>Acciones Rápidas</Text>
        </View>
      </View>

      <View style={styles.actionsGrid}>
        {actions.map((action) => (
          <TouchableOpacity
            key={action.id}
            style={[styles.actionButton, { backgroundColor: action.color + '15' }]}
            onPress={() => onAction(action.id)}
          >
            <Ionicons name={action.icon} size={32} color={action.color} />
            <Text style={[styles.actionTitle, { color: action.color }]}>
              {action.title}
            </Text>
          </TouchableOpacity>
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionButton: {
    width: '48%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    padding: 16,
  },
  actionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 16,
  },
});

export default QuickActions;
