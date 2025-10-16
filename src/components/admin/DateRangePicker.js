import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format, isAfter, isBefore, addDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { colors } from '../../styles/colors';


const DateRangePicker = ({
  startDate,
  endDate,
  onDateRangeChange,
  minDate,
  maxDate,
  style,
  disabled = false,
  placeholder = 'Seleccionar rango de fechas',
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [currentPicker, setCurrentPicker] = useState('start'); // 'start' or 'end'
  const [tempStartDate, setTempStartDate] = useState(startDate || new Date());
  const [tempEndDate, setTempEndDate] = useState(endDate || new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Presets de rango de fechas
  const datePresets = [
    {
      label: 'Hoy',
      getValue: () => {
        const today = new Date();
        return { start: today, end: today };
      },
    },
    {
      label: 'Ayer',
      getValue: () => {
        const yesterday = addDays(new Date(), -1);
        return { start: yesterday, end: yesterday };
      },
    },
    {
      label: 'Últimos 7 días',
      getValue: () => {
        const today = new Date();
        const weekAgo = addDays(today, -7);
        return { start: weekAgo, end: today };
      },
    },
    {
      label: 'Últimos 30 días',
      getValue: () => {
        const today = new Date();
        const monthAgo = addDays(today, -30);
        return { start: monthAgo, end: today };
      },
    },
    {
      label: 'Este mes',
      getValue: () => {
        const today = new Date();
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
        return { start: firstDay, end: today };
      },
    },
    {
      label: 'Mes pasado',
      getValue: () => {
        const today = new Date();
        const firstDayLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const lastDayLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
        return { start: firstDayLastMonth, end: lastDayLastMonth };
      },
    },
  ];

  const formatDateRange = () => {
    if (!startDate || !endDate) {
      return placeholder;
    }

    const formattedStart = format(startDate, 'dd MMM yyyy', { locale: es });
    const formattedEnd = format(endDate, 'dd MMM yyyy', { locale: es });

    if (format(startDate, 'yyyy-MM-dd') === format(endDate, 'yyyy-MM-dd')) {
      return formattedStart;
    }

    return `${formattedStart} - ${formattedEnd}`;
  };

  const openModal = () => {
    if (disabled) return;
    
    setTempStartDate(startDate || new Date());
    setTempEndDate(endDate || new Date());
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setShowDatePicker(false);
    setCurrentPicker('start');
  };

  const handlePresetPress = (preset) => {
    const { start, end } = preset.getValue();
    setTempStartDate(start);
    setTempEndDate(end);
    applyDateRange(start, end);
  };

  const applyDateRange = (start = tempStartDate, end = tempEndDate) => {
    // Validaciones
    if (isAfter(start, end)) {
      Alert.alert('Error', 'La fecha de inicio no puede ser posterior a la fecha de fin');
      return;
    }

    if (minDate && isBefore(start, minDate)) {
      Alert.alert('Error', `La fecha de inicio no puede ser anterior a ${format(minDate, 'dd MMM yyyy', { locale: es })}`);
      return;
    }

    if (maxDate && isAfter(end, maxDate)) {
      Alert.alert('Error', `La fecha de fin no puede ser posterior a ${format(maxDate, 'dd MMM yyyy', { locale: es })}`);
      return;
    }

    onDateRangeChange({ startDate: start, endDate: end });
    closeModal();
  };

  const clearDates = () => {
    onDateRangeChange({ startDate: null, endDate: null });
    closeModal();
  };

  const showPicker = (type) => {
    setCurrentPicker(type);
    setShowDatePicker(true);
  };

  const onDateChange = (event, selectedDate) => {
    if (event.type === 'dismissed') {
      setShowDatePicker(false);
      return;
    }

    if (selectedDate) {
      if (currentPicker === 'start') {
        setTempStartDate(selectedDate);
        // Si la fecha de inicio es posterior a la de fin, ajustar la fecha de fin
        if (isAfter(selectedDate, tempEndDate)) {
          setTempEndDate(selectedDate);
        }
      } else {
        setTempEndDate(selectedDate);
        // Si la fecha de fin es anterior a la de inicio, ajustar la fecha de inicio
        if (isBefore(selectedDate, tempStartDate)) {
          setTempStartDate(selectedDate);
        }
      }
    }

    setShowDatePicker(false);
  };

  const renderDateButton = (date, type, label) => (
    <TouchableOpacity
      style={styles.dateButton}
      onPress={() => showPicker(type)}
    >
      <Text style={styles.dateButtonLabel}>{label}</Text>
      <Text style={styles.dateButtonValue}>
        {format(date, 'dd MMM yyyy', { locale: es })}
      </Text>
      <Ionicons name="calendar" size={20} color={colors.primary} />
    </TouchableOpacity>
  );

  return (
    <>
      <TouchableOpacity
        style={[styles.container, style, disabled && styles.disabled]}
        onPress={openModal}
        disabled={disabled}
      >
        <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
        <Text style={[
          styles.text,
          (!startDate || !endDate) && styles.placeholder
        ]}>
          {formatDateRange()}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeModal}
      >
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={closeModal} style={styles.cancelButton}>
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
            
            <Text style={styles.modalTitle}>Seleccionar Rango</Text>
            
            <TouchableOpacity onPress={clearDates} style={styles.clearButton}>
              <Text style={styles.clearButtonText}>Limpiar</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            {/* Presets */}
            <View style={styles.presetsSection}>
              <Text style={styles.sectionTitle}>Rangos rápidos</Text>
              <View style={styles.presetsGrid}>
                {datePresets.map((preset, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.presetButton}
                    onPress={() => handlePresetPress(preset)}
                  >
                    <Text style={styles.presetButtonText}>{preset.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Custom Date Selection */}
            <View style={styles.customSection}>
              <Text style={styles.sectionTitle}>Fechas personalizadas</Text>
              
              <View style={styles.dateButtonsContainer}>
                {renderDateButton(tempStartDate, 'start', 'Fecha de inicio')}
                {renderDateButton(tempEndDate, 'end', 'Fecha de fin')}
              </View>
            </View>

            {/* Apply Button */}
            <TouchableOpacity
              style={styles.applyButton}
              onPress={() => applyDateRange()}
            >
              <Text style={styles.applyButtonText}>Aplicar</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Date Picker */}
        {showDatePicker && (
          <DateTimePicker
            value={currentPicker === 'start' ? tempStartDate : tempEndDate}
            mode="date"
            display="default"
            onChange={onDateChange}
            minimumDate={minDate}
            maximumDate={maxDate}
            locale="es"
          />
        )}
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
  },
  disabled: {
    backgroundColor: colors.disabled,
    opacity: 0.6,
  },
  text: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  placeholder: {
    color: colors.textSecondary,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  cancelButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  cancelButtonText: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  clearButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  clearButtonText: {
    fontSize: 16,
    color: colors.error,
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  presetsSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 12,
  },
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetButton: {
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetButtonText: {
    fontSize: 14,
    color: colors.text,
  },
  customSection: {
    marginBottom: 24,
  },
  dateButtonsContainer: {
    gap: 12,
  },
  dateButton: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateButtonLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  dateButtonValue: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  applyButton: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 'auto',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.surface,
  },
});

export default DateRangePicker;
