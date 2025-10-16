import AsyncStorage from '@react-native-async-storage/async-storage';

export class CacheService {
  static CACHE_PREFIX = '@cache_';
  static DEFAULT_TTL = 5 * 60 * 1000; // 5 minutos por defecto

  // Guardar en cache
  static async set(key, data, ttl = this.DEFAULT_TTL) {
    try {
      const cacheKey = this.CACHE_PREFIX + key;
      const cacheData = {
        data,
        timestamp: Date.now(),
        expiresAt: Date.now() + ttl,
        version: '1.0',
      };
      
      await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData));
      return true;
    } catch (error) {
      console.error('Error guardando en cache:', error);
      return false;
    }
  }

  // Obtener del cache
  static async get(key) {
    try {
      const cacheKey = this.CACHE_PREFIX + key;
      const cachedString = await AsyncStorage.getItem(cacheKey);
      
      if (!cachedString) {
        return null;
      }

      const cached = JSON.parse(cachedString);
      
      // Verificar expiración
      if (Date.now() > cached.expiresAt) {
        await this.remove(key);
        return null;
      }

      return {
        data: cached.data,
        age: Date.now() - cached.timestamp,
        fromCache: true,
      };
    } catch (error) {
      console.error('Error obteniendo del cache:', error);
      return null;
    }
  }

  // Remover del cache
  static async remove(key) {
    try {
      const cacheKey = this.CACHE_PREFIX + key;
      await AsyncStorage.removeItem(cacheKey);
      return true;
    } catch (error) {
      console.error('Error removiendo del cache:', error);
      return false;
    }
  }

  // Limpiar todo el cache
  static async clear() {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));
      
      if (cacheKeys.length > 0) {
        await AsyncStorage.multiRemove(cacheKeys);
      }
      
      console.log(`✅ Cache limpiado: ${cacheKeys.length} elementos removidos`);
      return true;
    } catch (error) {
      console.error('Error limpiando cache:', error);
      return false;
    }
  }

  // Obtener estadísticas del cache
  static async getStats() {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));
      
      let totalSize = 0;
      let validEntries = 0;
      let expiredEntries = 0;
      
      for (const key of cacheKeys) {
        try {
          const data = await AsyncStorage.getItem(key);
          if (data) {
            totalSize += data.length;
            
            const cached = JSON.parse(data);
            if (Date.now() > cached.expiresAt) {
              expiredEntries++;
            } else {
              validEntries++;
            }
          }
        } catch (error) {
          // Ignorar errores en entradas individuales
        }
      }
      
      return {
        totalEntries: cacheKeys.length,
        validEntries,
        expiredEntries,
        totalSize,
        formattedSize: this.formatBytes(totalSize),
      };
    } catch (error) {
      console.error('Error obteniendo estadísticas de cache:', error);
      return null;
    }
  }

  // Limpiar entradas expiradas
  static async cleanupExpired() {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));
      
      const expiredKeys = [];
      
      for (const key of cacheKeys) {
        try {
          const data = await AsyncStorage.getItem(key);
          if (data) {
            const cached = JSON.parse(data);
            if (Date.now() > cached.expiresAt) {
              expiredKeys.push(key);
            }
          }
        } catch (error) {
          // Si hay error parseando, marcar para eliminación
          expiredKeys.push(key);
        }
      }
      
      if (expiredKeys.length > 0) {
        await AsyncStorage.multiRemove(expiredKeys);
        console.log(`✅ Cache cleanup: ${expiredKeys.length} entradas expiradas removidas`);
      }
      
      return expiredKeys.length;
    } catch (error) {
      console.error('Error limpiando cache expirado:', error);
      return 0;
    }
  }

  // Verificar si una key existe y es válida
  static async has(key) {
    const cached = await this.get(key);
    return cached !== null;
  }

  // Cache con función fallback
  static async getOrSet(key, fallbackFunction, ttl = this.DEFAULT_TTL) {
    // Intentar obtener del cache primero
    const cached = await this.get(key);
    if (cached) {
      return cached;
    }

    // Si no está en cache, ejecutar función fallback
    try {
      const data = await fallbackFunction();
      await this.set(key, data, ttl);
      
      return {
        data,
        age: 0,
        fromCache: false,
      };
    } catch (error) {
      throw error;
    }
  }

  // Invalidar cache por patrón
  static async invalidatePattern(pattern) {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => 
        key.startsWith(this.CACHE_PREFIX) && 
        key.includes(pattern)
      );
      
      if (cacheKeys.length > 0) {
        await AsyncStorage.multiRemove(cacheKeys);
        console.log(`✅ Invalidado cache con patrón "${pattern}": ${cacheKeys.length} entradas`);
      }
      
      return cacheKeys.length;
    } catch (error) {
      console.error('Error invalidando cache por patrón:', error);
      return 0;
    }
  }

  // Formatear bytes
  static formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Configurar limpieza automática
  static setupAutoCleanup(intervalMinutes = 30) {
    // Limpiar inmediatamente
    this.cleanupExpired();
    
    // Configurar limpieza periódica
    setInterval(() => {
      this.cleanupExpired();
    }, intervalMinutes * 60 * 1000);
    
    console.log(`✅ Auto-cleanup configurado cada ${intervalMinutes} minutos`);
  }
}

export default CacheService;