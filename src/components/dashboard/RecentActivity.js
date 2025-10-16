// src/components/dashboard/RecentActivity.js

import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { colors } from '../../styles/colors';

const RecentActivity = ({ activities }) => {
  const renderItem = ({ item }) => (
    <View style={styles.itemContainer}>
      <Ionicons name="people" size={24} color={colors.primary} style={styles.icon} />
      <View style={styles.textContainer}>
        <Text style={styles.userName}>{item.userName || 'Usuario desconocido'}</Text>
        <Text style={styles.description}>{item.description}</Text>
        <Text style={styles.timestamp}>
          {formatDistanceToNow(new Date(item.timestamp), { locale: es, addSuffix: true })}
        </Text>
      </View>
    </View>
  );

  if (!activities || activities.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No hay actividad reciente</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Actividad Reciente</Text>
      <FlatList
        data={activities}
        keyExtractor={item => item.id.toString()}
        renderItem={renderItem}
        scrollEnabled={false}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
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
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 12,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  icon: {
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  userName: {
    fontWeight: '600',
    fontSize: 14,
    color: colors.primary,
  },
  description: {
    fontSize: 13,
    color: colors.textSecondary,
    marginVertical: 4,
  },
  timestamp: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
});

export default RecentActivity;
