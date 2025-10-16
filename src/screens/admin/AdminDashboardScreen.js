import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  RefreshControl, 
  SafeAreaView, 
  Alert, 
  TouchableOpacity,
  StyleSheet 
} from 'react-native';
import { useSelector } from 'react-redux';
import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { Ionicons } from '@expo/vector-icons';

import AdminStatsOverview from '../../components/admin/AdminStatsOverview';
//import SystemStatus from '../../components/admin/SystemStatus';
import QuickActions from '../../components/admin/QuickActions';
import { getDashboardStats } from '../../services/dashboardService';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';

const safeFormatTime = (dateString) => {
  try {
    if (!dateString) return 'Hora no disponible';
    
    let dateObj;
    if (typeof dateString === 'string') {
      dateObj = dateString.includes('T') ? parseISO(dateString) : new Date(dateString);
    } else {
      dateObj = new Date(dateString);
    }
    
    if (!isValid(dateObj)) return 'Hora inválida';
    return format(dateObj, 'HH:mm', { locale: es });
  } catch (error) {
    return 'Error en hora';
  }
};

const AdminDashboardScreen = ({ navigation }) => {
  const admin = useSelector(state => state.auth.user);
  
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [dashboardStats, setDashboardStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    todayMovements: 0,
    totalMovements: 0,
    avgMovementsPerUser: 0,
    topRegion: '',
    systemHealth: 100
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  const dashboardSections = [
    { id: 'header', type: 'header' },
    { id: 'status', type: 'status' },
    { id: 'stats', type: 'stats' },
    { id: 'actions', type: 'actions' },
    { id: 'activity', type: 'activity' },
  ];

  useEffect(() => {
    loadAdminDashboard();
  }, []);

  const loadAdminDashboard = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getDashboardStats();
      const backendStats = data.data || data;

      setDashboardStats({
        totalUsers: backendStats.totalUsuarios || 0,
        activeUsers: backendStats.usuariosActivos || 0,
        todayMovements: backendStats.movimientosHoy || 0,
        totalMovements: backendStats.totalMovimientos || 0,
        avgMovementsPerUser: Math.round((backendStats.totalMovimientos || 0) / (backendStats.totalUsuarios || 1)),
        topRegion: backendStats.regionPrincipal || 'Sin datos',
        systemHealth: backendStats.cumplimientoSST || 100
      });

      const now = new Date();
      setRecentActivity([]);

    } catch (error) {
      console.error('Error cargando dashboard admin:', error);
      setError(error.message);
      Alert.alert('Error', 'No se pudieron cargar las estadísticas administrativas');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAdminDashboard();
    setRefreshing(false);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Buenos días';
    if (hour < 18) return 'Buenas tardes';
    return 'Buenas noches';
  };

  const handleQuickAction = (action) => {
    switch (action) {
      case 'users':
        navigation.navigate('Users');
        break;
      case 'reports':
        navigation.navigate('Reports');
        break;
      case 'export':
        navigation.navigate('Reports', { screen: 'Export' });
        break;
      case 'settings':
        navigation.navigate('AdminProfile');
        break;
      default:
        Alert.alert('Info', 'Función en desarrollo');
    }
  };

  const renderDashboardSection = ({ item }) => {
    switch (item.type) {
      case 'header':
        return (
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>{getGreeting()}, Admin</Text>
              <Text style={styles.adminName}>{admin?.nombre_completo || 'Administrador'}</Text>
              <Text style={styles.lastUpdate}>
                Última actualización: {format(new Date(), 'HH:mm', { locale: es })}
              </Text>
            </View>
            <View style={styles.adminBadge}>
              <Text style={styles.badgeText}>ADMIN</Text>
            </View>
          </View>
        );
      
      /*case 'status':
        return (
          <SystemStatus 
            health={dashboardStats.systemHealth}
            loading={loading}
          />
        );*/
      
      case 'stats':
        return (
          <AdminStatsOverview 
            stats={dashboardStats}
            loading={loading}
          />
        );
      
      case 'actions':
        return (
          <QuickActions 
            onAction={handleQuickAction}
          />
        );
      
      case 'activity':
        return (
          <RecentUsersActivity 
            activities={recentActivity}
            loading={loading}
            onViewUser={(userId) => navigation.navigate('Users', { 
              screen: 'UserDetails', 
              params: { userId }
            })}
          />
        );
      
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      )}

      <FlatList
        data={dashboardSections}
        renderItem={renderDashboardSection}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
        ListFooterComponent={() => <View style={{ height: 20 }} />}
      />
    </SafeAreaView>
  );
};

const RecentUsersActivity = ({ activities = [], loading, onViewUser }) => {
  const getActivityIcon = (type) => {
    switch (type) {
      case 'movement_completed': return 'checkmark-circle';
      case 'movement_started': return 'play-circle';
      case 'incident_reported': return 'warning';
      case 'login': return 'log-in';
      case 'logout': return 'log-out';
      default: return 'person';
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case 'movement_completed': return colors.success;
      case 'movement_started': return colors.primary;
      case 'incident_reported': return colors.warning;
      case 'login': return colors.success;
      default: return colors.textSecondary;
    }
  };

  const renderActivity = (activity, index) => {
    if (!activity) return null;

    return (
      <TouchableOpacity
        key={activity.id || index}
        style={styles.activityItem}
        onPress={() => onViewUser && onViewUser(activity.userId)}
      >
        <View style={styles.activityIcon}>
          <Ionicons 
            name={getActivityIcon(activity.type)} 
            size={16} 
            color={getActivityColor(activity.type)} 
          />
        </View>
        
        <View style={styles.activityContent}>
          <Text style={styles.activityTitle} numberOfLines={1}>
            {activity.userName || activity.user || 'Usuario desconocido'}
          </Text>
          <Text style={styles.activityDescription} numberOfLines={1}>
            {activity.description || activity.action || 'Sin descripción'}
          </Text>
        </View>
        
        <Text style={styles.activityTime}>
          {activity.time || safeFormatTime(activity.timestamp)}
        </Text>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.activityContainer}>
        <Text style={styles.sectionTitle}>Actividad Reciente</Text>
        <Text style={styles.loadingText}>Cargando actividad...</Text>
      </View>
    );
  }

  return (
    <View style={styles.activityContainer}>
      <View style={styles.activityHeader}>
        <View style={styles.titleRow}>
          <Ionicons name="pulse" size={20} color={colors.primary} />
          <Text style={styles.sectionTitle}>Actividad Reciente</Text>
        </View>
        
        <TouchableOpacity style={styles.viewAllButton}>
          <Text style={styles.viewAllText}>Ver todo</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {activities.length > 0 ? (
        <View>
          {activities.map((activity, index) => renderActivity(activity, index))}
        </View>
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No hay actividad reciente</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    paddingTop: 10,
  },
  greeting: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  adminName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  lastUpdate: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  adminBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  badgeText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: 'bold',
  },
  errorContainer: {
    backgroundColor: colors.errorLight || '#ffebee',
    padding: 12,
    borderRadius: 8,
    margin: 16,
  },
  errorText: {
    color: colors.error || '#c62828',
    fontSize: 14,
    textAlign: 'center',
  },
  activityContainer: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  activityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginLeft: 8,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    color: colors.primary,
    marginRight: 4,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  activityIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  activityDescription: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  activityTime: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  loadingText: {
    color: colors.textSecondary,
    textAlign: 'center',
    padding: 20,
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
  },
});

export default AdminDashboardScreen;
