import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
  RefreshControl,
  Platform,
  Linking,
  StyleSheet,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { logout } from '../../store/slices/authSlice'; 
import { globalStyles } from '../../styles/globalStyles'; 
import { colors } from '../../styles/colors'; 

const ProfileScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const user = useSelector(state => state.auth.user);
  
  // Estados
  const [refreshing, setRefreshing] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [settings, setSettings] = useState({
    notificaciones: true,
    trackingAutomatico: false,
    modoAhorroBateria: false,
    precisionGPS: 'high',
  });

  // Cargar datos del perfil
  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      setProfileData(user);
    } catch (error) {
      console.error('Error cargando perfil:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProfileData();
    setRefreshing(false);
  };

  // ===== SECCIONES DEL PERFIL =====

  const profileSections = [
    {
      title: 'Mi Información',
      items: [
        {
          id: 'edit-profile',
          icon: 'person-outline',
          title: 'Editar Perfil',
          subtitle: 'Actualiza tu información personal',
          onPress: () => handleEditProfile(),
        },
        {
          id: 'change-photo',
          icon: 'camera-outline',
          title: 'Cambiar Foto de Perfil',
          subtitle: 'Sube una nueva foto',
          onPress: () => handleChangePhoto(),
        },
        {
          id: 'change-password',
          icon: 'lock-closed-outline',
          title: 'Cambiar Contraseña',
          subtitle: 'Actualiza tu contraseña',
          onPress: () => handleChangePassword(),
        },
      ],
    },
    {
      title: 'Preferencias',
      items: [
        {
          id: 'notifications',
          icon: 'notifications-outline',
          title: 'Notificaciones Push',
          subtitle: 'Recibir alertas importantes',
          type: 'switch',
          value: settings.notificaciones,
          onToggle: (value) => handleToggleSetting('notificaciones', value),
        },
        {
          id: 'auto-tracking',
          icon: 'navigate-outline',
          title: 'Tracking Automático',
          subtitle: 'Iniciar tracking al abrir la app',
          type: 'switch',
          value: settings.trackingAutomatico,
          onToggle: (value) => handleToggleSetting('trackingAutomatico', value),
        },
        {
          id: 'battery-saver',
          icon: 'battery-charging-outline',
          title: 'Modo Ahorro de Batería',
          subtitle: 'Reduce frecuencia de actualización GPS',
          type: 'switch',
          value: settings.modoAhorroBateria,
          onToggle: (value) => handleToggleSetting('modoAhorroBateria', value),
        },
        {
          id: 'gps-precision',
          icon: 'location-outline',
          title: 'Precisión GPS',
          subtitle: `Actual: ${settings.precisionGPS === 'high' ? 'Alta' : settings.precisionGPS === 'medium' ? 'Media' : 'Baja'}`,
          onPress: () => handleChangeGPSPrecision(),
        },
      ],
    },
    {
      title: 'Mis Datos',
      items: [
        {
          id: 'my-stats',
          icon: 'stats-chart-outline',
          title: 'Mis Estadísticas',
          subtitle: 'Ver resumen de actividad',
          onPress: () => navigation.navigate('Dashboard'),
        },
        {
          id: 'my-movements',
          icon: 'map-outline',
          title: 'Mis Recorridos',
          subtitle: 'Historial de movimientos',
          onPress: () => navigation.navigate('History'),
        },
      ],
    },
    {
      title: 'Soporte',
      items: [
        {
          id: 'about',
          icon: 'information-circle-outline',
          title: 'Acerca de Supervitec',
          subtitle: 'Versión 1.0.0',
          onPress: () => handleShowAbout(),
        },
      ],
    },
  ];

  // ===== FUNCIONES DE MANEJO =====

  const handleEditProfile = () => {
    Alert.alert(
      'Editar Perfil',
      'Esta función estará disponible próximamente',
      [{ text: 'OK' }]
    );
  };

  const handleChangePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permisos Requeridos',
          'Necesitamos acceso a tu galería para cambiar la foto de perfil.',
          [{ text: 'OK' }]
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        Alert.alert('Éxito', 'Foto de perfil actualizada correctamente');
      }
    } catch (error) {
      console.error('Error cambiando foto:', error);
      Alert.alert('Error', 'No se pudo actualizar la foto de perfil');
    }
  };

  const handleChangePassword = () => {
    Alert.alert(
      'Cambiar Contraseña',
      'Esta función estará disponible próximamente',
      [{ text: 'OK' }]
    );
  };

  const handleToggleSetting = (setting, value) => {
    setSettings(prev => ({
      ...prev,
      [setting]: value,
    }));

    console.log(`Setting ${setting} changed to:`, value);
  };

  const handleChangeGPSPrecision = () => {
    Alert.alert(
      'Precisión GPS',
      'Selecciona el nivel de precisión:',
      [
        {
          text: 'Baja (Ahorra batería)',
          onPress: () => {
            setSettings(prev => ({ ...prev, precisionGPS: 'low' }));
          },
        },
        {
          text: 'Media (Recomendado)',
          onPress: () => {
            setSettings(prev => ({ ...prev, precisionGPS: 'medium' }));
          },
        },
        {
          text: 'Alta (Mayor precisión)',
          onPress: () => {
            setSettings(prev => ({ ...prev, precisionGPS: 'high' }));
          },
        },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  const handleShowAbout = () => {
    Alert.alert(
      'Supervitec App',
      'Versión 1.0.0\n\nSistema de Seguridad y Salud en el Trabajo\n\n© 2025 Supervitec Ingeniería',
      [{ text: 'OK' }]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Cerrar Sesión',
      '¿Estás seguro que deseas cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Salir',
          style: 'destructive',
          onPress: () => dispatch(logout()),
        },
      ]
    );
  };

  // ===== RENDERIZADO =====

  const renderMenuItem = (item) => {
    return (
      <TouchableOpacity
        key={item.id}
        style={styles.menuItem}
        onPress={item.onPress}
        disabled={item.type === 'switch'}
      >
        <View style={styles.menuItemLeft}>
          <View style={styles.menuIcon}>
            <Ionicons name={item.icon} size={20} color={colors.primary} />
          </View>
          <View style={styles.menuText}>
            <Text style={styles.menuTitle}>{item.title}</Text>
            <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
          </View>
        </View>

        {item.type === 'switch' ? (
          <Switch
            value={item.value}
            onValueChange={item.onToggle}
            trackColor={{ false: colors.disabled, true: `${colors.primary}50` }}
            thumbColor={item.value ? colors.primary : colors.surface}
          />
        ) : (
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={globalStyles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header con información del usuario */}
        <View style={styles.profileHeader}>
          <TouchableOpacity style={styles.profileAvatar} onPress={handleChangePhoto}>
            <Ionicons name="person" size={40} color={colors.primary} />
            <View style={styles.cameraIcon}>
              <Ionicons name="camera" size={16} color={colors.surface} />
            </View>
          </TouchableOpacity>
          
          <Text style={styles.userName}>{user?.nombre_completo || 'Usuario'}</Text>
          <Text style={styles.userEmail}>{user?.correo_electronico || 'email@ejemplo.com'}</Text>
          
          <View style={styles.userBadges}>
            <View style={[styles.badge, { backgroundColor: `${colors.primary}15` }]}>
              <Ionicons name="shield-checkmark" size={14} color={colors.primary} />
              <Text style={[styles.badgeText, { color: colors.primary }]}>
                {user?.rol || 'usuario'}
              </Text>
            </View>
            <View style={[styles.badge, { backgroundColor: `${colors.info}15` }]}>
              <Ionicons name="location" size={14} color={colors.info} />
              <Text style={[styles.badgeText, { color: colors.info }]}>
                {user?.region || 'Sin región'}
              </Text>
            </View>
          </View>
        </View>

        {/* Secciones del menú */}
        {profileSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionContent}>
              {section.items.map(renderMenuItem)}
            </View>
          </View>
        ))}

        {/* Botón de cerrar sesión */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </TouchableOpacity>

        {/* Espaciado inferior */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

// ✅ CAMBIO CRÍTICO: Mover StyleSheet.create() DESPUÉS del import y usar una función
const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  profileHeader: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    marginHorizontal: 16,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  profileAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    position: 'relative',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  userName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  userBadges: {
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 12,
  },
  sectionContent: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  menuText: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
    marginHorizontal: 16,
    marginTop: 8,
    gap: 8,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.error,
  },
});

export default ProfileScreen;
