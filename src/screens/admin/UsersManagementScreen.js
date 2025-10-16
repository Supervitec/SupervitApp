import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Alert,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import UserCard from '../../components/admin/UserCard';
import FilterModal from '../../components/admin/FilterModal';
import  adminService  from '../../services/adminService';

import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';

const UsersManagementScreen = ({ navigation }) => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [filters, setFilters] = useState({
    region: 'all',
    rol: 'all',
    transporte: 'all',
    status: 'all'
  });

  // Función para cargar usuarios
  const loadUsers = async () => {
    try {
      setLoading(true);
      console.log('🔍 Cargando usuarios...');
      
      const response = await adminService.getUsers();
      
      // Manejar diferentes formatos de respuesta
      const usersData = Array.isArray(response) 
        ? response 
        : (response?.data && Array.isArray(response.data) 
          ? response.data 
          : (response?.usuarios && Array.isArray(response.usuarios)
            ? response.usuarios
            : []));

      setUsers(usersData);
      console.log('Usuarios cargados:', usersData.length);
      
    } catch (error) {
      console.error(' Error cargando usuarios:', error);
      Alert.alert('Error', 'No se pudieron cargar los usuarios');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Aplicar filtros y búsqueda
  useEffect(() => {
    let result = users;

    // Filtro de búsqueda por nombre o email
    if (searchText) {
      result = result.filter(user => 
        user.nombre_completo?.toLowerCase().includes(searchText.toLowerCase()) ||
        user.correo_electronico?.toLowerCase().includes(searchText.toLowerCase())
      );
    }

    // Filtros por categorías
    if (filters.region !== 'all') {
      result = result.filter(user => user.region === filters.region);
    }
    if (filters.rol !== 'all') {
      result = result.filter(user => user.rol === filters.rol);
    }
    if (filters.transporte !== 'all') {
      result = result.filter(user => user.transporte === filters.transporte);
    }
    if (filters.status !== 'all') {
      const isActive = filters.status === 'active';
      result = result.filter(user => user.activo === isActive);
    }

    setFilteredUsers(result);
  }, [users, searchText, filters]);

  const onRefresh = () => {
    setRefreshing(true);
    loadUsers();
  };

  // Manejar acciones de usuario
  const handleUserAction = async (action, user) => {
    switch (action) {
      case 'view':
        navigation.navigate('UserDetails', { userId: user._id || user.id, user });
        break;
      
      case 'toggle_status':
        await toggleUserStatus(user);
        break;
      
      case 'delete':
        confirmDeleteUser(user);
        break;
    }
  };

  // Cambiar estado de usuario 
  const toggleUserStatus = async (user) => {
    try {
      await adminService.toggleUserStatus(user._id || user.id);
      
      Alert.alert(
        'Estado Actualizado',
        `Usuario ${user.activo ? 'desactivado' : 'activado'} correctamente`
      );
      
      loadUsers();
      
    } catch (error) {
      console.error('❌ Error cambiando estado:', error);
      Alert.alert('Error', 'No se pudo actualizar el estado del usuario');
    }
  };

  // ✅ Confirmar eliminación de usuario
  const confirmDeleteUser = (user) => {
    Alert.alert(
      'Eliminar Usuario',
      `¿Estás seguro de que deseas eliminar a ${user.nombre_completo}? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => performDeleteUser(user)
        }
      ]
    );
  };

  // ✅ Eliminar usuario
  const performDeleteUser = async (user) => {
    try {
      await adminService.deleteUser(user._id || user.id);
      Alert.alert('Usuario Eliminado', 'El usuario ha sido eliminado correctamente');
      loadUsers(); 
    } catch (error) {
      console.error('❌ Error eliminando usuario:', error);
      Alert.alert('Error', 'No se pudo eliminar el usuario');
    }
  };

  const renderUser = ({ item }) => (
    <UserCard
      user={item}
      onAction={(action) => handleUserAction(action, item)}
    />
  );

  const getStatsText = () => {
    const total = users.length;
    const filtered = filteredUsers.length;
    const active = filteredUsers.filter(u => u.activo).length;
    
    if (filtered !== total) {
      return `${filtered} de ${total} usuarios (${active} activos)`;
    }
    return `${total} usuarios (${active} activos)`;
  };

  return (
    <View style={globalStyles.container}>
      {/* Barra de búsqueda y filtros */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por nombre o email..."
            value={searchText}
            onChangeText={setSearchText}
            placeholderTextColor={colors.textSecondary}
          />
        </View>
        
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilter(true)}
        >
          <Ionicons name="filter" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Estadísticas */}
      <View style={styles.statsContainer}>
        <Text style={styles.statsText}>{getStatsText()}</Text>
      </View>

      {/* Lista de usuarios */}
      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item._id || item.id || String(Math.random())}
        renderItem={renderUser}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={64} color={colors.textSecondary} />
            <Text style={styles.emptyText}>
              {loading ? 'Cargando usuarios...' : 'No se encontraron usuarios'}
            </Text>
            {!loading && users.length === 0 && (
              <TouchableOpacity 
                style={styles.retryButton}
                onPress={loadUsers}
              >
                <Text style={styles.retryButtonText}>Reintentar</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* Modal de filtros */}
      <FilterModal
        visible={showFilter}
        filters={filters}
        onApply={setFilters}
        onClose={() => setShowFilter(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  searchContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: colors.text,
  },
  filterButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 10,
  },
  statsContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  statsText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  listContainer: {
    padding: 16,
    paddingTop: 0,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 16,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 16,
  },
  retryButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default UsersManagementScreen;
