// ✅ src/navigation/MainNavigator.js - VERSIÓN CON HISTORIAL FUNCIONAL
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

// ✅ IMPORTAR PANTALLAS REALES
import DashboardScreen from '../screens/main/DashboardScreen';
import TrackingScreen from '../screens/main/TrackingScreen';
import ProfileScreen from '../screens/user/ProfileScreen';
import HistoryScreen from '../screens/user/HistoryScreen'; // ✅ NUEVO: Pantalla de historial funcional

import { colors } from '../styles/colors';

const Tab = createBottomTabNavigator();

const MainNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          switch (route.name) {
            case 'Dashboard':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'Tracking':
              iconName = focused ? 'navigate' : 'navigate-outline';
              break;
            case 'History':
              iconName = focused ? 'time' : 'time-outline';
              break;
            case 'Profile':
              iconName = focused ? 'person' : 'person-outline';
              break;
            default:
              iconName = 'circle';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        headerStyle: {
          backgroundColor: colors.primary,
          elevation: 4,
          shadowOpacity: 0.3,
        },
        headerTintColor: colors.surface,
        headerTitleStyle: {
          fontWeight: 'bold',
          fontSize: 18,
        },
        headerTitleAlign: 'center',
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DashboardScreen}
        options={{ 
          title: 'Inicio',
          headerShown: false,
          tabBarLabel: 'Inicio'
        }}
      />
      <Tab.Screen 
        name="Tracking" 
        component={TrackingScreen}
        options={{ 
          title: 'GPS Tracking',
          tabBarLabel: 'Tracking',
          headerStyle: {
            backgroundColor: colors.success,
          }
        }}
      />
      <Tab.Screen 
        name="History" 
        component={HistoryScreen} // ✅ CAMBIADO: Ahora usa pantalla funcional
        options={{ 
          title: 'Historial de Recorridos',
          tabBarLabel: 'Historial'
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ 
          title: 'Mi Perfil',
          tabBarLabel: 'Perfil',
          headerShown: false,
        }}
      />
    </Tab.Navigator>
  );
};

export default MainNavigator;
