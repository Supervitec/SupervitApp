import { authService } from '../services/authService';
import { movementService } from '../services/movementService';
import { adminService } from '../services/adminService';
import { api } from '../services/api';

/**
 * Script de pruebas para verificar servicios
 * Uso: Ejecutar en desarrollo para verificar conectividad
 */

export const TestServices = {
  /**
   * Probar conexión a la API
   */
  async testConnection() {
    console.log('🧪 === TEST: Conexión API ===');
    try {
      const connected = await api.checkConnection();
      console.log('✅ Conexión a internet:', connected ? 'OK' : 'FAIL');
      return connected;
    } catch (error) {
      console.error('❌ Error de conexión:', error.message);
      return false;
    }
  },

  /**
   * Probar login
   */
  async testLogin(email, password) {
    console.log('🧪 === TEST: Login ===');
    try {
      const response = await authService.login(email, password);
      console.log('✅ Login exitoso:', response.usuario.correo_electronico);
      return response;
    } catch (error) {
      console.error('❌ Error en login:', error.message);
      throw error;
    }
  },

  /**
   * Probar obtener movimientos
   */
  async testGetMovements() {
    console.log('🧪 === TEST: Obtener Movimientos ===');
    try {
      const movements = await movementService.getMovements();
      console.log('✅ Movimientos obtenidos:', movements.length);
      return movements;
    } catch (error) {
      console.error('❌ Error obteniendo movimientos:', error.message);
      throw error;
    }
  },

  /**
   * Probar dashboard de admin
   */
  async testAdminDashboard() {
    console.log('🧪 === TEST: Dashboard Admin ===');
    try {
      const stats = await adminService.getDashboardStats();
      console.log('✅ Estadísticas obtenidas:', stats);
      return stats;
    } catch (error) {
      console.error('❌ Error en dashboard:', error.message);
      throw error;
    }
  },

  /**
   * Ejecutar todas las pruebas básicas
   */
  async runBasicTests() {
    console.log('🧪 === EJECUTANDO PRUEBAS BÁSICAS ===');
    
    const results = {
      connection: false,
      login: false,
      movements: false,
    };

    // Test 1: Conexión
    try {
      results.connection = await this.testConnection();
    } catch (err) {
      console.error('Test conexión falló:', err.message);
    }

    // Test 2: Login (usar credenciales de prueba)
    try {
      await this.testLogin('test@supervitec.com', 'test123');
      results.login = true;
    } catch (err) {
      console.error('Test login falló:', err.message);
    }

    // Test 3: Movimientos
    if (results.login) {
      try {
        await this.testGetMovements();
        results.movements = true;
      } catch (err) {
        console.error('Test movimientos falló:', err.message);
      }
    }

    console.log('🧪 === RESUMEN DE PRUEBAS ===');
    console.log('Conexión:', results.connection ? '✅' : '❌');
    console.log('Login:', results.login ? '✅' : '❌');
    console.log('Movimientos:', results.movements ? '✅' : '❌');

    return results;
  },
};

export default TestServices;
