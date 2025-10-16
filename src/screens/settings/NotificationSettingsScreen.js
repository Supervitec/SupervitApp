import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { StyleSheet } from 'react-native';

const NotificationSettingsScreen = () => {
  const [settings, setSettings] = useState({
    trackingNotifications: true,
    adminNotifications: true,
    systemNotifications: true,
    reminderNotifications: true,
    soundEnabled: true,
    vibrationEnabled: true,
    quietHours: false,
    quietStart: '22:00',
    quietEnd: '07:00',
  });

  const [loading, setLoading] = useState(true);

  // Cargar configuración guardada
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const savedSettings = await AsyncStorage.getItem('@notification_settings');
      if (savedSettings) {
        setSettings(JSON.parse(savedSettings));
      }
    } catch (error) {
      console.error('Error cargando configuración:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async (newSettings) => {
    try {
      await AsyncStorage.setItem('@notification_settings', JSON.stringify(newSettings));
      setSettings(newSettings);
    } catch (error) {
      console.error('Error guardando configuración:', error);
      Alert.alert('Error', 'No se pudo guardar la configuración');
    }
  };

  const handleSettingToggle = (key) => {
    const newSettings = {
      ...settings,
      [key]: !settings[key]
    };
    saveSettings(newSettings);
  };

  const testNotification = async () => {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🔔 Notificación de Prueba',
          body: 'Esta es una notificación de prueba para verificar tu configuración',
          data: { type: 'test' },
        },
        trigger: null,
      });

      Alert.alert('Notificación Enviada', 'Revisa tu panel de notificaciones');
    } catch (error) {
      Alert.alert('Error', 'No se pudo enviar la notificación de prueba');
    }
  };

  const requestPermissions = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status === 'granted') {
        Alert.alert('Permisos Otorgados', 'Ahora puedes recibir notificaciones');
      } else {
        Alert.alert('Permisos Denegados', 'Ve a Configuración para habilitar notificaciones');
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudieron solicitar los permisos');
    }
  };

  const settingSections = [
    {
      title: 'Tipos de Notificaciones',
      items: [
        {
          key: 'trackingNotifications',
          title: 'Notificaciones de Tracking',
          subtitle: 'Alertas sobre el estado de tu seguimiento GPS',
          icon: 'navigate'
        },
        {
          key: 'adminNotifications',
          title: 'Notificaciones Administrativas',
          subtitle: 'Mensajes importantes del administrador',
          icon: 'shield-checkmark'
        },
        {
          key: 'systemNotifications',
          title: 'Notificaciones del Sistema',
          subtitle: 'Actualizaciones y estado de la aplicación',
          icon: 'settings'
        },
        {
          key: 'reminderNotifications',
          title: 'Recordatorios',
          subtitle: 'Recordatorios automáticos de uso',
          icon: 'alarm'
        }
      ]
    },
    {
      title: 'Configuración de Alertas',
      items: [
        {
          key: 'soundEnabled',
          title: 'Sonido',
          subtitle: 'Reproducir sonido con las notificaciones',
          icon: 'volume-high'
        },
        {
          key: 'vibrationEnabled',
          title: 'Vibración',
          subtitle: 'Vibrar al recibir notificaciones',
          icon: 'phone-portrait'
        },
        {
          key: 'quietHours',
          title: 'Horario Silencioso',
          subtitle: 'No molestar durante ciertas horas',
          icon: 'moon'
        }
      ]
    }
  ];

  const renderSettingItem = (item, sectionIndex) => (
    <View key={item.key} style={styles.settingItem}>
      <View style={styles.settingLeft}>
        <View style={styles.settingIcon}>
          <Ionicons name={item.icon} size={20} color={colors.primary} />
        </View>
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{item.title}</Text>
          <Text style={styles.settingSubtitle}>{item.subtitle}</Text>
        </View>
      </View>
      
      <Switch
        value={settings[item.key]}
        onValueChange={() => handleSettingToggle(item.key)}
        trackColor={{ false: colors.disabled, true: colors.primary + '50' }}
        thumbColor={settings[item.key] ? colors.primary : colors.surface}
      />
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Cargando configuración...</Text>
      </View>
    );
  }

  return (
    <View style={globalStyles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="notifications" size={32} color={colors.primary} />
          <Text style={styles.headerTitle}>Configuración de Notificaciones</Text>
          <Text style={styles.headerSubtitle}>
            Personaliza cómo y cuándo recibir notificaciones
          </Text>
        </View>

        {/* Secciones de configuración */}
        {settingSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionContent}>
              {section.items.map(item => renderSettingItem(item, sectionIndex))}
            </View>
          </View>
        ))}

        {/* Horario silencioso */}
        {settings.quietHours && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Configuración de Horario Silencioso</Text>
            <View style={styles.sectionContent}>
              <Text style={styles.quietHoursText}>
                Las notificaciones estarán silenciadas desde las {settings.quietStart} hasta las {settings.quietEnd}
              </Text>
              <TouchableOpacity style={styles.configureButton}>
                <Text style={styles.configureButtonText}>Configurar Horarios</Text>
                <Ionicons name="time" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Acciones */}
        <View style={styles.actionsSection}>
          <TouchableOpacity style={styles.actionButton} onPress={testNotification}>
            <Ionicons name="notifications" size={20} color={colors.primary} />
            <Text style={styles.actionButtonText}>Enviar Notificación de Prueba</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={requestPermissions}>
            <Ionicons name="shield-checkmark" size={20} color={colors.success} />
            <Text style={styles.actionButtonText}>Solicitar Permisos</Text>
          </TouchableOpacity>
        </View>

        {/* Información adicional */}
        <View style={styles.infoSection}>
          <Text style={styles.infoTitle}>💡 Información</Text>
          <Text style={styles.infoText}>
            • Las notificaciones de tracking te ayudan a monitorear el estado de tu seguimiento GPS{'\n'}
            • Los recordatorios automáticos te ayudan a mantener un registro consistente{'\n'}
            • Puedes cambiar estos ajustes en cualquier momento{'\n'}
            • Algunas notificaciones críticas no se pueden desactivar
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: colors.surface,
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 12,
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 12,
  },
  sectionContent: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  quietHoursText: {
    fontSize: 14,
    color: colors.textSecondary,
    padding: 16,
    textAlign: 'center',
  },
  configureButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: colors.primary + '15',
    margin: 16,
    marginTop: 0,
    borderRadius: 8,
    gap: 8,
  },
  configureButtonText: {
    color: colors.primary,
    fontWeight: '600',
  },
  actionsSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  infoSection: {
    backgroundColor: colors.info + '10',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.info,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.info,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});

export default NotificationSettingsScreen;