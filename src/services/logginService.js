import AsyncStorage from '@react-native-async-storage/async-storage';

export class LoggingService {
  static LOG_STORAGE_KEY = '@app_logs';
  static MAX_LOGS = 1000;

  static LogLevel = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
  };

  // Log de información
  static async info(message, data = {}) {
    return this.log('INFO', message, data);
  }

  // Log de debug
  static async debug(message, data = {}) {
    if (__DEV__) {
      return this.log('DEBUG', message, data);
    }
  }

  // Log de warning
  static async warn(message, data = {}) {
    return this.log('WARN', message, data);
  }

  // Log de error
  static async error(message, error = null, data = {}) {
    const errorData = {
      ...data,
      error: error ? {
        message: error.message,
        stack: error.stack,
        code: error.code,
      } : null,
    };
    
    return this.log('ERROR', message, errorData);
  }

  // Log genérico
  static async log(level, message, data = {}) {
    const logEntry = {
      id: `log_${Date.now()}_${Math.random()}`,
      level,
      message,
      data,
      timestamp: new Date().toISOString(),
      session: await this.getSessionId(),
    };

    try {
      // Log en consola durante desarrollo
      if (__DEV__) {
        const consoleMethod = this.getConsoleMethod(level);
        consoleMethod(`[${level}] ${message}`, data);
      }

      // Guardar en almacenamiento local
      await this.saveLog(logEntry);

      return logEntry;
    } catch (error) {
      console.error('Error guardando log:', error);
    }
  }

  // Guardar log en almacenamiento
  static async saveLog(logEntry) {
    try {
      const existingLogs = await this.getLogs();
      const updatedLogs = [logEntry, ...existingLogs].slice(0, this.MAX_LOGS);
      
      await AsyncStorage.setItem(this.LOG_STORAGE_KEY, JSON.stringify(updatedLogs));
    } catch (error) {
      console.error('Error guardando log:', error);
    }
  }

  // Obtener logs almacenados
  static async getLogs(level = null, limit = 100) {
    try {
      const logsString = await AsyncStorage.getItem(this.LOG_STORAGE_KEY);
      if (!logsString) return [];

      let logs = JSON.parse(logsString);

      // Filtrar por level si se especifica
      if (level) {
        logs = logs.filter(log => log.level === level);
      }

      // Limitar cantidad
      return logs.slice(0, limit);
    } catch (error) {
      console.error('Error obteniendo logs:', error);
      return [];
    }
  }

  // Limpiar logs
  static async clearLogs() {
    try {
      await AsyncStorage.removeItem(this.LOG_STORAGE_KEY);
      console.log('✅ Logs limpiados');
    } catch (error) {
      console.error('Error limpiando logs:', error);
    }
  }

  // Exportar logs
  static async exportLogs() {
    try {
      const logs = await this.getLogs();
      const exportData = {
        app: 'Supervitec',
        version: '1.0.0',
        exportDate: new Date().toISOString(),
        totalLogs: logs.length,
        logs,
      };

      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      console.error('Error exportando logs:', error);
      return null;
    }
  }

  // Obtener método de consola apropiado
  static getConsoleMethod(level) {
    switch (level) {
      case 'DEBUG':
        return console.debug;
      case 'INFO':
        return console.info;
      case 'WARN':
        return console.warn;
      case 'ERROR':
        return console.error;
      default:
        return console.log;
    }
  }

  // Obtener ID de sesión
  static async getSessionId() {
    try {
      let sessionId = await AsyncStorage.getItem('@session_id');
      if (!sessionId) {
        sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await AsyncStorage.setItem('@session_id', sessionId);
      }
      return sessionId;
    } catch (error) {
      return `temp_session_${Date.now()}`;
    }
  }

  // Log de API request
  static async logApiRequest(method, url, data, response, duration) {
    const logData = {
      method: method.toUpperCase(),
      url,
      requestData: data,
      responseStatus: response?.status,
      duration,
      success: response?.status >= 200 && response?.status < 300,
    };

    if (logData.success) {
      await this.info(`API Request: ${method.toUpperCase()} ${url}`, logData);
    } else {
      await this.warn(`API Request Failed: ${method.toUpperCase()} ${url}`, logData);
    }
  }

  // Log de error de API
  static async logApiError(method, url, error) {
    await this.error(`API Error: ${method.toUpperCase()} ${url}`, error, {
      method: method.toUpperCase(),
      url,
      errorCode: error.code,
    });
  }
}

export default LoggingService;