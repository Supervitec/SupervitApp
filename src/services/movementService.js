import { api } from './api';
import { ENDPOINTS } from '../config/api.config';

/**
 * Servicio de movimientos
 * Maneja todas las operaciones CRUD de movimientos
 */
class MovementService {
  /**
   * Crear un nuevo movimiento
   * @param {Object} movementData - Datos del movimiento
   * @returns {Promise<Object>}
   */
  async createMovement(movementData) {
    try {
      console.log('📤 MovementService.createMovement - Datos recibidos:', movementData);

      // ✅ VALIDACIÓN DE DATOS REQUERIDOS
      if (!movementData.start_location && !movementData.startLocation) {
        throw new Error('Falta ubicación de inicio');
      }
      if (!movementData.end_location && !movementData.endLocation) {
        throw new Error('Falta ubicación de fin');
      }

      // ✅ VALIDAR REGIÓN ANTES DE PROCESAR
      const regionValue = movementData.region;
      if (!regionValue || typeof regionValue !== 'string' || regionValue.trim() === '') {
        console.warn('⚠️ Región no válida:', regionValue, '- Usando Caldas por defecto');
      }

      // ✅ MAPEAR DATOS AL FORMATO QUE ESPERA EL BACKEND
      const payload = {
        // Ubicaciones (backend espera objetos con latitude, longitude, timestamp)
        start_location: {
          latitude: movementData.start_location?.latitude || movementData.startLocation?.latitude,
          longitude: movementData.start_location?.longitude || movementData.startLocation?.longitude,
          timestamp: movementData.start_location?.timestamp || movementData.fecha_inicio || new Date().toISOString(),
        },
        end_location: {
          latitude: movementData.end_location?.latitude || movementData.endLocation?.latitude,
          longitude: movementData.end_location?.longitude || movementData.endLocation?.longitude,
          timestamp: movementData.end_location?.timestamp || movementData.fecha_fin || new Date().toISOString(),
        },
        
        // Datos numéricos (backend espera metros y km/h)
        distancia_recorrida: Math.round(movementData.distancia_recorrida || 0), // metros
        velocidad_promedio: Math.round((movementData.velocidad_promedio || 0) * 10) / 10, // km/h con 1 decimal
        velocidad_maxima: Math.round((movementData.velocidad_maxima || 0) * 10) / 10, // km/h con 1 decimal
        tiempo_total: Math.round(movementData.tiempo_total || 0), // minutos
        
        // Fecha (backend espera Date o ISO string)
        fecha: movementData.fecha_inicio || movementData.fecha || new Date().toISOString(),
        
        // ✅ REGIÓN - NORMALIZADA CON VALIDACIÓN ROBUSTA
        region: this.normalizeRegion(regionValue),
        
        // ✅ CAMPOS REQUERIDOS POR EL MODELO
        tipo_movimiento: movementData.tipo_movimiento || 'recorrido_seguridad',
        transporte_utilizado: movementData.transporte_utilizado || 'carro',
        estado: 'completado',
        
        // ✅ OPCIONAL: Guardar ruta completa si existe
        ruta_seguida: (movementData.positions || []).map(pos => ({
          latitude: pos.coords?.latitude || pos.latitude,
          longitude: pos.coords?.longitude || pos.longitude,
          timestamp: pos.timestamp || new Date().toISOString(),
        })),
        
        // ✅ OPCIONAL: Observaciones
        observaciones: movementData.observaciones || `Tracking automático. Puntos GPS: ${(movementData.positions || []).length}`,
      };

      console.log('📦 Payload formateado para backend:', {
        ...payload,
        ruta_seguida: `${payload.ruta_seguida.length} puntos`
      });

      const response = await api.post(ENDPOINTS.MOVEMENTS.CREATE, payload);
      console.log('✅ Movimiento creado exitosamente:', response.data?.movement?._id || response._id);
      
      return response.data?.movement || response;
    } catch (error) {
      console.error('❌ MovementService.createMovement error:', error.response?.data || error.message);
      
      // Mensaje de error más específico
      if (error.response?.status === 400) {
        throw new Error('Datos inválidos: ' + (error.response?.data?.message || 'Verifica los datos del movimiento'));
      } else if (error.response?.status === 401) {
        throw new Error('No autorizado. Por favor inicia sesión nuevamente');
      } else if (error.response?.status === 500) {
        throw new Error('Error del servidor. Intenta nuevamente más tarde');
      } else if (!error.response) {
        throw new Error('Sin conexión al servidor. Verifica tu conexión a internet');
      }
      
      throw error;
    }
  }

