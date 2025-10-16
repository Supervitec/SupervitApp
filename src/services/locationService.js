import * as Location from 'expo-location';
import { getDistance, getSpeed } from 'geolib';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export class LocationService {
  constructor() {
    this.trackingData = {
      startLocation: null,
      endLocation: null,
      positions: [],
      startTime: null,
      endTime: null,
      totalDistance: 0,
      maxSpeed: 0,
      averageSpeed: 0
    };
  }


  startMovementTracking(initialLocation) {
    const timestamp = new Date();
    
    this.trackingData = {
      startLocation: {
        latitude: initialLocation.coords.latitude,
        longitude: initialLocation.coords.longitude,
        timestamp: timestamp
      },
      endLocation: null,
      positions: [initialLocation],
      startTime: timestamp,
      endTime: null,
      totalDistance: 0,
      maxSpeed: 0,
      averageSpeed: 0
    };

    console.log('🏁 Iniciando tracking de movimiento');
    return this.trackingData.startLocation;
  }

  // Agregar nueva posición durante el tracking
  addPosition(location) {
    if (!this.trackingData.startTime) {
      console.warn('⚠️ Tracking no iniciado');
      return null;
    }

    const previousPosition = this.trackingData.positions[this.trackingData.positions.length - 1];
    
    // Calcular distancia desde la posición anterior
    if (previousPosition) {
      const distanceInMeters = getDistance(
        {
          latitude: previousPosition.coords.latitude,
          longitude: previousPosition.coords.longitude
        },
        {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude
        }
      );

      // Solo agregar si se movió al menos 5 metros (filtrar ruido GPS)
      if (distanceInMeters >= 5) {
        this.trackingData.totalDistance += distanceInMeters;
        
        // Calcular velocidad instantánea
        const timeDifference = (location.timestamp - previousPosition.timestamp) / 1000; // segundos
        if (timeDifference > 0) {
          const speedMps = distanceInMeters / timeDifference; // metros por segundo
          const speedKmh = speedMps * 3.6; // km/h
          
          // Actualizar velocidad máxima
          if (speedKmh > this.trackingData.maxSpeed) {
            this.trackingData.maxSpeed = speedKmh;
          }
        }

        this.trackingData.positions.push(location);
        
        console.log(`📍 Nueva posición: ${this.formatDistance(this.trackingData.totalDistance)} recorridos`);
        
        return {
          totalDistance: this.trackingData.totalDistance,
          currentSpeed: location.coords.speed ? location.coords.speed * 3.6 : 0,
          maxSpeed: this.trackingData.maxSpeed,
          positionsCount: this.trackingData.positions.length
        };
      }
    } else {
      // Primera posición
      this.trackingData.positions.push(location);
    }

    return null;
  }

  // Finalizar tracking
  finishMovementTracking(finalLocation) {
    if (!this.trackingData.startTime) {
      console.warn('⚠️ Tracking no iniciado');
      return null;
    }

    const endTime = new Date();
    this.trackingData.endTime = endTime;
    this.trackingData.endLocation = {
      latitude: finalLocation.coords.latitude,
      longitude: finalLocation.coords.longitude,
      timestamp: endTime
    };

    // Calcular estadísticas finales
    const totalTimeMinutes = (endTime - this.trackingData.startTime) / (1000 * 60);
    const totalDistanceKm = this.trackingData.totalDistance / 1000;
    
    this.trackingData.averageSpeed = totalTimeMinutes > 0 ? 
      (totalDistanceKm / (totalTimeMinutes / 60)) : 0;

    const summary = {
      startLocation: this.trackingData.startLocation,
      endLocation: this.trackingData.endLocation,
      distanciaRecorrida: parseFloat(totalDistanceKm.toFixed(2)),
      velocidadPromedio: parseFloat(this.trackingData.averageSpeed.toFixed(2)),
      velocidadMaxima: parseFloat(this.trackingData.maxSpeed.toFixed(2)),
      tiempoTotal: Math.round(totalTimeMinutes),
      fecha: format(this.trackingData.startTime, 'yyyy-MM-dd'),
      fechaInicio: this.trackingData.startTime,
      fechaFin: endTime,
      totalPositions: this.trackingData.positions.length
    };

    console.log('🏁 Tracking finalizado:', summary);
    return summary;
  }

  // Formatear distancia
  formatDistance(meters) {
    if (meters < 1000) {
      return `${Math.round(meters)} m`;
    } else {
      return `${(meters / 1000).toFixed(2)} km`;
    }
  }

  // Formatear velocidad
  formatSpeed(kmh) {
    return `${kmh.toFixed(1)} km/h`;
  }

  // Formatear tiempo
  formatTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    } else {
      return `${mins}m`;
    }
  }

  // Obtener datos actuales del tracking
  getCurrentTrackingData() {
    return {
      isActive: !!this.trackingData.startTime && !this.trackingData.endTime,
      totalDistance: this.trackingData.totalDistance,
      maxSpeed: this.trackingData.maxSpeed,
      elapsedTime: this.trackingData.startTime ? 
        (new Date() - this.trackingData.startTime) / (1000 * 60) : 0,
      positionsCount: this.trackingData.positions.length
    };
  }

  // Resetear datos
  reset() {
    this.trackingData = {
      startLocation: null,
      endLocation: null,
      positions: [],
      startTime: null,
      endTime: null,
      totalDistance: 0,
      maxSpeed: 0,
      averageSpeed: 0
    };
  }

  // Determinar región basada en coordenadas
  static determineRegion(latitude, longitude) {
    // Coordenadas aproximadas del Eje Cafetero
    const regions = {
      'Caldas': {
        latMin: 4.8, latMax: 5.8,
        lonMin: -75.8, lonMax: -74.8
      },
      'Risaralda': {
        latMin: 4.6, latMax: 5.4,
        lonMin: -76.2, lonMax: -75.4
      },
      'Quindío': {
        latMin: 4.2, latMax: 4.8,
        lonMin: -75.8, lonMax: -75.4
      }
    };

    for (const [regionName, bounds] of Object.entries(regions)) {
      if (latitude >= bounds.latMin && latitude <= bounds.latMax &&
          longitude >= bounds.lonMin && longitude <= bounds.lonMax) {
        return regionName;
      }
    }

    return 'Caldas'; 
  }
}

export const locationService = new LocationService();
