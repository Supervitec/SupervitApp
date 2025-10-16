import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';

import DateRangePicker from '../../components/admin/DateRangePicker';
import ReportCard from '../../components/admin/ReportCard';
import { adminService } from '../../services/adminService';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { StyleSheet } from 'react-native';

const ReportsScreen = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd')
  });
  const [reportData, setReportData] = useState({
    totalMovements: 0,
    totalDistance: 0,
    totalUsers: 0,
    activeUsers: 0,
    byRegion: {},
    byRole: {},
    byTransport: {}
  });

  const loadReportData = async () => {
    try {
      setLoading(true);
      console.log('📊 Cargando reportes:', dateRange);
      
      const data = await adminService.getMovementsByDateRange(
        dateRange.startDate, 
        dateRange.endDate
      );
      
      console.log('✅ Datos recibidos:', data);
      
      const processedData = processReportData(data);
      setReportData(processedData);

      console.log('✅ Reportes procesados:', processedData);

    } catch (error) {
      console.error('❌ Error cargando reportes:', error);
      Alert.alert('Error', 'No se pudieron cargar los reportes');
      
      // Resetear datos en caso de error
      setReportData({
        totalMovements: 0,
        totalDistance: 0,
        totalUsers: 0,
        activeUsers: 0,
        byRegion: {},
        byRole: {},
        byTransport: {}
      });
    } finally {
      setLoading(false);
    }
  };

  // ✅ FUNCIÓN CORREGIDA - Valida formatos de respuesta
  const processReportData = (data) => {
    // ✅ Validar que movements sea un array
    const movements = Array.isArray(data)
      ? data
      : (data?.movements && Array.isArray(data.movements)
        ? data.movements
        : (data?.data && Array.isArray(data.data)
          ? data.data
          : []));

    console.log('🔍 Procesando movimientos:', movements.length);

    // Inicializar acumuladores
    const byRegion = {};
    const byRole = {};
    const byTransport = {};
    const users = new Set();
    let totalDistance = 0;

    // Procesar cada movimiento
    movements.forEach(movement => {
      // Acumular por región
      const region = movement.region || movement.user_id?.region || 'Sin región';
      if (!byRegion[region]) {
        byRegion[region] = { count: 0, distance: 0 };
      }
      byRegion[region].count++;
      byRegion[region].distance += movement.distancia_recorrida || 0;

      // Acumular distancia total
      totalDistance += movement.distancia_recorrida || 0;

      // Agregar usuario único
      if (movement.user_id) {
        const userId = movement.user_id._id || movement.user_id;
        users.add(userId);
        
        // Acumular por rol
        const role = movement.user_id.rol || 'Sin rol';
        if (!byRole[role]) byRole[role] = 0;
        byRole[role]++;

        // Acumular por transporte
        const transport = movement.user_id.transporte || 'Sin transporte';
        if (!byTransport[transport]) byTransport[transport] = 0;
        byTransport[transport]++;
      }
    });

    return {
      totalMovements: movements.length,
      totalDistance: totalDistance,
      totalUsers: users.size,
      activeUsers: users.size, // Usuarios que tuvieron actividad
      byRegion,
      byRole,
      byTransport
    };
  };

  useEffect(() => {
    loadReportData();
  }, [dateRange]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReportData();
    setRefreshing(false);
  };

  const quickDateRanges = [
    {
      label: 'Últimos 7 días',
      startDate: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
      endDate: format(new Date(), 'yyyy-MM-dd')
    },
    {
      label: 'Últimos 30 días',
      startDate: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
      endDate: format(new Date(), 'yyyy-MM-dd')
    },
    {
      label: 'Este mes',
      startDate: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
      endDate: format(endOfMonth(new Date()), 'yyyy-MM-dd')
    }
  ];

  return (
    <View style={globalStyles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
          />
        }
        style={styles.scrollView}
      >
        {/* Selector de fechas */}
        <View style={styles.dateSection}>
          <Text style={styles.sectionTitle}>Período de análisis</Text>
          
          <View style={styles.quickDatesContainer}>
            {quickDateRanges.map((range, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.quickDateButton,
                  dateRange.startDate === range.startDate && styles.quickDateButtonActive
                ]}
                onPress={() => setDateRange(range)}
              >
                <Text style={[
                  styles.quickDateText,
                  dateRange.startDate === range.startDate && styles.quickDateTextActive
                ]}>
                  {range.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.customDateContainer}>
            <Text style={styles.dateRangeText}>
              {format(new Date(dateRange.startDate), 'dd MMM', { locale: es })} - {' '}
              {format(new Date(dateRange.endDate), 'dd MMM yyyy', { locale: es })}
            </Text>
            <TouchableOpacity style={styles.customDateButton}>
              <Ionicons name="calendar" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Estadísticas principales */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Resumen General</Text>
          
          <View style={styles.statsGrid}>
            <ReportCard
              title="Total Movimientos"
              value={reportData.totalMovements.toString()}
              icon="trending-up"
              color={colors.primary}
              loading={loading}
            />
            <ReportCard
              title="Distancia Total"
              value={`${reportData.totalDistance.toFixed(1)} km`}
              icon="speedometer"
              color={colors.success}
              loading={loading}
            />
            <ReportCard
              title="Usuarios Activos"
              value={`${reportData.activeUsers}/${reportData.totalUsers}`}
              icon="people"
              color={colors.info}
              loading={loading}
            />
            <ReportCard
              title="Promedio/Usuario"
              value={reportData.totalUsers > 0 ? 
                (reportData.totalMovements / reportData.totalUsers).toFixed(1) : '0'}
              icon="analytics"
              color={colors.secondary}
              loading={loading}
            />
          </View>
        </View>

        {/* Por región */}
        <View style={styles.breakdownSection}>
          <Text style={styles.sectionTitle}>Por Región</Text>
          {Object.keys(reportData.byRegion).length > 0 ? (
            Object.entries(reportData.byRegion).map(([region, data]) => (
              <View key={region} style={styles.breakdownItem}>
                <Text style={styles.breakdownLabel}>{region}</Text>
                <View style={styles.breakdownValues}>
                  <Text style={styles.breakdownCount}>{data.count} mov.</Text>
                  <Text style={styles.breakdownDistance}>{data.distance.toFixed(1)} km</Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {loading ? 'Cargando...' : 'No hay datos para este período'}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    padding: 16,
  },
  dateSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 12,
  },
  quickDatesContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  quickDateButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.surface,
    borderRadius: 8,
    alignItems: 'center',
  },
  quickDateButtonActive: {
    backgroundColor: colors.primary,
  },
  quickDateText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  quickDateTextActive: {
    color: colors.surface,
    fontWeight: 'bold',
  },
  customDateContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.surface,
    borderRadius: 8,
  },
  dateRangeText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
  },
  customDateButton: {
    padding: 4,
  },
  statsSection: {
    marginBottom: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  breakdownSection: {
    marginBottom: 24,
  },
  breakdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 8,
    marginBottom: 8,
  },
  breakdownLabel: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '500',
  },
  breakdownValues: {
    alignItems: 'flex-end',
  },
  breakdownCount: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: 'bold',
  },
  breakdownDistance: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 8,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 20,
  },
  exportButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ReportsScreen;
