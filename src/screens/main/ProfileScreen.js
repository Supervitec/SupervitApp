import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  SafeAreaView,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { logout } from '../../store/slices/authSlice';
import { colors } from '../../styles/colors';
import Button from '../../components/common/Button';

const ProfileScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const user = useSelector(state => state.auth.user);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState({
    nombre_completo: user?.nombre_completo || '',
    correo_electronico: user?.correo_electronico || '',
    region: user?.region || '',
    transporte: user?.transporte || '',
  });

  const handleLogout = () => {
    Alert.alert(
      'Cerrar Sesión',
      '¿Estás seguro de que deseas salir?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Salir',
          style: 'destructive',
          onPress: () => {
            dispatch(logout());
            console.log('✅ Sesión cerrada');
          },
        },
      ]
    );
  };

  const handleSaveChanges = () => {
    Alert.alert(
      'Guardar Cambios',
      '¿Deseas guardar los cambios realizados?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Guardar',
          onPress: () => {
            // TODO: Implementar actualización en el backend
            console.log('💾 Guardando cambios:', editedData);
            Alert.alert('Éxito', 'Perfil actualizado correctamente');
            setIsEditing(false);
          },
        },
      ]
    );
  };

  const handleCancelEdit = () => {
    setEditedData({
      nombre_completo: user?.nombre_completo || '',
      correo_electronico: user?.correo_electronico || '',
      region: user?.region || '',
      transporte: user?.transporte || '',
    });
    setIsEditing(false);
  };

  const MenuItem = ({ icon, title, subtitle, onPress, danger = false }) => (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.menuItemLeft}>
        <View style={[styles.iconContainer, danger && styles.iconContainerDanger]}>
          <Ionicons
            name={icon}
            size={22}
            color={danger ? colors.error : colors.primary}
          />
        </View>
        <View style={styles.menuItemText}>
          <Text style={[styles.menuItemTitle, danger && styles.menuItemTitleDanger]}>
            {title}
          </Text>
          {subtitle && <Text style={styles.menuItemSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.nombre_completo?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
          </View>
          <Text style={styles.userName}>{user?.nombre_completo || 'Usuario'}</Text>
          <Text style={styles.userRole}>
            {user?.rol === 'admin' ? 'Administrador' : 'Usuario'}
          </Text>
        </View>

        {/* Información Personal */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Información Personal</Text>
            {!isEditing && (
              <TouchableOpacity onPress={() => setIsEditing(true)}>
                <Ionicons name="create-outline" size={22} color={colors.primary} />
              </TouchableOpacity>
            )}
          </View>

          {isEditing ? (
            <View style={styles.editForm}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Nombre Completo</Text>
                <TextInput
                  style={styles.input}
                  value={editedData.nombre_completo}
                  onChangeText={(text) =>
                    setEditedData({ ...editedData, nombre_completo: text })
                  }
                  placeholder="Ingresa tu nombre"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Correo Electrónico</Text>
                <TextInput
                  style={styles.input}
                  value={editedData.correo_electronico}
                  onChangeText={(text) =>
                    setEditedData({ ...editedData, correo_electronico: text })
                  }
                  placeholder="Ingresa tu correo"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Región</Text>
                <TextInput
                  style={styles.input}
                  value={editedData.region}
                  onChangeText={(text) =>
                    setEditedData({ ...editedData, region: text })
                  }
                  placeholder="Región"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Transporte</Text>
                <TextInput
                  style={styles.input}
                  value={editedData.transporte}
                  onChangeText={(text) =>
                    setEditedData({ ...editedData, transporte: text })
                  }
                  placeholder="Tipo de transporte"
                />
              </View>

              <View style={styles.editActions}>
                <Button
                  title="Cancelar"
                  onPress={handleCancelEdit}
                  variant="outline"
                  style={styles.editButton}
                />
                <Button
                  title="Guardar"
                  onPress={handleSaveChanges}
                  style={styles.editButton}
                />
              </View>
            </View>
          ) : (
            <View style={styles.infoCard}>
              <InfoRow icon="person-outline" label="Nombre" value={user?.nombre_completo} />
              <InfoRow icon="mail-outline" label="Correo" value={user?.correo_electronico} />
              <InfoRow icon="location-outline" label="Región" value={user?.region} />
              <InfoRow icon="car-outline" label="Transporte" value={user?.transporte} />
            </View>
          )}
        </View>

        {/* Opciones de Cuenta */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cuenta</Text>
          <View style={styles.menuContainer}>
            <MenuItem
              icon="key-outline"
              title="Cambiar Contraseña"
              subtitle="Actualiza tu contraseña"
              onPress={() => Alert.alert('En desarrollo', 'Próximamente disponible')}
            />
            <MenuItem
              icon="notifications-outline"
              title="Notificaciones"
              subtitle="Configura tus alertas"
              onPress={() => navigation.navigate('NotificationSettings')}
            />
            <MenuItem
              icon="shield-checkmark-outline"
              title="Privacidad y Seguridad"
              subtitle="Gestiona tu privacidad"
              onPress={() => Alert.alert('En desarrollo', 'Próximamente disponible')}
            />
          </View>
        </View>

        {/* Soporte */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Soporte</Text>
          <View style={styles.menuContainer}>
            <MenuItem
              icon="help-circle-outline"
              title="Centro de Ayuda"
              subtitle="Preguntas frecuentes"
              onPress={() => Alert.alert('En desarrollo', 'Próximamente disponible')}
            />
            <MenuItem
              icon="document-text-outline"
              title="Términos y Condiciones"
              onPress={() => Alert.alert('En desarrollo', 'Próximamente disponible')}
            />
            <MenuItem
              icon="information-circle-outline"
              title="Acerca de"
              subtitle="Versión 1.0.0"
              onPress={() => Alert.alert('Supervitec', 'Versión 1.0.0\n© 2025 Supervitec')}
            />
          </View>
        </View>

        {/* Cerrar Sesión */}
        <View style={styles.section}>
          <View style={styles.menuContainer}>
            <MenuItem
              icon="log-out-outline"
              title="Cerrar Sesión"
              onPress={handleLogout}
              danger
            />
          </View>
        </View>

        {/* Espaciado inferior */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const InfoRow = ({ icon, label, value }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoLeft}>
      <Ionicons name={icon} size={20} color={colors.textSecondary} />
      <Text style={styles.infoLabel}>{label}</Text>
    </View>
    <Text style={styles.infoValue}>{value || 'No especificado'}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
    backgroundColor: colors.surface,
  },
  avatarContainer: {
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  userName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  userRole: {
    fontSize: 14,
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
  },
  editForm: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.background,
  },
  editActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  editButton: {
    flex: 1,
  },
  menuContainer: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${colors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconContainerDanger: {
    backgroundColor: `${colors.error}20`,
  },
  menuItemText: {
    flex: 1,
  },
  menuItemTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.text,
  },
  menuItemTitleDanger: {
    color: colors.error,
  },
  menuItemSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
});

export default ProfileScreen;
