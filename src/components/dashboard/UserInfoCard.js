import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../styles/colors';

const UserInfoCard = ({ user, todayStats, onPress }) => {
  const getTransportIcon = () => {
    switch (user?.transporte) {
      case 'moto': return 'bicycle';
      case 'carro': return 'car';
      default: return 'location';
    }
  };

  const getRoleIcon = () => {
    switch (user?.rol) {
      case 'ingeniero': return 'construct';
      case 'inspector': return 'search';
      default: return 'person';
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="id-card" size={20} color={colors.primary} />
          <Text style={styles.title}>Mi Perfil</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </View>

      <View style={styles.content}>
        <View style={styles.infoGrid}>
          <View style={styles.infoItem}>
            <View style={styles.iconContainer}>
              <Ionicons name="location" size={18} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.infoLabel}>Región</Text>
              <Text style={styles.infoValue}>{user?.region}</Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <View style={styles.iconContainer}>
              <Ionicons name={getTransportIcon()} size={18} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.infoLabel}>Transporte</Text>
              <Text style={styles.infoValue}>{user?.transporte}</Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <View style={styles.iconContainer}>
              <Ionicons name={getRoleIcon()} size={18} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.infoLabel}>Rol</Text>
              <Text style={styles.infoValue}>{user?.rol}</Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <View style={styles.iconContainer}>
              <Ionicons name="today" size={18} color={colors.success} />
            </View>
            <View>
              <Text style={styles.infoLabel}>Hoy</Text>
              <Text style={styles.infoValue}>
                {todayStats.movements} recorrido{todayStats.movements !== 1 ? 's' : ''}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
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
  content: {
    marginTop: 8,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    marginBottom: 12,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryLight + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    textTransform: 'capitalize',
  },
});

export default UserInfoCard;