  /**
   * ✅ Helper: Normalizar región al formato del backend
   * CORREGIDO: Valida que region sea string antes de procesar
   */
  normalizeRegion(region) {
    // ✅ VALIDACIÓN ROBUSTA: Verificar que sea string y no vacío
    if (!region || typeof region !== 'string') {
      console.warn('⚠️ Región inválida (no es string):', region);
      return 'Caldas'; // Valor por defecto
    }

    // ✅ LIMPIAR Y NORMALIZAR
    const regionLimpia = region.trim().toLowerCase();
    
    if (regionLimpia === '') {
      console.warn('⚠️ Región vacía');
      return 'Caldas';
    }

    // Mapeo de regiones
    const regionMap = {
      'caldas': 'Caldas',
      'risaralda': 'Risaralda',
      'quindio': 'Quindío',
      'quindío': 'Quindío',
      'unknown': 'Caldas',
      'sin_region': 'Caldas',
    };

    const regionNormalizada = regionMap[regionLimpia];
    
    if (!regionNormalizada) {
      console.warn('⚠️ Región no reconocida:', regionLimpia, '- Usando Caldas');
      return 'Caldas';
    }

    return regionNormalizada;
  }

  /**
   * Obtener lista de movimientos
   * @param {Object} filters - Filtros opcionales
   * @returns {Promise<Array>}
   */
  async getMovements(filters = {}) {
    try {
      console.log('📋 MovementService.getMovements', filters);

      const response = await api.get(ENDPOINTS.MOVEMENTS.LIST, {
        params: filters,
      });

      const movements = response.data || response || [];
      console.log('✅ Movimientos obtenidos:', movements.length);
      return movements;
    } catch (error) {
      console.error('❌ MovementService.getMovements error:', error.message);
      return [];
    }
  }

  /**
   * Obtener un movimiento por ID
   * @param {string} id - ID del movimiento
   * @returns {Promise<Object>}
   */
  async getMovementById(id) {
    try {
      console.log('🔍 MovementService.getMovementById:', id);

      if (!id) {
        throw new Error('ID de movimiento requerido');
      }

      const response = await api.get(ENDPOINTS.MOVEMENTS.DETAIL(id));
      
      console.log('✅ Movimiento obtenido:', response._id);
      return response;
    } catch (error) {
      console.error('❌ MovementService.getMovementById error:', error.message);
      throw error;
    }
  }

  /**
   * Obtener movimientos recientes del usuario
   */
  async getRecentMovements(limit = 10) {
    try {
      console.log('📍 Obteniendo movimientos recientes...');
      const response = await api.get(ENDPOINTS.MOVEMENTS.LIST, {
        params: { 
          limit,
          sort: '-fecha' // Ordenar por fecha descendente
        }
      });
      const movements = response.data || response || [];
      console.log('✅ Movimientos recientes obtenidos:', movements.length);
      return movements;
    } catch (error) {
      console.error('❌ Error obteniendo movimientos recientes:', error.message);
      return [];
    }
  }

  /**
   * Actualizar un movimiento
   * @param {string} id - ID del movimiento
   * @param {Object} updateData - Datos a actualizar
   * @returns {Promise<Object>}
   */
  async updateMovement(id, updateData) {
    try {
      console.log('✏️ MovementService.updateMovement:', id);

      if (!id) {
        throw new Error('ID de movimiento requerido');
      }

      const response = await api.put(ENDPOINTS.MOVEMENTS.UPDATE(id), updateData);
      
      console.log('✅ Movimiento actualizado:', response._id);
      return response;
    } catch (error) {
      console.error('❌ MovementService.updateMovement error:', error.message);
      throw error;
    }
  }

