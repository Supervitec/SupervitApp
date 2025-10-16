import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

import { useNotifications } from '../../hooks/useNotifications';
import NotificationItem from './NotificationItem';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { StyleSheet } from 'react-native';

const NotificationCenter = ({ navigation }) => {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    refreshNotifications,
    clearError
  } = useNotifications();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshNotifications();
    setRefreshing(false);
  };

  const handleNotificationPress = async (notification) => {
    // Marcar como leída
    if (!notification.read) {
      await markAsRead(notification.id);
    }

    // Manejar navegación según tipo
    handleNotificationNavigation(notification);
  };

  const handleNotificationNavigation = (notification) => {
    const { data } = notification;
    
    switch (data?.type) {
      case 'tracking':
        navigation.navigate('Tracking');
        break;
      case 'admin':
        if (data.action === 'user_action') {
          navigation.navigate('AdminDashboard');
        }
        break;
      case 'system':
        Alert.alert('Notificación del Sistema', notification.body);
        break;
      default:
        console.log('Tipo de notificación no manejado:', data?.type);
    }
  };

  const handleMarkAllAsRead = () => {
    if (unreadCount > 0) {
      Alert.alert(
        'Marcar como leídas',
        `¿Marcar todas las ${unreadCount} notificaciones como leídas?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Marcar todas', onPress: markAllAsRead }
        ]
      );
    }
  };

  const getNotificationsByDate = () => {
    const grouped = {};
    
    notifications.forEach(notification => {
      const date = format(new Date(notification.timestamp), 'yyyy-MM-dd');
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(notification);
    });

    return Object.entries(grouped)
      .sort(([a], [b]) => new Date(b) - new Date(a))
      .map(([date, items]) => ({
        date,
        dateLabel: format(new Date(date), 'dd MMMM yyyy', { locale: es }),
        notifications: items
      }));
  };

  const renderDateSection = ({ item: section }) => (
    <View style={styles.dateSection}>
      <Text style={styles.dateLabel}>{section.dateLabel}</Text>
      {section.notifications.map(notification => (
        <NotificationItem
          key={notification.id}
          notification={notification}
          onPress={() => handleNotificationPress(notification)}
          onMarkAsRead={() => markAsRead(notification.id)}
        />
      ))}
    </View>
  );

  const groupedNotifications = getNotificationsByDate();

  return (
    <View style={globalStyles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Notificaciones</Text>
        {unreadCount > 0 && (
          <TouchableOpacity
            style={styles.markAllButton}
            onPress={handleMarkAllAsRead}
          >
            <Text style={styles.markAllText}>
              Marcar todas ({unreadCount})
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Lista de notificaciones */}
      <FlatList
        data={groupedNotifications}
        keyExtractor={(item) => item.date}
        renderItem={renderDateSection}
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
            <Ionicons name="notifications-off" size={64} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>No hay notificaciones</Text>
            <Text style={styles.emptySubtitle}>
              Cuando recibas notificaciones aparecerán aquí
            </Text>
          </View>
        }
      />

      {/* Error message */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={clearError}>
            <Text style={styles.dismissText}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  markAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.primary + '15',
    borderRadius: 6,
  },
  markAllText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  listContainer: {
    flexGrow: 1,
  },
  dateSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.textSecondary,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  errorContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.error + '15',
    paddingHorizontal: 16,
    paddingVertical: 12,
    margin: 16,
    borderRadius: 8,
  },
  errorText: {
    color: colors.error,
    fontSize: 14,
    flex: 1,
  },
  dismissText: {
    color: colors.error,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default NotificationCenter;