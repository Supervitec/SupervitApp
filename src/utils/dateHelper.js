import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';

/**
 * Formatea una fecha de manera segura usando date-fns
 * @param {string|Date} dateValue - Fecha a formatear
 * @param {string} formatString - Formato deseado (ej: 'PPp', 'HH:mm')
 * @returns {string} Fecha formateada o fallback
 */
export const safeFormatDate = (dateValue, formatString = 'PPp') => {
  try {
    // ✅ Verificar que dateValue existe
    if (!dateValue) {
      return 'Fecha no disponible';
    }

    let dateObj;

    // ✅ Convertir a Date según el tipo
    if (typeof dateValue === 'string') {
      // Si es string ISO, usar parseISO
      if (dateValue.includes('T') || dateValue.includes('Z')) {
        dateObj = parseISO(dateValue);
      } else {
        dateObj = new Date(dateValue);
      }
    } else if (dateValue instanceof Date) {
      dateObj = dateValue;
    } else {
      console.warn('Invalid date type:', typeof dateValue, dateValue);
      return 'Fecha inválida';
    }

    // ✅ Verificar que la fecha es válida
    if (!isValid(dateObj)) {
      console.warn('Invalid date value:', dateValue);
      return 'Fecha inválida';
    }

    // ✅ Formatear la fecha
    return format(dateObj, formatString, { locale: es });

  } catch (error) {
    console.error('Error formatting date:', error, 'Date value:', dateValue);
    return 'Fecha inválida';
  }
};

/**
 * Formatea timestamp para mostrar tiempo relativo (ej: "hace 30 min")
 * @param {string|Date} dateValue - Fecha a formatear
 * @returns {string} Tiempo relativo o hora exacta
 */
export const safeFormatRelativeTime = (dateValue) => {
  try {
    if (!dateValue) return 'Fecha no disponible';

    let dateObj;
    if (typeof dateValue === 'string') {
      dateObj = parseISO(dateValue);
    } else {
      dateObj = new Date(dateValue);
    }

    if (!isValid(dateObj)) {
      return 'Fecha inválida';
    }

    // Por simplicidad, mostrar solo la hora
    return format(dateObj, 'HH:mm', { locale: es });

  } catch (error) {
    console.error('Error formatting relative time:', error);
    return 'Fecha inválida';
  }
};

/**
 * Formatea una fecha a formato corto (dd/MM/yyyy)
 * @param {string|Date} dateValue - Fecha a formatear
 * @returns {string} Fecha en formato corto
 */
export const formatShortDate = (dateValue) => {
  return safeFormatDate(dateValue, 'dd/MM/yyyy');
};

/**
 * Formatea una fecha a formato largo (ej: "15 de marzo de 2025")
 * @param {string|Date} dateValue - Fecha a formatear
 * @returns {string} Fecha en formato largo
 */
export const formatLongDate = (dateValue) => {
  return safeFormatDate(dateValue, 'dd \'de\' MMMM \'de\' yyyy');
};

/**
 * Formatea solo la hora (HH:mm)
 * @param {string|Date} dateValue - Fecha a formatear
 * @returns {string} Hora formateada
 */
export const formatTime = (dateValue) => {
  return safeFormatDate(dateValue, 'HH:mm');
};

/**
 * Formatea fecha y hora completa
 * @param {string|Date} dateValue - Fecha a formatear
 * @returns {string} Fecha y hora formateada
 */
export const formatDateTime = (dateValue) => {
  return safeFormatDate(dateValue, 'dd/MM/yyyy HH:mm');
};

// Export por defecto con todas las funciones
export default {
  safeFormatDate,
  safeFormatRelativeTime,
  formatShortDate,
  formatLongDate,
  formatTime,
  formatDateTime,
};
