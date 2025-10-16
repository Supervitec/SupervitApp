const fs = require('fs');
const path = require('path');

console.log('🚀 Configurando integración con APIs...\n');

// Crear estructura de directorios
const dirs = [
  'src/config',
  'src/services',
  'src/hooks',
  'src/context',
  'src/utils',
  '__tests__/services',
  '__tests__/hooks',
];

dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`✅ Creado directorio: ${dir}`);
  }
});

// Crear archivos de configuración base
const configFiles = {
  'src/config/api.config.js': `// Configuración base de API
export const API_CONFIG = {
  apiUrl: process.env.API_URL || 'https://back-end-fjnh.onrender.com/api/v1',
  timeout: 10000,
  retries: 3,
};`,
  
  'src/utils/constants.js': `// Constantes de la aplicación
export const STORAGE_KEYS = {
  AUTH_TOKEN: '@auth_token',
  REFRESH_TOKEN: '@refresh_token',
  USER_DATA: '@user_data',
  OFFLINE_MOVEMENTS: '@offline_movements',
};`,
  
  '.env.example': `# Configuración de API
API_URL=https://back-end-fjnh.onrender.com/api/v1
WS_URL=ws://back-end-fjnh.onrender.com

# Configuración de notificaciones
EXPO_PUSH_URL=https://exp.host/--/api/v2/push/send`,
};

Object.entries(configFiles).forEach(([filePath, content]) => {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, content);
    console.log(`✅ Creado archivo: ${filePath}`);
  }
});

console.log('\n🎉 Configuración completada!');
console.log('\nPróximos pasos:');
console.log('1. Ejecuta: npm install');
console.log('2. Configura las URLs en .env');
console.log('3. Implementa los servicios de API');
console.log('4. Integra con Redux y hooks');