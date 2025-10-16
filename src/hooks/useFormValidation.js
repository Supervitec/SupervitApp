import { useState, useCallback } from 'react';

/**
 * Hook personalizado para validación de formularios
 * @param {Object} initialValues - Valores iniciales del formulario
 * @param {Object} validationRules - Reglas de validación por campo
 * @returns {Object} - { values, errors, setValue, setValues, validateForm, resetForm }
 */
export const useFormValidation = (initialValues = {}, validationRules = {}) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});

  /**
   * Actualizar un campo específico
   */
  const setValue = useCallback((field, value) => {
    setValues(prev => ({
      ...prev,
      [field]: value,
    }));

    // Limpiar error del campo al escribir
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  }, [errors]);

  /**
   * Validar un campo específico
   */
  const validateField = useCallback((field, value) => {
    const rules = validationRules[field];
    if (!rules) return null;

    // Validación: required
    if (rules.required && (!value || value.toString().trim() === '')) {
      return rules.requiredMessage || `${field} es requerido`;
    }

    // Validación: minLength
    if (rules.minLength && value && value.length < rules.minLength) {
      return rules.minLengthMessage || `Debe tener al menos ${rules.minLength} caracteres`;
    }

    // Validación: maxLength
    if (rules.maxLength && value && value.length > rules.maxLength) {
      return rules.maxLengthMessage || `Debe tener máximo ${rules.maxLength} caracteres`;
    }

    // Validación: pattern (regex)
    if (rules.pattern && value && !rules.pattern.test(value)) {
      return rules.patternMessage || 'Formato inválido';
    }

    // Validación: match (comparar con otro campo)
    if (rules.match && value !== values[rules.match]) {
      return rules.matchMessage || 'Los valores no coinciden';
    }

    // Validación: min (número mínimo)
    if (rules.min !== undefined && value && Number(value) < rules.min) {
      return rules.minMessage || `El valor mínimo es ${rules.min}`;
    }

    // Validación: max (número máximo)
    if (rules.max !== undefined && value && Number(value) > rules.max) {
      return rules.maxMessage || `El valor máximo es ${rules.max}`;
    }

    // Validación: email
    if (rules.email && value) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(value)) {
        return rules.emailMessage || 'Correo electrónico inválido';
      }
    }

    // Validación personalizada
    if (rules.custom && typeof rules.custom === 'function') {
      const customError = rules.custom(value, values);
      if (customError) return customError;
    }

    return null;
  }, [validationRules, values]);

  /**
   * Validar todo el formulario
   */
  const validateForm = useCallback(() => {
    const newErrors = {};

    Object.keys(validationRules).forEach(field => {
      const error = validateField(field, values[field]);
      if (error) {
        newErrors[field] = error;
      }
    });

    setErrors(newErrors);
    return newErrors;
  }, [validationRules, values, validateField]);

  /**
   * Actualizar múltiples valores
   */
  const setMultipleValues = useCallback((newValues) => {
    setValues(prev => ({
      ...prev,
      ...newValues,
    }));
  }, []);

  /**
   * Resetear formulario
   */
  const resetForm = useCallback(() => {
    setValues(initialValues);
    setErrors({});
  }, [initialValues]);

  /**
   * Limpiar errores
   */
  const clearErrors = useCallback(() => {
    setErrors({});
  }, []);

  /**
   * Limpiar un error específico
   */
  const clearError = useCallback((field) => {
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[field];
      return newErrors;
    });
  }, []);

  return {
    values,
    errors,
    setValue,
    setValues: setMultipleValues,
    validateForm,
    validateField,
    resetForm,
    clearErrors,
    clearError,
  };
};

export default useFormValidation;
