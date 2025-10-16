import { api } from './api';
import { ENDPOINTS } from '../config/api.config';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

export class FileService {
  // Subir archivo genérico
  static async uploadFile(file, options = {}) {
    try {
      const formData = new FormData();
      
      // Agregar archivo
      formData.append('file', {
        uri: file.uri,
        name: file.name || `file_${Date.now()}`,
        type: file.type || this.getMimeType(file.uri),
      });

      // Agregar metadatos
      if (options.category) formData.append('categoria', options.category);
      if (options.description) formData.append('descripcion', options.description);
      if (options.isPublic !== undefined) formData.append('publico', options.isPublic);

      const response = await api.post(ENDPOINTS.FILES.UPLOAD, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: options.onProgress,
      });

      return {
        id: response.archivo.id,
        url: response.archivo.url,
        publicUrl: response.archivo.url_publica,
        filename: response.archivo.nombre_archivo,
        size: response.archivo.tamaño,
        mimeType: response.archivo.tipo_mime,
        uploadedAt: response.archivo.fecha_subida,
      };
    } catch (error) {
      throw error;
    }
  }

  // Subir avatar de usuario
  static async uploadAvatar(imageUri, onProgress = null) {
    try {
      const file = {
        uri: imageUri,
        name: `avatar_${Date.now()}.jpg`,
        type: 'image/jpeg',
      };

      const response = await this.uploadFile(file, {
        category: 'avatar',
        description: 'Avatar de usuario',
        isPublic: false,
        onProgress,
      });

      // Actualizar avatar en el perfil
      await api.put(ENDPOINTS.USERS.UPLOAD_AVATAR, {
        avatar_url: response.url,
      });

      return response;
    } catch (error) {
      throw error;
    }
  }

  // Seleccionar imagen de galería
  static async pickImageFromGallery(options = {}) {
    try {
      // Solicitar permisos
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        throw new Error('Permisos de galería denegados');
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: options.aspect || [1, 1],
        quality: options.quality || 0.8,
        base64: false,
      });

      if (result.canceled) {
        return null;
      }

      const asset = result.assets;
      return {
        uri: asset.uri,
        name: asset.fileName || `image_${Date.now()}.jpg`,
        type: asset.type || 'image/jpeg',
        size: asset.fileSize,
        width: asset.width,
        height: asset.height,
      };
    } catch (error) {
      throw error;
    }
  }

  // Tomar foto con cámara
  static async takePhotoWithCamera(options = {}) {
    try {
      // Solicitar permisos
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        throw new Error('Permisos de cámara denegados');
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: options.aspect || [1, 1],
        quality: options.quality || 0.8,
        base64: false,
      });

      if (result.canceled) {
        return null;
      }

      const asset = result.assets;
      return {
        uri: asset.uri,
        name: `photo_${Date.now()}.jpg`,
        type: 'image/jpeg',
        size: asset.fileSize,
        width: asset.width,
        height: asset.height,
      };
    } catch (error) {
      throw error;
    }
  }

  // Seleccionar documento
  static async pickDocument(options = {}) {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: options.types || '*/*',
        copyToCacheDirectory: true,
        multiple: options.multiple || false,
      });

      if (result.canceled) {
        return null;
      }

      const asset = result.assets;
      return {
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType,
        size: asset.size,
      };
    } catch (error) {
      throw error;
    }
  }

  // Descargar archivo
  static async downloadFile(fileId, filename) {
    try {
      const downloadResumable = FileSystem.createDownloadResumable(
        `${api.defaults.baseURL}${ENDPOINTS.FILES.DOWNLOAD(fileId)}`,
        FileSystem.documentDirectory + filename,
        {
          headers: {
            Authorization: `Bearer ${await AsyncStorage.getItem('@auth_token')}`,
          },
        }
      );

      const result = await downloadResumable.downloadAsync();
      return result;
    } catch (error) {
      throw error;
    }
  }

  // Eliminar archivo
  static async deleteFile(fileId) {
    try {
      const response = await api.delete(ENDPOINTS.FILES.DELETE(fileId));
      return response;
    } catch (error) {
      throw error;
    }
  }

  // Obtener información del archivo
  static async getFileInfo(fileId) {
    try {
      const response = await api.get(`/files/${fileId}/info`);
      return response.archivo || response.data;
    } catch (error) {
      throw error;
    }
  }

  // Comprimir imagen antes de subir
  static async compressImage(imageUri, quality = 0.8) {
    try {
      const manipResult = await ImageManipulator.manipulateAsync(
        imageUri,
        [{ resize: { width: 1000 } }], // Redimensionar a máximo 1000px de ancho
        {
          compress: quality,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );

      return {
        uri: manipResult.uri,
        width: manipResult.width,
        height: manipResult.height,
      };
    } catch (error) {
      console.warn('Error comprimiendo imagen:', error);
      return { uri: imageUri }; // Retornar original si falla la compresión
    }
  }

  // Obtener tipo MIME basado en extensión
  static getMimeType(uri) {
    const extension = uri.split('.').pop()?.toLowerCase();
    
    const mimeTypes = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      mp4: 'video/mp4',
      mov: 'video/quicktime',
      txt: 'text/plain',
    };

    return mimeTypes[extension] || 'application/octet-stream';
  }

  // Validar archivo antes de subir
  static validateFile(file, constraints = {}) {
    const errors = [];

    // Validar tamaño
    if (constraints.maxSize && file.size > constraints.maxSize) {
      errors.push(`Archivo muy grande. Máximo ${this.formatFileSize(constraints.maxSize)}`);
    }

    // Validar tipos permitidos
    if (constraints.allowedTypes && !constraints.allowedTypes.includes(file.type)) {
      errors.push('Tipo de archivo no permitido');
    }

    // Validar dimensiones para imágenes
    if (file.width && file.height && constraints.dimensions) {
      if (file.width > constraints.dimensions.maxWidth ||
          file.height > constraints.dimensions.maxHeight) {
        errors.push(`Dimensiones muy grandes. Máximo ${constraints.dimensions.maxWidth}x${constraints.dimensions.maxHeight}`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Formatear tamaño de archivo
  static formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Obtener archivos del usuario
  static async getUserFiles(category = null, page = 1, limit = 20) {
    try {
      const params = { pagina: page, limite: limit };
      if (category) params.categoria = category;

      const response = await api.get('/files/user', { params });
      
      return {
        files: (response.archivos || []).map(file => ({
          id: file.id,
          filename: file.nombre_archivo,
          originalName: file.nombre_original,
          size: file.tamaño,
          mimeType: file.tipo_mime,
          url: file.url,
          publicUrl: file.url_publica,
          category: file.categoria,
          uploadedAt: file.fecha_subida,
          isPublic: file.publico,
        })),
        pagination: response.paginacion || {},
      };
    } catch (error) {
      throw error;
    }
  }
}

export default FileService;