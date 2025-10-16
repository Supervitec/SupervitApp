import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

// Pantallas del admin
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import UsersManagementScreen from '../screens/admin/UsersManagementScreen';
import ReportsScreen from '../screens/admin/ReportsScreen';
import AdminProfileScreen from '../screens/admin/AdminProfileScreen';
import UserDetailsScreen from '../screens/admin/UserDetailsScreen';
import MovementDetailsScreen from '../screens/admin/MovementDetailsScreen';
import ExportScreen from '../screens/admin/ExportScreen';

import { colors } from '../styles/colors';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Stack Navigator para Users (incluye detalles)
const UsersStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerStyle: { backgroundColor: colors.primary },
      headerTintColor: colors.surface,
      headerTitleStyle: { fontWeight: 'bold' },
    }}
  >
    <Stack.Screen 
      name="UsersList" 
      component={UsersManagementScreen}
      options={{ title: 'Gestión de Usuarios' }}
    />
    <Stack.Screen 
      name="UserDetails" 
      component={UserDetailsScreen}
      options={{ title: 'Detalles de Usuario' }}
    />
    <Stack.Screen 
      name="MovementDetails" 
      component={MovementDetailsScreen}
      options={{ title: 'Detalles de Movimiento' }}
    />
  </Stack.Navigator>
);

// Stack Navigator para Reports
const ReportsStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerStyle: { backgroundColor: colors.primary },
      headerTintColor: colors.surface,
      headerTitleStyle: { fontWeight: 'bold' },
    }}
  >
    <Stack.Screen 
      name="ReportsList" 
      component={ReportsScreen}
      options={{ title: 'Reportes y Estadísticas' }}
    />
    <Stack.Screen 
      name="Export" 
      component={ExportScreen}
      options={{ title: 'Exportar Datos' }}
    />
  </Stack.Navigator>
);

const AdminNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          switch (route.name) {
            case 'AdminDashboard':
              iconName = focused ? 'speedometer' : 'speedometer-outline';
              break;
            case 'Users':
              iconName = focused ? 'people' : 'people-outline';
              break;
            case 'Reports':
              iconName = focused ? 'analytics' : 'analytics-outline';
              break;
            case 'AdminProfile':
              iconName = focused ? 'settings' : 'settings-outline';
              break;
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="AdminDashboard" 
        component={AdminDashboardScreen}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen 
        name="Users" 
        component={UsersStack}
        options={{ tabBarLabel: 'Usuarios' }}
      />
      <Tab.Screen 
        name="Reports" 
        component={ReportsStack}
        options={{ tabBarLabel: 'Reportes' }}
      />
      <Tab.Screen 
        name="AdminProfile" 
        component={AdminProfileScreen}
        options={{ tabBarLabel: 'Config' }}
      />
    </Tab.Navigator>
  );
};

export default AdminNavigator;