  /**
   * Eliminar un movimiento
   * @param {string} id - ID del movimiento
   * @returns {Promise<Object>}
   */
  async deleteMovement(id) {
    try {
      console.log('🗑️ MovementService.deleteMovement:', id);

      if (!id) {
        throw new Error('ID de movimiento requerido');
      }

      const response = await api.delete(ENDPOINTS.MOVEMENTS.DELETE(id));
      
      console.log('✅ Movimiento eliminado');
      return response;
    } catch (error) {
      console.error('❌ MovementService.deleteMovement error:', error.message);
      throw error;
    }
  }

  /**
   * Obtener movimientos del día
   * @param {string} date - Fecha en formato YYYY-MM-DD
   * @returns {Promise<Array>}
   */
  async getDailyMovements(date) {
    try {
      console.log('📅 MovementService.getDailyMovements:', date);

      const response = await api.get(ENDPOINTS.MOVEMENTS.DAILY(date));
      
      console.log('✅ Movimientos del día obtenidos:', response.length || 0);
      return response;
    } catch (error) {
      console.error('❌ MovementService.getDailyMovements error:', error.message);
      return [];
    }
  }

  /**
   * Obtener movimientos del mes
   * @param {number} month - Mes (1-12)
   * @param {number} year - Año
   * @returns {Promise<Array>}
   */
  async getMonthlyMovements(month, year) {
    try {
      console.log('📆 MovementService.getMonthlyMovements:', { month, year });

      const response = await api.get(ENDPOINTS.MOVEMENTS.MONTHLY(month, year));
      
      console.log('✅ Movimientos del mes obtenidos:', response.length || 0);
      return response;
    } catch (error) {
      console.error('❌ MovementService.getMonthlyMovements error:', error.message);
      return [];
    }
  }

  /**
   * Obtener movimientos por usuario
   * @param {string} userId - ID del usuario
   * @returns {Promise<Array>}
   */
  async getMovementsByUser(userId) {
    try {
      console.log('👤 MovementService.getMovementsByUser:', userId);

      if (!userId) {
        throw new Error('ID de usuario requerido');
      }

      const response = await api.get(ENDPOINTS.MOVEMENTS.BY_USER(userId));
      
      console.log('✅ Movimientos del usuario obtenidos:', response.length || 0);
      return response;
    } catch (error) {
      console.error('❌ MovementService.getMovementsByUser error:', error.message);
      return [];
    }
  }

  /**
   * Obtener movimientos por región
   * @param {string} region - Región (caldas, quindio, risaralda)
   * @returns {Promise<Array>}
   */
  async getMovementsByRegion(region) {
    try {
      console.log('🗺️ MovementService.getMovementsByRegion:', region);

      if (!region) {
        throw new Error('Región requerida');
      }

      const response = await api.get(ENDPOINTS.MOVEMENTS.BY_REGION(region));
      
      console.log('✅ Movimientos de la región obtenidos:', response.length || 0);
      return response;
    } catch (error) {
      console.error('❌ MovementService.getMovementsByRegion error:', error.message);
      return [];
    }
  }

  /**
   * Buscar movimientos con filtros avanzados
   * @param {Object} filters - Filtros de búsqueda
   * @returns {Promise<Array>}
   */
  async searchMovements(filters) {
    try {
      console.log('🔎 MovementService.searchMovements:', filters);

      const queryParams = new URLSearchParams();
      
      // Agregar filtros
      Object.keys(filters).forEach(key => {
        if (filters[key] !== null && filters[key] !== undefined && filters[key] !== '') {
          queryParams.append(key, filters[key]);
        }
      });

      const response = await api.get(`${ENDPOINTS.MOVEMENTS.LIST}?${queryParams.toString()}`);
      
      console.log('✅ Búsqueda completada:', response.length || 0);
      return response;
    } catch (error) {
      console.error('❌ MovementService.searchMovements error:', error.message);
      return [];
    }
  }
}

export const movementService = new MovementService();
export default MovementService;
