// services/dashboardService.js
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'https://back-end-fjnh.onrender.com/api/v1';

export const getDashboardStats = async () => {
  try {
    console.log('🔍 Getting dashboard stats...');
    
    // ✅ Obtener token de AsyncStorage
    let token = await AsyncStorage.getItem('@auth_token');
    
    // ✅ Fallback para otros nombres de token (por si acaso)
    if (!token) {
      const fallbackKeys = ['@user_token', 'userToken', 'authToken', 'token'];
      
      for (const key of fallbackKeys) {
        token = await AsyncStorage.getItem(key);
        if (token) {
          console.log(`✅ Found token with fallback key: ${key}`);
          break;
        }
      }
    } else {
      console.log('✅ Found token with @auth_token key');
    }

    // ✅ Verificar que existe token
    if (!token) {
      throw new Error('No authentication token found. Please login again.');
    }

    console.log('🚀 Making dashboard request...');
    console.log('📡 Request URL:', `${API_BASE_URL}/dashboard/stats`);

    // ✅ Hacer petición al endpoint principal
    const response = await fetch(`${API_BASE_URL}/dashboard/stats`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    console.log('📡 Response status:', response.status);

    // ✅ Manejar respuesta
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Response error:', errorText);
      
      // Manejo específico de errores
      if (response.status === 401) {
        throw new Error('Token expired or invalid. Please login again.');
      }
      
      
      
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    console.log('✅ Dashboard data received:', data);
    
    return data;
    
  } catch (error) {
    console.error('❌ Error in getDashboardStats:', error);
    
    
    throw error;
  }
};


// ✅ Función adicional para actividad reciente (opcional)
export const getRecentActivity = async () => {
  try {
    const token = await AsyncStorage.getItem('@auth_token');
    if (!token) {
      throw new Error('No authentication token found.');
    }

    const response = await fetch(`${API_BASE_URL}/dashboard/recent-activity`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await response.json();
    return data;
    
  } catch (error) {
    console.error('❌ Error getting recent activity:', error);
  }
};


// ✅ Exportaciones
const dashboardService = {
  getDashboardStats,
  getRecentActivity
};

export default dashboardService;
