/**
 * Utilidades para cálculos GPS
 * Distancia, velocidad, tiempo
 */

/**
 * Convierte grados a radianes
 */
const toRadians = (degrees) => {
  return degrees * (Math.PI / 180);
};

/**
 * Calcula la distancia entre dos coordenadas usando la fórmula de Haversine
 * @param {Object} coord1 - {latitude, longitude}
 * @param {Object} coord2 - {latitude, longitude}
 * @returns {number} Distancia en metros
 */
export const calculateDistance = (coord1, coord2) => {
  const R = 6371e3; // Radio de la Tierra en metros
  
  const lat1 = toRadians(coord1.latitude);
  const lat2 = toRadians(coord2.latitude);
  const deltaLat = toRadians(coord2.latitude - coord1.latitude);
  const deltaLon = toRadians(coord2.longitude - coord1.longitude);

  const a = 
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) *
    Math.sin(deltaLon / 2) * Math.sin(deltaLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  const distance = R * c; // en metros
  
  return distance;
};

/**
 * Calcula la distancia total recorrida desde un array de posiciones
 * @param {Array} positions - Array de objetos location de expo
 * @returns {number} Distancia total en metros
 */
export const calculateTotalDistance = (positions) => {
  if (!positions || positions.length < 2) {
    return 0;
  }

  let totalDistance = 0;

  for (let i = 1; i < positions.length; i++) {
    const prevCoords = positions[i - 1].coords || positions[i - 1];
    const currCoords = positions[i].coords || positions[i];
    
    const distance = calculateDistance(
      {
        latitude: prevCoords.latitude,
        longitude: prevCoords.longitude,
      },
      {
        latitude: currCoords.latitude,
        longitude: currCoords.longitude,
      }
    );

    totalDistance += distance;
  }

  return Math.round(totalDistance); // en metros
};

/**
 * Calcula la velocidad promedio en km/h
 * @param {number} distanceMeters - Distancia en metros
 * @param {number} timeMinutes - Tiempo en minutos
 * @returns {number} Velocidad promedio en km/h
 */
export const calculateAverageSpeed = (distanceMeters, timeMinutes) => {
  if (timeMinutes === 0) return 0;
  
  const distanceKm = distanceMeters / 1000;
  const timeHours = timeMinutes / 60;
  
  const speedKmH = distanceKm / timeHours;
  
  return Math.round(speedKmH * 10) / 10; // 1 decimal
};

/**
 * Calcula la velocidad máxima desde un array de posiciones
 * @param {Array} positions - Array de locations con speed
 * @returns {number} Velocidad máxima en km/h
 */
export const calculateMaxSpeed = (positions) => {
  if (!positions || positions.length === 0) {
    return 0;
  }

  let maxSpeed = 0;

  positions.forEach(position => {
    const coords = position.coords || position;
    
    // expo-location retorna speed en m/s
    if (coords.speed && coords.speed > 0) {
      const speedKmH = coords.speed * 3.6; // Convertir m/s a km/h
      if (speedKmH > maxSpeed) {
        maxSpeed = speedKmH;
      }
    }
  });

  return Math.round(maxSpeed * 10) / 10; 
};

/**
 * Calcula el tiempo transcurrido entre dos timestamps
 * @param {string|Date} startTime - Tiempo de inicio
 * @param {string|Date} endTime - Tiempo de fin
 * @returns {number} Tiempo en minutos
 */
export const calculateDuration = (startTime, endTime) => {
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();
  
  const durationMs = end - start;
  const durationMinutes = durationMs / (1000 * 60);
  
  return Math.round(durationMinutes);
};

/**
 * Formatea distancia en metros a formato legible
 * @param {number} meters - Distancia en metros
 * @returns {string} Distancia formateada
 */
export const formatDistance = (meters) => {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(2)}km`;
};

/**
 * Formatea tiempo en minutos a formato legible
 * @param {number} minutes - Tiempo en minutos
 * @returns {string} Tiempo formateado
 */
export const formatDuration = (minutes) => {
  if (minutes < 60) {
    return `${minutes}min`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}min`;
};

/**
 * Calcula todas las estadísticas de un recorrido
 * @param {Array} positions - Array de posiciones GPS
 * @param {string} startTime - Tiempo de inicio
 * @param {string} endTime - Tiempo de fin
 * @returns {Object} Estadísticas completas
 */
export const calculateTripStatistics = (positions, startTime, endTime) => {
  const distanciaRecorrida = calculateTotalDistance(positions);
  const tiempoTotal = calculateDuration(startTime, endTime);
  const velocidadPromedio = calculateAverageSpeed(distanciaRecorrida, tiempoTotal);
  const velocidadMaxima = calculateMaxSpeed(positions);

  return {
    distancia_recorrida: distanciaRecorrida, // metros
    tiempo_total: tiempoTotal, // minutos
    velocidad_promedio: velocidadPromedio, // km/h
    velocidad_maxima: velocidadMaxima, // km/h
    distanciaFormateada: formatDistance(distanciaRecorrida),
    tiempoFormateado: formatDuration(tiempoTotal),
  };
};
