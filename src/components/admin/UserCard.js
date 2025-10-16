import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { colors } from '../../styles/colors';

const UserCard = ({ user, onAction }) => {
  const getStatusColor = () => {
    return user.activo ? colors.success : colors.error;
  };

  const getTransportIcon = () => {
    switch (user.transporte) {
      case 'moto': return 'bicycle';
      case 'carro': return 'car';
      default: return 'location';
    }
  };

  const getRoleIcon = () => {
    switch (user.rol) {
      case 'ingeniero': return 'construct';
      case 'inspector': return 'search';
      default: return 'person';
    }
  };

  return (
    <View style={styles.container}>
      {/* Header de la tarjeta */}
      <TouchableOpacity
        style={styles.header}
        onPress={() => onAction('view')}
      >
        <View style={styles.userInfo}>
          <Text style={styles.userName} numberOfLines={1}>
            {user.nombre_completo}
          </Text>
          <Text style={styles.userEmail} numberOfLines={1}>
            {user.correo_electronico}
          </Text>
        </View>
        
        <View style={styles.statusContainer}>
          <View style={[styles.statusIndicator, { backgroundColor: getStatusColor() }]} />
          <Text style={[styles.statusText, { color: getStatusColor() }]}>
            {user.activo ? 'Activo' : 'Inactivo'}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Información detallada */}
      <View style={styles.details}>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="location" size={16} color={colors.primary} />
            <Text style={styles.detailText}>{user.region}</Text>
          </View>
          
          <View style={styles.detailItem}>
            <Ionicons name={getTransportIcon()} size={16} color={colors.primary} />
            <Text style={styles.detailText}>{user.transporte}</Text>
          </View>
          
          <View style={styles.detailItem}>
            <Ionicons name={getRoleIcon()} size={16} color={colors.primary} />
            <Text style={styles.detailText}>{user.rol}</Text>
          </View>
        </View>

        {user.ultimo_acceso && (
          <Text style={styles.lastAccess}>
            Último acceso: {format(new Date(user.ultimo_acceso), 'dd/MM/yyyy HH:mm', { locale: es })}
          </Text>
        )}
      </View>

      {/* Acciones */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.viewButton]}
          onPress={() => onAction('view')}
        >
          <Ionicons name="eye" size={16} color={colors.info} />
          <Text style={[styles.actionText, { color: colors.info }]}>Ver</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.toggleButton]}
          onPress={() => onAction('toggle_status')}
        >
          <Ionicons 
            name={user.activo ? 'pause' : 'play'} 
            size={16} 
            color={user.activo ? colors.warning : colors.success} 
          />
          <Text style={[styles.actionText, { 
            color: user.activo ? colors.warning : colors.success 
          }]}>
            {user.activo ? 'Pausar' : 'Activar'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => onAction('delete')}
        >
          <Ionicons name="trash" size={16} color={colors.error} />
          <Text style={[styles.actionText, { color: colors.error }]}>Eliminar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 16,
    paddingBottom: 12,
  },
  userInfo: {
    flex: 1,
    marginRight: 12,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  details: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detailText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginLeft: 4,
    textTransform: 'capitalize',
  },
  lastAccess: {
    fontSize: 10,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 4,
  },
  viewButton: {
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  toggleButton: {
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  deleteButton: {
    // Sin borde derecho
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

export default UserCard;
