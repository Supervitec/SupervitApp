import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { locationService, LocationService } from '../../services/locationService';
import { movementService } from '../../services/movementService';

export const startTracking = createAsyncThunk(
  'tracking/startTracking',
  async (initialLocation, { rejectWithValue }) => {
    try {
      const startData = locationService.startMovementTracking(initialLocation);
      return startData;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const finishTracking = createAsyncThunk(
  'tracking/finishTracking',
  async ({ finalLocation, region }, { rejectWithValue, getState }) => {
    try {
      console.log('🏁 Finalizando tracking...');
      
      const summary = locationService.finishMovementTracking(finalLocation);
      
      if (!summary) {
        throw new Error('No hay datos de tracking para finalizar');
      }

      console.log('📊 Summary recibido de LocationService:', summary);

      let regionFinal = 'Caldas'; // Default
      
      if (typeof region === 'string') {
        regionFinal = region;
      } else if (region && typeof region === 'object' && region.userRegion) {
        // Si viene como objeto, extraer userRegion
        regionFinal = region.userRegion;
        console.warn('⚠️ Región venía como objeto, extrayendo userRegion:', regionFinal);
      } else if (region && typeof region === 'object' && region.region) {
        regionFinal = region.region;
      } else {
        // Determinar por coordenadas
        regionFinal = LocationService.determineRegion(
          finalLocation.coords.latitude, 
          finalLocation.coords.longitude
        );
      }

      console.log('✅ Región final a usar:', regionFinal);

      // ✅ FORMATEAR DATOS CORRECTAMENTE PARA MOVEMENTSERVICE
      const movementData = {
        // Ubicaciones (objetos con latitude, longitude)
        startLocation: {
          latitude: summary.startLocation.latitude,
          longitude: summary.startLocation.longitude,
        },
        endLocation: {
          latitude: summary.endLocation.latitude,
          longitude: summary.endLocation.longitude,
        },

        // ✅ CONVERTIR KM A METROS (LocationService retorna km)
        distancia_recorrida: Math.round(summary.distanciaRecorrida * 1000), // km -> metros
        
        // Velocidades (ya están en km/h, solo redondear)
        velocidad_promedio: Math.round(summary.velocidadPromedio * 10) / 10,
        velocidad_maxima: Math.round(summary.velocidadMaxima * 10) / 10,
        
        // Tiempo (ya está en minutos)
        tiempo_total: summary.tiempoTotal,

        // Fechas
        fecha_inicio: summary.fechaInicio,
        fecha_fin: summary.fechaFin,
        fecha: summary.fecha,

        // ✅ REGIÓN COMO STRING (NO OBJETO)
        region: regionFinal, // <- ESTO ES CRÍTICO

        // ✅ RUTA COMPLETA (todas las posiciones guardadas)
        positions: locationService.trackingData.positions,

        // Campos adicionales
        tipo_movimiento: 'recorrido_seguridad',
        transporte_utilizado: 'carro',
        observaciones: `Recorrido automático. ${summary.totalPositions} puntos GPS registrados.`,
      };

      console.log('📦 Datos formateados para backend:', {
        distancia: `${summary.distanciaRecorrida} km (${movementData.distancia_recorrida}m)`,
        velocidadPromedio: `${movementData.velocidad_promedio} km/h`,
        velocidadMaxima: `${movementData.velocidad_maxima} km/h`,
        tiempo: `${movementData.tiempo_total} min`,
        region: movementData.region, // ← Verificar que sea string
        puntos: movementData.positions.length,
        startLocation: movementData.startLocation,
        endLocation: movementData.endLocation
      });

      // ✅ VERIFICAR QUE REGION SEA STRING ANTES DE ENVIAR
      if (typeof movementData.region !== 'string') {
        console.error('❌ ERROR: region NO es string:', typeof movementData.region, movementData.region);
        throw new Error('Región inválida: debe ser un string');
      }

      // ✅ LLAMAR AL MÉTODO CORRECTO: createMovement
      const result = await movementService.createMovement(movementData);

      console.log('✅ Movimiento guardado exitosamente:', result._id || result.id);

      // Resetear LocationService después de guardar exitosamente
      locationService.reset();

      // Retornar datos para el estado
      return {
        ...summary,
        region: regionFinal,
        movementId: result._id || result.id,
      };

    } catch (error) {
      console.error('❌ Error en finishTracking:', error);
      return rejectWithValue(error.message || 'Error al finalizar tracking');
    }
  }
);

const trackingSlice = createSlice({
  name: 'tracking',
  initialState: {
    isActive: false,
    isPaused: false,
    currentLocation: null,
    startLocation: null,
    totalDistance: 0,
    maxSpeed: 0,
    averageSpeed: 0,
    elapsedTime: 0,
    positionsCount: 0,
    loading: false,
    error: null,
    lastMovement: null
  },
  reducers: {
    updateLocation: (state, action) => {
      state.currentLocation = action.payload.location;
      
      if (state.isActive && !state.isPaused) {
        // ✅ AGREGAR POSICIÓN AL LOCATIONSERVICE
        const updateResult = locationService.addPosition(action.payload.location);
        
        if (updateResult) {
          state.totalDistance = updateResult.totalDistance;
          state.maxSpeed = updateResult.maxSpeed;
          state.positionsCount = updateResult.positionsCount;
        }
        
        // Actualizar tiempo transcurrido
        const trackingData = locationService.getCurrentTrackingData();
        state.elapsedTime = trackingData.elapsedTime;
      }
    },
    pauseTracking: (state) => {
      state.isPaused = true;
      console.log('⏸️ Tracking pausado');
    },
    resumeTracking: (state) => {
      state.isPaused = false;
      console.log('▶️ Tracking reanudado');
    },
    clearError: (state) => {
      state.error = null;
    },
    resetTracking: (state) => {
      console.log('🔄 Reseteando tracking');
      state.isActive = false;
      state.isPaused = false;
      state.currentLocation = null;
      state.startLocation = null;
      state.totalDistance = 0;
      state.maxSpeed = 0;
      state.averageSpeed = 0;
      state.elapsedTime = 0;
      state.positionsCount = 0;
      state.error = null;
      locationService.reset();
    }
  },
  extraReducers: (builder) => {
    builder
      // Start tracking
      .addCase(startTracking.pending, (state) => {
        state.loading = true;
        state.error = null;
        console.log('⏳ Iniciando tracking...');
      })
      .addCase(startTracking.fulfilled, (state, action) => {
        state.loading = false;
        state.isActive = true;
        state.isPaused = false;
        state.startLocation = action.payload;
        state.totalDistance = 0;
        state.maxSpeed = 0;
        state.elapsedTime = 0;
        state.positionsCount = 1;
        console.log('✅ Tracking iniciado:', action.payload);
      })
      .addCase(startTracking.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('❌ Error iniciando tracking:', action.payload);
      })
      // Finish tracking
      .addCase(finishTracking.pending, (state) => {
        state.loading = true;
        console.log('⏳ Finalizando tracking...');
      })
      .addCase(finishTracking.fulfilled, (state, action) => {
        state.loading = false;
        state.isActive = false;
        state.isPaused = false;
        state.lastMovement = action.payload;
        
        // Guardar datos finales antes de resetear
        const finalDistance = state.totalDistance;
        const finalSpeed = state.maxSpeed;
        
        // Reset tracking data
        state.startLocation = null;
        state.totalDistance = 0;
        state.maxSpeed = 0;
        state.averageSpeed = 0;
        state.elapsedTime = 0;
        state.positionsCount = 0;
        
        console.log('✅ Tracking finalizado:', {
          distancia: `${(finalDistance / 1000).toFixed(2)} km`,
          velocidadMax: `${finalSpeed.toFixed(1)} km/h`,
          movementId: action.payload.movementId,
        });
      })
      .addCase(finishTracking.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('❌ Error finalizando tracking:', action.payload);
      });
  }
});

export const { 
  updateLocation, 
  pauseTracking, 
  resumeTracking, 
  clearError, 
  resetTracking 
} = trackingSlice.actions;

export default trackingSlice.reducer;
