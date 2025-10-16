import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  SafeAreaView,
  Alert,
  Dimensions,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { format, startOfMonth, endOfMonth, subDays } from 'date-fns';
import { es } from 'date-fns/locale';

import { useBackgroundTracking } from '../../hooks/useBackgroundTracking';
import {movementService} from '../../services/movementService'; 
import UserInfoCard from '../../components/dashboard/UserInfoCard';
import TrackingQuickActions from '../../components/dashboard/TrackingQuickActions';
import StatsOverview from '../../components/dashboard/StatsOverview';
import RecentActivity from '../../components/dashboard/RecentActivity';
import WeeklySummary from '../../components/dashboard/WeeklySummary';
import BackgroundStatus from '../../components/tracking/BackgroundStatus';

import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { StyleSheet } from 'react-native';

const { width } = Dimensions.get('window');

const DashboardScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const user = useSelector(state => state.auth.user);
  
  const {
    isActive: isTrackingActive,
    isPaused,
    distance: currentDistance,
    elapsedTime,
    startTracking,
    finishTracking,
    pauseTracking,
    resumeTracking
  } = useBackgroundTracking();

  // Estado local del dashboard
  const [refreshing, setRefreshing] = useState(false);
  const [todayStats, setTodayStats] = useState({
    movements: 0,
    totalDistance: 0,
    totalTime: 0,
    avgSpeed: 0
  });
  const [weeklyStats, setWeeklyStats] = useState({
    movements: [],
    totalDistance: 0,
    totalMovements: 0,
    avgDistance: 0
  });
  const [recentMovements, setRecentMovements] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = async () => {
  try {
    setLoading(true);
    console.log('📊 Cargando datos del dashboard...');

    // Fechas necesarias
    const today = format(new Date(), 'yyyy-MM-dd');
    const currentMonth = new Date();

    // ✅ Cargar datos con manejo de errores individual
    const [todayResponse, allResponse] = await Promise.all([
      movementService.getDailyMovements(today).catch(err => {
        console.warn('⚠️ Error cargando movimientos de hoy:', err.message);
        return null;
      }),
      movementService.getMovements().catch(err => {
        console.warn('⚠️ Error cargando todos los movimientos:', err.message);
        return null;
      })
    ]);

    // ✅ Validar y extraer arrays de la respuesta
    const todayMovements = Array.isArray(todayResponse) 
      ? todayResponse 
      : (todayResponse?.data && Array.isArray(todayResponse.data) 
        ? todayResponse.data 
        : []);

    const allMovements = Array.isArray(allResponse) 
      ? allResponse 
      : (allResponse?.data && Array.isArray(allResponse.data) 
        ? allResponse.data 
        : []);

    console.log('✅ Datos cargados:', {
      hoy: todayMovements.length,
      total: allMovements.length
    });

    // ✅ Filtrar movimientos del mes actual
    const currentMonthNumber = currentMonth.getMonth();
    const currentYear = currentMonth.getFullYear();
    
    const monthlyMovements = allMovements.filter(mov => {
      const movDate = new Date(mov.fecha || mov.created_at);
      return movDate.getMonth() === currentMonthNumber && 
             movDate.getFullYear() === currentYear;
    });

    console.log('📅 Movimientos del mes:', monthlyMovements.length);

    // Procesar estadísticas del día
    const todayTotalDistance = todayMovements.reduce((sum, mov) => 
      sum + (mov.distancia_recorrida || 0), 0
    );
    const todayTotalTime = todayMovements.reduce((sum, mov) => 
      sum + (mov.tiempo_total || 0), 0
    );
    const todayAvgSpeed = todayMovements.length > 0 
      ? todayMovements.reduce((sum, mov) => sum + (mov.velocidad_promedio || 0), 0) / todayMovements.length 
      : 0;

    setTodayStats({
      movements: todayMovements.length,
      totalDistance: todayTotalDistance,
      totalTime: todayTotalTime,
      avgSpeed: todayAvgSpeed
    });

    // ✅ Procesar estadísticas semanales (últimos 7 días)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = subDays(new Date(), i);
      const dateStr = format(date, 'yyyy-MM-dd');
      
      const dayMovements = monthlyMovements.filter(mov => {
        const movDate = mov.fecha ? mov.fecha.split('T')[0] : mov.created_at?.split('T')[0];
        return movDate === dateStr;
      });

      return {
        date: dateStr,
        day: format(date, 'EEE', { locale: es }),
        movements: dayMovements.length,
        distance: dayMovements.reduce((sum, mov) => sum + (mov.distancia_recorrida || 0), 0)
      };
    }).reverse();

    setWeeklyStats({
      movements: last7Days,
      totalDistance: monthlyMovements.reduce((sum, mov) => sum + (mov.distancia_recorrida || 0), 0),
      totalMovements: monthlyMovements.length,
      avgDistance: monthlyMovements.length > 0 
        ? monthlyMovements.reduce((sum, mov) => sum + (mov.distancia_recorrida || 0), 0) / monthlyMovements.length 
        : 0
    });

    // Movimientos recientes (últimos 5)
    const sortedMovements = monthlyMovements
      .sort((a, b) => new Date(b.created_at || b.fecha) - new Date(a.created_at || a.fecha))
      .slice(0, 5);

    setRecentMovements(sortedMovements);

    console.log('✅ Dashboard actualizado exitosamente');

  } catch (error) {
    console.error('❌ Error cargando datos del dashboard:', error);
    
    // Usar datos por defecto en caso de error total
    setTodayStats({
      movements: 0,
      totalDistance: 0,
      totalTime: 0,
      avgSpeed: 0
    });
    setWeeklyStats({
      movements: [],
      totalDistance: 0,
      totalMovements: 0,
      avgDistance: 0
    });
    setRecentMovements([]);
    
    Alert.alert(
      'Error', 
      'No se pudieron cargar las estadísticas. Por favor, intenta de nuevo.',
      [{ text: 'OK' }]
    );
  } finally {
    setLoading(false);
  }
};


  // Cargar datos al montar el componente
  useEffect(() => {
    loadDashboardData();
  }, []);

  // Función de refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  // Obtener saludo según la hora
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Buenos días';
    if (hour < 18) return 'Buenas tardes';
    return 'Buenas noches';
  };

  // Manejar acciones de tracking
  const handleTrackingAction = (action) => {
    switch (action) {
      case 'start':
        Alert.alert(
          'Iniciar Recorrido',
          '¿Estás listo para comenzar un nuevo recorrido?',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Iniciar', onPress: startTracking }
          ]
        );
        break;
      case 'finish':
        Alert.alert(
          'Finalizar Recorrido',
          '¿Deseas finalizar y guardar este recorrido?',
          [
            { text: 'Continuar', style: 'cancel' },
            { text: 'Finalizar', onPress: async () => {
              await finishTracking();
              loadDashboardData(); // Recargar datos
            }}
          ]
        );
        break;
      case 'pause':
        pauseTracking();
        break;
      case 'resume':
        resumeTracking();
        break;
    }
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header con saludo */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.userName}>{user?.nombre_completo}</Text>
            <Text style={styles.userRole}>
              {user?.rol} • {user?.region} • {user?.transporte}
            </Text>
          </View>
        </View>

        {/* Estado de tracking en background */}
        {isTrackingActive && (
          <BackgroundStatus
            isActive={isTrackingActive}
            isPaused={isPaused}
            distance={currentDistance}
            elapsedTime={elapsedTime}
            onToggleDetails={() => navigation.navigate('Tracking')}
          />
        )}

        {/* Información del usuario */}
        <UserInfoCard 
          user={user}
          todayStats={todayStats}
          onPress={() => navigation.navigate('Profile')}
        />

        {/* Acciones rápidas de tracking */}
        <TrackingQuickActions
          isActive={isTrackingActive}
          isPaused={isPaused}
          onAction={handleTrackingAction}
          onViewTracking={() => navigation.navigate('Tracking')}
        />

        {/* Estadísticas generales */}
        <StatsOverview 
          todayStats={todayStats}
          weeklyStats={weeklyStats}
          loading={loading}
        />

        {/* Resumen semanal */}
        <WeeklySummary 
          weeklyData={weeklyStats.movements}
          loading={loading}
        />

        {/* Actividad reciente */}
        <RecentActivity 
          movements={recentMovements}
          loading={loading}
          onViewAll={() => navigation.navigate('History')}
        />

        {/* Espaciado inferior */}
        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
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
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  userRole: {
    fontSize: 14,
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },
  profileButton: {
    padding: 4,
  },
});

export default DashboardScreen;
