import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NotificationBadge from '../notifications/NotificationBadge';

const TabBarIcon = ({ name, color, size, showBadge = false }) => {
  return (
    <View>
      <Ionicons name={name} size={size} color={color} />
      {showBadge && <NotificationBadge />}
    </View>
  );
};

export default TabBarIcon;