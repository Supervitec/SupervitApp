import { useMemo } from 'react';

export const useUserColors = () => {
  const getStatusColor = useMemo(() => {
    return (status) => {
      switch (status?.toLowerCase()) {
        case 'activo':
        case 'active':
          return '#4CAF50';
        case 'inactivo':
        case 'inactive':
          return '#F44336';
        case 'pendiente':
        case 'pending':
          return '#FF9800';
        case 'bloqueado':
        case 'blocked':
          return '#9E9E9E';
        default:
          return '#2196F3';
      }
    };
  }, []);

  const getStatusText = useMemo(() => {
    return (status) => {
      switch (status?.toLowerCase()) {
        case 'activo':
        case 'active':
          return 'Activo';
        case 'inactivo':
        case 'inactive':
          return 'Inactivo';
        case 'pendiente':
        case 'pending':
          return 'Pendiente';
        case 'bloqueado':
        case 'blocked':
          return 'Bloqueado';
        default:
          return 'Desconocido';
      }
    };
  }, []);

  return { getStatusColor, getStatusText };
};
