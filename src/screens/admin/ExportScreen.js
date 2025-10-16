import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { adminService } from '../../services/adminService';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { API_CONFIG } from '../../config/api.config';
import { StyleSheet } from 'react-native';

const ExportScreen = ({ route }) => {
  const { dateRange, reportData } = route.params || {};
  
  const [exporting, setExporting] = useState(false);
  const [exportOptions, setExportOptions] = useState({
    includeUsers: true,
    includeMovements: true,
    includeStats: true,
    format: 'excel', // excel, csv, pdf
    groupByRegion: false,
    groupByUser: true,
    includeCharts: false
  });

  // ✅ FORMATOS CORREGIDOS
  const exportFormats = [
    {
      id: 'excel',
      title: 'Excel (.xlsx)',
      subtitle: 'Archivo de Excel con formato',
      icon: 'document',
      color: colors.success
    },
    {
      id: 'csv',
      title: 'CSV (.csv)',
      subtitle: 'Formato simple para análisis',
      icon: 'list',
      color: colors.info
    },
    {
      id: 'pdf',
      title: 'PDF (.pdf)',
      subtitle: 'Reporte imprimible',
      icon: 'document-text',
      color: colors.error
    }
  ];

  // ✅ FUNCIÓN PRINCIPAL DE EXPORTACIÓN
  const handleExport = async () => {
    setExporting(true);
    try {
      // Si es Excel, descargar del backend
      if (exportOptions.format === 'excel') {
        await exportFromBackend('xlsx');
        return;
      }

      // Para CSV y PDF, generar en el frontend
      let exportData;
      let fileExtension;
      let encoding;

      const movements = await adminService.getMovementsByDateRange(
        dateRange?.startDate, 
        dateRange?.endDate
      );

      const movementsArray = Array.isArray(movements)
        ? movements
        : (movements?.movements && Array.isArray(movements.movements)
          ? movements.movements
          : (movements?.data && Array.isArray(movements.data)
            ? movements.data
            : []));

      if (movementsArray.length === 0) {
        Alert.alert('Sin datos', 'No hay movimientos para exportar en este período');
        setExporting(false);
        return;
      }

      console.log('📤 Exportando', movementsArray.length, 'movimientos');

      switch (exportOptions.format) {
        case 'csv':
          exportData = generateCSV(movementsArray);
          fileExtension = 'csv';
          encoding = FileSystem.EncodingType.UTF8;
          break;
        
        case 'pdf':
          exportData = await generatePDF(movementsArray);
          fileExtension = 'pdf';
          encoding = FileSystem.EncodingType.Base64;
          break;
        
        default:
          exportData = generateCSV(movementsArray);
          fileExtension = 'csv';
          encoding = FileSystem.EncodingType.UTF8;
      }

      if (typeof exportData !== 'string') {
        throw new Error('Los datos exportados deben ser un string');
      }

      const fileName = `supervitec_export_${format(new Date(), 'yyyy_MM_dd_HH_mm')}.${fileExtension}`;
      const fileUri = FileSystem.documentDirectory + fileName;

      console.log('💾 Guardando archivo:', fileUri);

      await FileSystem.writeAsStringAsync(fileUri, exportData, { encoding });

      console.log('✅ Archivo guardado exitosamente');

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: fileExtension === 'csv' ? 'text/csv' : 'application/pdf',
          dialogTitle: 'Exportar Reporte Supervitec'
        });
      } else {
        Alert.alert(
          'Exportación Completa', 
          `Archivo guardado en: ${fileUri}`
        );
      }

    } catch (error) {
      console.error('❌ Error en exportación:', error);
      Alert.alert(
        'Error', 
        'No se pudo completar la exportación: ' + (error.message || 'Error desconocido')
      );
    } finally {
      setExporting(false);
    }
  };

  // ✅ EXPORTAR DESDE BACKEND (EXCEL)
  const exportFromBackend = async (format) => {
    try {
      const token = await AsyncStorage.getItem('@auth_token');
      
      if (!token) {
        Alert.alert('Error', 'No se encontró token de autenticación');
        return;
      }

      const startDate = dateRange?.startDate || new Date(new Date().setMonth(new Date().getMonth() - 1));
      const endDate = dateRange?.endDate || new Date();
      
      const startMonth = new Date(startDate).getMonth() + 1;
      const startYear = new Date(startDate).getFullYear();

      const exportUrl = `${API_CONFIG.apiUrl}/admin/export/${startMonth}/${startYear}`;
      
      console.log('📥 Descargando desde:', exportUrl);

      const fileName = `supervitec_export_${format(new Date(), 'yyyy_MM_dd_HH_mm')}.xlsx`;
      const fileUri = FileSystem.documentDirectory + fileName;

      const downloadResult = await FileSystem.downloadAsync(
        exportUrl,
        fileUri,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (downloadResult.status === 200) {
        console.log('✅ Archivo Excel descargado:', fileUri);

        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(downloadResult.uri, {
            mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            dialogTitle: 'Exportar Reporte Excel'
          });
        }

        Alert.alert('✅ Éxito', 'Archivo Excel generado correctamente');
      } else {
        throw new Error(`Error en la descarga: ${downloadResult.status}`);
      }

    } catch (error) {
      console.error('❌ Error descargando Excel:', error);
      Alert.alert('Error', 'No se pudo descargar el archivo Excel');
    } finally {
      setExporting(false);
    }
  };

  // ✅ GENERAR CSV
  const generateCSV = (data) => {
    const movements = Array.isArray(data) ? data : [];
    
    if (movements.length === 0) {
      return 'No hay datos para exportar';
    }

    let csv = 'Fecha,Usuario,Región,Transporte,Distancia (km),Velocidad Promedio (km/h),Velocidad Máxima (km/h),Tiempo (min),Lugar Inicio,Lugar Fin\n';
    
    movements.forEach(mov => {
      const fecha = mov.fecha || mov.created_at || 'N/A';
      const usuario = mov.user_id?.nombre_completo || 'N/A';
      const region = mov.region || mov.user_id?.region || 'N/A';
      const transporte = mov.user_id?.transporte || 'N/A';
      const distancia = (mov.distancia_recorrida / 1000 || 0).toFixed(2);
      const velProm = (mov.velocidad_promedio || 0).toFixed(1);
      const velMax = (mov.velocidad_maxima || 0).toFixed(1);
      const tiempo = mov.tiempo_total || 0; // ✅ Ya está en minutos

      const lugarInicio = mov.start_location?.direccion || mov.lugar_start || 'N/A';
      const lugarFin = mov.end_location?.direccion || mov.lugar_end || 'N/A';

      csv += `"${fecha}","${usuario}","${region}","${transporte}",${distancia},${velProm},${velMax},${tiempo},"${lugarInicio}","${lugarFin}"\n`;
    });

    return csv;
  };

  // ✅ GENERAR PDF
  const generatePDF = async (data) => {
    const movements = Array.isArray(data) ? data : [];
    
    if (movements.length === 0) {
      return '';
    }

    const rows = movements.map(mov => `
      <tr>
        <td>${format(new Date(mov.fecha || mov.created_at), 'dd/MM/yyyy')}</td>
        <td>${mov.user_id?.nombre_completo || 'N/A'}</td>
        <td>${(mov.distancia_recorrida / 1000 || 0).toFixed(2)}</td>
        <td>${(mov.velocidad_promedio || 0).toFixed(1)}</td>
        <td>${(mov.velocidad_maxima || 0).toFixed(1)}</td>
        <td>${mov.tiempo_total || 0}</td>
      </tr>
    `).join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          h1 { color: #2E7D32; text-align: center; }
          .info { text-align: center; margin: 20px 0; color: #666; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 12px; }
          th { background-color: #2E7D32; color: white; font-weight: bold; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          tr:hover { background-color: #f0f0f0; }
        </style>
      </head>
      <body>
        <h1>📊 Reporte de Movimientos - Supervitec</h1>
        <div class="info">
          <p><strong>Período:</strong> ${dateRange?.startDate ? format(new Date(dateRange.startDate), 'dd/MM/yyyy') : 'N/A'} - ${dateRange?.endDate ? format(new Date(dateRange.endDate), 'dd/MM/yyyy') : 'N/A'}</p>
          <p><strong>Total de movimientos:</strong> ${movements.length}</p>
          <p><strong>Fecha de generación:</strong> ${format(new Date(), 'dd/MM/yyyy HH:mm')}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Usuario</th>
              <th>Distancia (km)</th>
              <th>Vel. Prom (km/h)</th>
              <th>Vel. Max (km/h)</th>
              <th>Tiempo (min)</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html });
      const pdfData = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64
      });
      return pdfData;
    } catch (error) {
      console.error('Error generando PDF:', error);
      throw error;
    }
  };

  const getEstimatedSize = () => {
    const baseSize = reportData?.totalMovements || 0;
    let size = baseSize * 0.1;
    
    if (exportOptions.includeCharts) size *= 1.5;
    if (exportOptions.format === 'excel') size *= 2;
    if (exportOptions.format === 'pdf') size *= 3;
    
    return size > 1024 ? `${(size/1024).toFixed(1)} MB` : `${Math.round(size)} KB`;
  };

  return (
    <View style={globalStyles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Resumen de datos */}
        <View style={styles.summarySection}>
          <Text style={styles.sectionTitle}>Resumen de Exportación</Text>
          
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Período:</Text>
              <Text style={styles.summaryValue}>
                {dateRange ? 
                  `${format(new Date(dateRange.startDate), 'dd/MM/yyyy')} - ${format(new Date(dateRange.endDate), 'dd/MM/yyyy')}` :
                  'Todos los datos'
                }
              </Text>
            </View>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total Movimientos:</Text>
              <Text style={styles.summaryValue}>{reportData?.totalMovements || 'N/A'}</Text>
            </View>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Tamaño estimado:</Text>
              <Text style={styles.summaryValue}>{getEstimatedSize()}</Text>
            </View>
          </View>
        </View>

        {/* Formato de exportación */}
        <View style={styles.formatSection}>
          <Text style={styles.sectionTitle}>Formato de Archivo</Text>
          
          <View style={styles.formatGrid}>
            {exportFormats.map((format) => (
              <TouchableOpacity
                key={format.id}
                style={[
                  styles.formatCard,
                  exportOptions.format === format.id && styles.formatCardSelected,
                  { borderColor: exportOptions.format === format.id ? format.color : colors.border }
                ]}
                onPress={() => setExportOptions({...exportOptions, format: format.id})}
              >
                <Ionicons 
                  name={format.icon} 
                  size={32} 
                  color={exportOptions.format === format.id ? format.color : colors.textSecondary} 
                />
                <Text style={[
                  styles.formatTitle,
                  { color: exportOptions.format === format.id ? format.color : colors.text }
                ]}>
                  {format.title}
                </Text>
                <Text style={styles.formatSubtitle}>{format.subtitle}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Opciones de contenido */}
        <View style={styles.optionsSection}>
          <Text style={styles.sectionTitle}>Opciones de Contenido</Text>
          
          <View style={styles.optionsCard}>
            <View style={styles.optionRow}>
              <View style={styles.optionInfo}>
                <Text style={styles.optionTitle}>Incluir Usuarios</Text>
                <Text style={styles.optionSubtitle}>Datos de usuarios registrados</Text>
              </View>
              <Switch
                value={exportOptions.includeUsers}
                onValueChange={(value) => setExportOptions({...exportOptions, includeUsers: value})}
                trackColor={{ false: colors.disabled, true: colors.primary + '50' }}
                thumbColor={exportOptions.includeUsers ? colors.primary : colors.surface}
              />
            </View>

            <View style={styles.optionRow}>
              <View style={styles.optionInfo}>
                <Text style={styles.optionTitle}>Incluir Movimientos</Text>
                <Text style={styles.optionSubtitle}>Registros de recorridos</Text>
              </View>
              <Switch
                value={exportOptions.includeMovements}
                onValueChange={(value) => setExportOptions({...exportOptions, includeMovements: value})}
                trackColor={{ false: colors.disabled, true: colors.primary + '50' }}
                thumbColor={exportOptions.includeMovements ? colors.primary : colors.surface}
              />
            </View>

            <View style={styles.optionRow}>
              <View style={styles.optionInfo}>
                <Text style={styles.optionTitle}>Incluir Estadísticas</Text>
                <Text style={styles.optionSubtitle}>Resúmenes y métricas</Text>
              </View>
              <Switch
                value={exportOptions.includeStats}
                onValueChange={(value) => setExportOptions({...exportOptions, includeStats: value})}
                trackColor={{ false: colors.disabled, true: colors.primary + '50' }}
                thumbColor={exportOptions.includeStats ? colors.primary : colors.surface}
              />
            </View>

            <View style={styles.optionRow}>
              <View style={styles.optionInfo}>
                <Text style={styles.optionTitle}>Agrupar por Región</Text>
                <Text style={styles.optionSubtitle}>Organizar datos por región</Text>
              </View>
              <Switch
                value={exportOptions.groupByRegion}
                onValueChange={(value) => setExportOptions({...exportOptions, groupByRegion: value})}
                trackColor={{ false: colors.disabled, true: colors.primary + '50' }}
                thumbColor={exportOptions.groupByRegion ? colors.primary : colors.surface}
              />
            </View>

            <View style={styles.optionRow}>
              <View style={styles.optionInfo}>
                <Text style={styles.optionTitle}>Agrupar por Usuario</Text>
                <Text style={styles.optionSubtitle}>Organizar datos por usuario</Text>
              </View>
              <Switch
                value={exportOptions.groupByUser}
                onValueChange={(value) => setExportOptions({...exportOptions, groupByUser: value})}
                trackColor={{ false: colors.disabled, true: colors.primary + '50' }}
                thumbColor={exportOptions.groupByUser ? colors.primary : colors.surface}
              />
            </View>
          </View>
        </View>

        {/* Botón de exportación */}
        <TouchableOpacity
          style={[styles.exportButton, exporting && styles.exportButtonDisabled]}
          onPress={handleExport}
          disabled={exporting}
        >
          {exporting ? (
            <>
              <Text style={styles.exportButtonText}>Exportando...</Text>
            </>
          ) : (
            <>
              <Ionicons name="download" size={20} color={colors.surface} />
              <Text style={styles.exportButtonText}>Generar Exportación</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    padding: 16,
  },
  summarySection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 12,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  formatSection: {
    marginBottom: 24,
  },
  formatGrid: {
    gap: 12,
  },
  formatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  formatCardSelected: {
    backgroundColor: colors.primary + '05',
  },
  formatTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 16,
    flex: 1,
  },
  formatSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginLeft: 16,
    flex: 1,
  },
  optionsSection: {
    marginBottom: 24,
  },
  optionsCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  optionInfo: {
    flex: 1,
    marginRight: 16,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  optionSubtitle: {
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
  exportButtonDisabled: {
    backgroundColor: colors.disabled,
  },
  exportButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ExportScreen;
