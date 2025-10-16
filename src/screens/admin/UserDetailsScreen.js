import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

import UserStatsCard from '../../components/admin/UserStatsCard';
import UserMovementsList from '../../components/admin/UserMovementsList';
import adminService from '../../services/adminService';

import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { StyleSheet } from 'react-native';

const UserDetailsScreen = ({ route, navigation }) => {
  const { userId, user: initialUser } = route.params;
  
  const [user, setUser] = useState(initialUser || null);
  const [userStats, setUserStats] = useState({
    totalMovements: 0,
    totalDistance: 0,
    averageDistance: 0,
    maxSpeed: 0,
    totalTime: 0,
    lastActivity: null,
    rankingPosition: 0
  });
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);


  const getStatusColor = () => {
    if (user?.activo) {
      return colors.success || '#4CAF50';
    } else {
      return colors.error || '#F44336';
    }
  };

  // ✅ FUNCIÓN: getTransportIcon
  const getTransportIcon = () => {
    switch (user?.transporte?.toLowerCase()) {
      case 'carro':
        return 'car';
      case 'moto':
        return 'bicycle';
    }
  };

  const loadUserDetails = async () => {
    try {
      setLoading(true);
      
      let userDetails = null;
      let stats = {
        totalMovements: 0,
        totalDistance: 0,
        averageDistance: 0,
        maxSpeed: 0,
        totalTime: 0,
        lastActivity: null,
        rankingPosition: 0
      };
      let userMovements = [];

      // Obtener detalles del usuario
      try {
        userDetails = await adminService.getUserDetails(userId);
        setUser(userDetails);
        console.log('Usuario cargado:', userDetails);
      } catch (error) {
        console.error('Error obteniendo detalles de usuario:', error);
        if (initialUser) {
          setUser(initialUser);
        }
      }

      // Obtener estadísticas
      try {
        stats = await adminService.getUserStats(userId);
        setUserStats(stats);
        console.log('✅ Estadísticas cargadas:', stats);
      } catch (error) {
        console.error('❌ Error obteniendo estadísticas:', error);
        setUserStats(stats);
      }

      // ✅ Obtener movimientos
      try {
        userMovements = await adminService.getUserMovements(userId);
        setMovements(userMovements);
        console.log('✅ Movimientos cargados:', userMovements);
      } catch (error) {
        console.error('❌ Error obteniendo movimientos:', error);
        setMovements([]);
      }

    } catch (error) {
      console.error('❌ Error general cargando detalles de usuario:', error);
      Alert.alert('Error', 'No se pudieron cargar los detalles del usuario');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    console.log('🚀 UserDetailsScreen mounted with userId:', userId);
    loadUserDetails();
  }, [userId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadUserDetails();
    setRefreshing(false);
  };

  const handleUserAction = (action) => {
    switch (action) {
      case 'toggle_status':
        toggleUserStatus();
        break;
      case 'send_message':
        Alert.alert('Info', 'Función de mensajería en desarrollo');
        break;
      case 'view_history':
        Alert.alert('Info', 'Mostrando historial completo');
        break;
      case 'edit_user':
        Alert.alert('Info', 'Edición de usuario en desarrollo');
        break;
      case 'delete_user':
        confirmDeleteUser();
        break;
    }
  };

  const toggleUserStatus = async () => {
  try {
    console.log('🔄 Toggleando estado del usuario:', userId);
    const result = await adminService.toggleUserStatus(userId);
    
    // ✅ Manejar diferentes tipos de respuesta
    if (result.success) {
      let alertTitle = 'Estado Actualizado';
      let alertMessage;
      
      if (result.simulated) {
        alertTitle = 'Estado Actualizado (Simulación)';
        alertMessage = 'El estado del usuario ha sido actualizado correctamente.\n\n' +
                      '💡 Nota: Esta es una simulación ya que el endpoint del backend ' +
                      'está en desarrollo.';
      } else {
        alertMessage = `Usuario ${user.activo ? 'desactivado' : 'activado'} correctamente`;
      }
        
      Alert.alert(alertTitle, alertMessage);
      
      // ✅ Solo recargar datos si el cambio fue real
      if (!result.simulated) {
        loadUserDetails();
      }
    } else {
      // ✅ Manejar caso de fallo
      Alert.alert(
        'Información',
        'La función de cambiar estado de usuario estará disponible próximamente.\n\n' +
        'El endpoint del backend está en desarrollo.'
      );
    }
  } catch (error) {
    console.error('❌ Error toggleUserStatus:', error);
    Alert.alert(
      'Información',
      'La función de cambiar estado está en desarrollo y estará disponible pronto.'
    );
  }
};

  const confirmDeleteUser = () => {
    Alert.alert(
      'Eliminar Usuario',
      `¿Estás seguro de que deseas eliminar a ${user?.nombre_completo}?\n\nEsta acción eliminará permanentemente:\n• Todos sus movimientos\n• Su historial completo\n• Datos asociados\n\nEsta acción NO se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: deleteUser
        }
      ]
    );
  };

  // ✅ USAR adminService.deleteUser en lugar de fetch directo
  const deleteUser = async () => {
    try {
      console.log('🗑️ Eliminando usuario con ID:', userId);
      
      const result = await adminService.deleteUser(userId);
      console.log('✅ Usuario eliminado exitosamente:', result);
      
      Alert.alert(
        'Usuario Eliminado', 
        'El usuario ha sido eliminado correctamente',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack()
          }
        ]
      );
      
    } catch (error) {
      console.error('❌ Error eliminando usuario:', error);
      Alert.alert(
        'Error', 
        error.message || 'No se pudo eliminar el usuario'
      );
    }
  };

  const getRoleIcon = () => {
    switch (user?.rol) {
      case 'ingeniero': return 'construct';
      case 'inspector': return 'search';
      default: return 'person';
    }
  };

  if (loading && !user) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Cargando detalles del usuario...</Text>
      </View>
    );
  }

  return (
    <View style={globalStyles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
          />
        }
        style={styles.scrollView}
      >
        {/* Header del usuario */}
        <View style={styles.userHeader}>
          <View style={styles.userAvatar}>
            <Ionicons 
              name="person" 
              size={32} 
              color={colors.primary} 
            />
          </View>
          
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.nombre_completo}</Text>
            <Text style={styles.userEmail}>{user?.correo_electronico}</Text>
            
            <View style={styles.statusRow}>
              <View style={[styles.statusIndicator, { backgroundColor: getStatusColor() }]} />
              <Text style={[styles.statusText, { color: getStatusColor() }]}>
                {user?.activo ? 'Usuario Activo' : 'Usuario Inactivo'}
              </Text>
            </View>
          </View>
        </View>

        {/* Información básica */}
        <View style={styles.basicInfo}>
          <Text style={styles.sectionTitle}>Información Personal</Text>
          
          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Ionicons name="location" size={20} color={colors.primary} />
              <View style={styles.infoText}>
                <Text style={styles.infoLabel}>Región</Text>
                <Text style={styles.infoValue}>{user?.region}</Text>
              </View>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name={getTransportIcon()} size={20} color={colors.primary} />
              <View style={styles.infoText}>
                <Text style={styles.infoLabel}>Transporte</Text>
                <Text style={styles.infoValue}>{user?.transporte}</Text>
              </View>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name={getRoleIcon()} size={20} color={colors.primary} />
              <View style={styles.infoText}>
                <Text style={styles.infoLabel}>Rol</Text>
                <Text style={styles.infoValue}>{user?.rol}</Text>
              </View>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="calendar" size={20} color={colors.primary} />
              <View style={styles.infoText}>
                <Text style={styles.infoLabel}>Registro</Text>
                <Text style={styles.infoValue}>
                  {user?.created_at ? 
                    format(new Date(user.created_at), 'dd/MM/yyyy', { locale: es }) : 
                    'N/A'
                  }
                </Text>
              </View>
            </View>

            {user?.ultimo_acceso && (
              <View style={styles.infoItem}>
                <Ionicons name="time" size={20} color={colors.primary} />
                <View style={styles.infoText}>
                  <Text style={styles.infoLabel}>Último acceso</Text>
                  <Text style={styles.infoValue}>
                    {format(new Date(user.ultimo_acceso), 'dd/MM/yyyy HH:mm', { locale: es })}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Estadísticas del usuario */}
        <UserStatsCard 
          stats={userStats} 
          loading={loading} 
        />

        {/* Lista de movimientos recientes */}
        <UserMovementsList 
          movements={movements.slice(0, 5)} 
          loading={loading}
          onViewMovement={(movement) => navigation.navigate('MovementDetails', { movement })}
          onViewAll={() => Alert.alert('Info', 'Mostrando todos los movimientos')}
        />
      </ScrollView>
    </View>
  );
};

// ✅ Mantener los estilos exactamente igual
const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userHeader: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  userAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
  },
  basicInfo: {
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 16,
  },
  infoGrid: {
    gap: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    marginLeft: 12,
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.text,
    textTransform: 'capitalize',
  },
  actionsSection: {
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionButton: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default UserDetailsScreen;
