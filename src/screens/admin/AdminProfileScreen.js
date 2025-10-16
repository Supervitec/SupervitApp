import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
  ActivityIndicator,
  TextInput,
  Modal,
  FlatList,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { logout } from '../../store/slices/authSlice';
import { adminService } from '../../services/adminService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { StyleSheet } from 'react-native';

const AdminProfileScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const admin = useSelector(state => state.auth.user);
  
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState({
    notificacionesPush: true,
    reportesAutomaticos: false,
    backupAutomatico: true,
    alertasDeSeguridad: true,
  });

  // Estados para modales
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showUsersModal, setShowUsersModal] = useState(false);
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  
  // Estados para gestión de usuarios
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [editUserData, setEditUserData] = useState({});
  
  // Estado para crear usuario
  const [newUserData, setNewUserData] = useState({
    nombre_completo: '',
    correo_electronico: '',
    contrasena: '',
    region: '',
    transporte: '',
    rol: 'usuario',
  });

  // Cargar configuración al iniciar
  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      setLoading(true);
      const response = await adminService.getAdminConfig();
      if (response) {
        setConfig(response);
      }
    } catch (error) {
      console.error('❌ Error cargando configuración:', error);
      Alert.alert('Error', 'No se pudo cargar la configuración');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSetting = async (setting) => {
    try {
      const newValue = !config[setting];
      console.log(`⚙️ Actualizando ${setting} a ${newValue}`);
      
      const response = await adminService.updateAdminConfig(setting, newValue);
      
      if (response.success) {
        setConfig(prev => ({ ...prev, [setting]: newValue }));
        Alert.alert('Éxito', `${setting} actualizado correctamente`);
      }
    } catch (error) {
      console.error(`❌ Error actualizando ${setting}:`, error);
      Alert.alert('Error', `No se pudo actualizar ${setting}`);
    }
  };

  // ===== GESTIÓN DE USUARIOS =====

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await adminService.getAllUsersForManagement(searchQuery);
      if (response.success) {
        setUsers(response.users);
      }
    } catch (error) {
      console.error('❌ Error cargando usuarios:', error);
      Alert.alert('Error', 'No se pudieron cargar los usuarios');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenUsersModal = () => {
    setShowUsersModal(true);
    loadUsers();
  };

  const handleOpenCreateUserModal = () => {
    setShowUsersModal(false);
    setShowCreateUserModal(true);
  };

  const handleSelectUserForPassword = (user) => {
    setSelectedUser(user);
    setShowUsersModal(false);
    setShowPasswordModal(true);
  };

  const handleSelectUserForEdit = (user) => {
    setSelectedUser(user);
    setEditUserData({
      nombre_completo: user.nombre_completo,
      correo_electronico: user.correo_electronico,
      region: user.region,
      transporte: user.transporte,
      rol: user.rol,
    });
    setShowUsersModal(false);
    setShowEditUserModal(true);
  };

  const handleChangePassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      Alert.alert('Error', 'La contraseña debe tener al menos 6 caracteres');
      return;
    }

    try {
      setLoading(true);
      const response = await adminService.changeUserPassword(selectedUser._id, newPassword);
      
      if (response.success) {
        Alert.alert('Éxito', response.mensaje);
        setShowPasswordModal(false);
        setNewPassword('');
        setSelectedUser(null);
        setShowUsersModal(true);
        loadUsers();
      }
    } catch (error) {
      console.error('❌ Error cambiando contraseña:', error);
      Alert.alert('Error', 'No se pudo cambiar la contraseña');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async () => {
    // Validaciones
    if (!newUserData.nombre_completo || !newUserData.correo_electronico || !newUserData.contrasena) {
      Alert.alert('Error', 'Nombre, correo y contraseña son obligatorios');
      return;
    }

    if (newUserData.contrasena.length < 6) {
      Alert.alert('Error', 'La contraseña debe tener al menos 6 caracteres');
      return;
    }

    try {
      setLoading(true);
      const response = await adminService.createUser(newUserData);
      
      if (response.success) {
        Alert.alert('✅ Usuario Creado', response.mensaje);
        setShowCreateUserModal(false);
        setNewUserData({
          nombre_completo: '',
          correo_electronico: '',
          contrasena: '',
          region: '',
          transporte: '',
          rol: 'usuario',
        });
        setShowUsersModal(true);
        loadUsers();
      }
    } catch (error) {
      console.error('❌ Error creando usuario:', error);
      Alert.alert('Error', error.mensaje || 'No se pudo crear el usuario');
    } finally {
      setLoading(false);
    }
  };

  const handleEditUser = async () => {
    try {
      setLoading(true);
      const response = await adminService.editUser(selectedUser._id, editUserData);
      
      if (response.success) {
        Alert.alert('Éxito', 'Usuario actualizado correctamente');
        setShowEditUserModal(false);
        setSelectedUser(null);
        setShowUsersModal(true);
        loadUsers();
      }
    } catch (error) {
      console.error('❌ Error editando usuario:', error);
      Alert.alert('Error', 'No se pudo editar el usuario');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = (user) => {
    Alert.alert(
      '⚠️ Confirmar Eliminación',
      `¿Estás seguro de eliminar a ${user.nombre_completo}?\n\nEsta acción es permanente y eliminará todos sus movimientos.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const response = await adminService.deleteUser(user._id);
              
              if (response.success) {
                Alert.alert('Éxito', response.mensaje);
                loadUsers();
              }
            } catch (error) {
              console.error('❌ Error eliminando usuario:', error);
              Alert.alert('Error', 'No se pudo eliminar el usuario');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  // ===== SISTEMA =====

  const handleExportAllData = async () => {
    Alert.alert(
      '📤 Exportar Datos',
      'Se exportarán TODOS los datos del sistema y se enviarán a supervitecingenieriasas@gmail.com\n\n¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Exportar',
          onPress: async () => {
            try {
              setLoading(true);
              const response = await adminService.exportAllData();
              
              if (response.success) {
                Alert.alert(
                  '✅ Exportación Exitosa',
                  `${response.mensaje}\n\nUsuarios: ${response.stats.usuarios}\nMovimientos: ${response.stats.movimientos}`
                );
              }
            } catch (error) {
              console.error('❌ Error exportando datos:', error);
              Alert.alert('Error', 'No se pudieron exportar los datos');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleResetSystem = async () => {
    Alert.alert(
      '🔄 Reiniciar Sistema',
      'Esto limpiará la caché local de la aplicación y te desconectará.\n\n¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reiniciar',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              
              // Limpiar caché local
              await AsyncStorage.clear();
              
              // Llamar al backend
              await adminService.resetSystem();
              
              Alert.alert(
                '✅ Sistema Reiniciado',
                'La aplicación se cerrará. Vuelve a iniciar sesión.',
                [
                  {
                    text: 'OK',
                    onPress: () => dispatch(logout())
                  }
                ]
              );
            } catch (error) {
              console.error('❌ Error reiniciando sistema:', error);
              Alert.alert('Error', 'No se pudo reiniciar el sistema');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Cerrar Sesión',
      '¿Estás seguro de que deseas cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Salir', onPress: () => dispatch(logout()), style: 'destructive' }
      ]
    );
  };

  const renderSettingItem = (setting) => (
    <View style={styles.settingItem} key={setting.id}>
      <View style={styles.settingInfo}>
        <Ionicons name={setting.icon} size={24} color={colors.primary} />
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{setting.title}</Text>
          <Text style={styles.settingSubtitle}>{setting.subtitle}</Text>
        </View>
      </View>
      <Switch
        value={config[setting.id]}
        onValueChange={() => handleToggleSetting(setting.id)}
        trackColor={{ false: colors.gray, true: colors.primary }}
        thumbColor={colors.white}
      />
    </View>
  );

  const renderActionItem = (action) => (
    <TouchableOpacity
      key={action.id}
      style={[styles.actionItem, action.danger && styles.dangerAction]}
      onPress={action.onPress}
    >
      <Ionicons
        name={action.icon}
        size={24}
        color={action.danger ? colors.error : colors.primary}
      />
      <Text style={[styles.actionText, action.danger && styles.dangerText]}>
        {action.title}
      </Text>
      <Ionicons name="chevron-forward" size={20} color={colors.gray} />
    </TouchableOpacity>
  );

  if (loading && !showPasswordModal && !showUsersModal && !showEditUserModal && !showCreateUserModal) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando configuración...</Text>
      </View>
    );
  }

  const configSections = [
    {
      title: 'Configuración General',
      items: [
        {
          id: 'notificacionesPush',
          title: 'Notificaciones Push',
          subtitle: 'Recibir alertas importantes',
          icon: 'notifications',
        },
        {
          id: 'reportesAutomaticos',
          title: 'Reportes Automáticos',
          subtitle: 'Generar reportes semanales',
          icon: 'document-text',
        },
        {
          id: 'backupAutomatico',
          title: 'Backup Automático',
          subtitle: 'Respaldo diario de datos',
          icon: 'cloud-upload',
        },
        {
          id: 'alertasDeSeguridad',
          title: 'Alertas de Seguridad',
          subtitle: 'Notificar eventos críticos',
          icon: 'shield-checkmark',
        },
      ],
    },
  ];

  const securityActions = [
    {
      id: 'manageUsers',
      title: 'Gestionar Usuarios',
      icon: 'people',
      onPress: handleOpenUsersModal,
    },
  ];

  const systemActions = [
    {
      id: 'resetSystem',
      title: 'Reiniciar Sistema',
      icon: 'refresh',
      danger: true,
      onPress: handleResetSystem,
    },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <Ionicons name="person-circle" size={80} color={colors.primary} />
        </View>
        <Text style={styles.adminName}>{admin?.nombre_completo || 'Administrador'}</Text>
        <Text style={styles.adminEmail}>{admin?.correo_electronico || ''}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>👑 Administrador</Text>
        </View>
      </View>

      {/* Configuración */}
      {configSections.map((section, index) => (
        <View key={index} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          {section.items.map(renderSettingItem)}
        </View>
      ))}

      {/* Seguridad */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔐 Seguridad</Text>
        {securityActions.map(renderActionItem)}
      </View>

      {/* Sistema */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>⚙️ Sistema</Text>
        {systemActions.map(renderActionItem)}
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={24} color={colors.error} />
        <Text style={styles.logoutText}>Cerrar Sesión</Text>
      </TouchableOpacity>

      {/* Modal de Gestión de Usuarios */}
      <Modal
        visible={showUsersModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowUsersModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Gestionar Usuarios</Text>
              <TouchableOpacity
                style={styles.createUserButton}
                onPress={handleOpenCreateUserModal}
              >
                <Ionicons name="person-add" size={20} color={colors.white} />
                <Text style={styles.createUserButtonText}>Crear Usuario</Text>
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar usuario..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={loadUsers}
            />

            <FlatList
              data={users}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => (
                <View style={styles.userItem}>
                  <View style={styles.userInfo}>
                    <Text style={styles.userName}>{item.nombre_completo}</Text>
                    <Text style={styles.userEmail}>{item.correo_electronico}</Text>
                    <Text style={styles.userDetails}>
                      {item.region} • {item.transporte}
                    </Text>
                  </View>
                  <View style={styles.userActions}>
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={() => handleSelectUserForPassword(item)}
                    >
                      <Ionicons name="key" size={20} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={() => handleSelectUserForEdit(item)}
                    >
                      <Ionicons name="create" size={20} color={colors.warning} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={() => handleDeleteUser(item)}
                    >
                      <Ionicons name="trash" size={20} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No se encontraron usuarios</Text>
              }
            />

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowUsersModal(false)}
            >
              <Text style={styles.closeButtonText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal de Crear Usuario */}
      <Modal
        visible={showCreateUserModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCreateUserModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Crear Nuevo Usuario</Text>

            <TextInput
              style={styles.input}
              placeholder="Nombre completo *"
              value={newUserData.nombre_completo}
              onChangeText={(text) =>
                setNewUserData({ ...newUserData, nombre_completo: text })
              }
            />

            <TextInput
              style={styles.input}
              placeholder="Correo electrónico *"
              value={newUserData.correo_electronico}
              onChangeText={(text) =>
                setNewUserData({ ...newUserData, correo_electronico: text })
              }
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="Contraseña * (mín. 6 caracteres)"
              value={newUserData.contrasena}
              onChangeText={(text) =>
                setNewUserData({ ...newUserData, contrasena: text })
              }
              secureTextEntry
            />

            <TextInput
              style={styles.input}
              placeholder="Región "
              value={newUserData.region}
              onChangeText={(text) =>
                setNewUserData({ ...newUserData, region: text })
              }
            />

            <TextInput
              style={styles.input}
              placeholder="Rol"
              value={newUserData.rol}
              onChangeText={(text) =>
                setNewUserData({ ...newUserData, rol: text })
              }
            />

            <TextInput
              style={styles.input}
              placeholder="Transporte"
              value={newUserData.transporte}
              onChangeText={(text) =>
                setNewUserData({ ...newUserData, transporte: text })
              }
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => {
                  setShowCreateUserModal(false);
                  setNewUserData({
                    nombre_completo: '',
                    correo_electronico: '',
                    contrasena: '',
                    region: '',
                    transporte: '',
                    rol: 'usuario',
                  });
                }}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.confirmButton]}
                onPress={handleCreateUser}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.confirmButtonText}>Crear</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal de Cambiar Contraseña */}
      <Modal
        visible={showPasswordModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPasswordModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Cambiar Contraseña</Text>
            <Text style={styles.modalSubtitle}>
              Usuario: {selectedUser?.nombre_completo}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Nueva contraseña (mín. 6 caracteres)"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => {
                  setShowPasswordModal(false);
                  setNewPassword('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.confirmButton]}
                onPress={handleChangePassword}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.confirmButtonText}>Cambiar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal de Editar Usuario */}
      <Modal
        visible={showEditUserModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditUserModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Editar Usuario</Text>

            <TextInput
              style={styles.input}
              placeholder="Nombre completo"
              value={editUserData.nombre_completo}
              onChangeText={(text) =>
                setEditUserData({ ...editUserData, nombre_completo: text })
              }
            />

            <TextInput
              style={styles.input}
              placeholder="Correo electrónico"
              value={editUserData.correo_electronico}
              onChangeText={(text) =>
                setEditUserData({ ...editUserData, correo_electronico: text })
              }
              keyboardType="email-address"
            />

            <TextInput
              style={styles.input}
              placeholder="Región"
              value={editUserData.region}
              onChangeText={(text) =>
                setEditUserData({ ...editUserData, region: text })
              }
            />

            <TextInput
              style={styles.input}
              placeholder="Transporte"
              value={editUserData.transporte}
              onChangeText={(text) =>
                setEditUserData({ ...editUserData, transporte: text })
              }
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => setShowEditUserModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.confirmButton]}
                onPress={handleEditUser}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.confirmButtonText}>Guardar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.textSecondary,
  },
  header: {
    backgroundColor: colors.white,
    padding: 24,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatarContainer: {
    marginBottom: 12,
  },
  adminName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  adminEmail: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  roleBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  roleText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    backgroundColor: colors.white,
    marginTop: 16,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingText: {
    marginLeft: 12,
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dangerAction: {
    backgroundColor: colors.errorLight,
  },
  actionText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: colors.text,
  },
  dangerText: {
    color: colors.error,
    fontWeight: '600',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    padding: 16,
    marginTop: 16,
    marginBottom: 32,
  },
  logoutText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: colors.error,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  modalSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  createUserButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  createUserButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  searchInput: {
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    fontSize: 16,
  },
  input: {
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    fontSize: 16,
  },
  userItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 14,
    color: colors.primary, 
    marginBottom: 2,
  },
  userDetails: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  userActions: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    padding: 8,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    padding: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  button: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: colors.background,
  },
  confirmButton: {
    backgroundColor: colors.primary,
  },
  cancelButtonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  closeButton: {
    backgroundColor: colors.background,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  closeButtonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default AdminProfileScreen;
