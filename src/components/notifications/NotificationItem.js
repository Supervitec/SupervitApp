import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { colors } from '../../styles/colors';

const NotificationItem = ({ notification, onPress, onMarkAsRead }) => {
  const getNotificationIcon = () => {
    const { data } = notification;
    
    switch (data?.type) {
      case 'tracking':
        return {
          name: 'navigate',
          color: colors.primary
        };
      case 'admin':
        return {
          name: 'shield-checkmark',
          color: colors.warning
        };
      case 'system':
        return {
          name: 'settings',
          color: colors.info
        };
      case 'reminder':
        return {
          name: 'alarm',
          color: colors.secondary
        };
      default:
        return {
          name: 'notifications',
          color: colors.textSecondary
        };
    }
  };

  const getPriorityIndicator = () => {
    const { data } = notification;
    
    if (data?.priority === 'high') {
      return (
        <View style={styles.priorityDot}>
          <View style={[styles.priorityIndicator, { backgroundColor: colors.error }]} />
        </View>
      );
    }
    
    return null;
  };

  const icon = getNotificationIcon();
  const isRead = notification.read;

  return (
    <TouchableOpacity
      style={[
        styles.container,
        !isRead && styles.unreadContainer
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        {/* Icono y prioridad */}
        <View style={styles.iconContainer}>
          <View style={[
            styles.iconWrapper,
            { backgroundColor: icon.color + '15' }
          ]}>
            <Ionicons 
              name={icon.name} 
              size={20} 
              color={icon.color} 
            />
          </View>
          {getPriorityIndicator()}
        </View>

        {/* Contenido principal */}
        <View style={styles.textContent}>
          <Text style={[
            styles.title,
            !isRead && styles.unreadTitle
          ]} numberOfLines={1}>
            {notification.title}
          </Text>
          
          <Text style={styles.body} numberOfLines={2}>
            {notification.body}
          </Text>
          
          <Text style={styles.timestamp}>
            {format(new Date(notification.timestamp), 'HH:mm', { locale: es })}
          </Text>
        </View>

        {/* Indicador de no leído */}
        {!isRead && (
          <View style={styles.unreadIndicator}>
            <View style={styles.unreadDot} />
          </View>
        )}
      </View>

      {/* Acciones */}
      {!isRead && (
        <TouchableOpacity
          style={styles.markReadButton}
          onPress={(e) => {
            e.stopPropagation();
            onMarkAsRead();
          }}
        >
          <Ionicons name="checkmark" size={16} color={colors.success} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    marginBottom: 8,
    borderRadius: 10,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  unreadContainer: {
    backgroundColor: colors.primary + '05',
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
  },
  iconContainer: {
    position: 'relative',
    marginRight: 12,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priorityDot: {
    position: 'absolute',
    top: -2,
    right: -2,
  },
  priorityIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  textContent: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  unreadTitle: {
    fontWeight: 'bold',
  },
  body: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 6,
  },
  timestamp: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  unreadIndicator: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 4,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  markReadButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.success + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default NotificationItem;