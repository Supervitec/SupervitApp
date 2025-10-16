import React, { useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  KeyboardAvoidingView, 
  Platform, 
  Alert,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, clearError, clearMessage } from '../../store/slices/authSlice';
import { useFormValidation } from '../../hooks/useFormValidation';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { StyleSheet } from 'react-native';

const LoginScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { loading, error, message, isAuthenticated } = useSelector(state => state.auth);

  // Reglas de validación
  const validationRules = {
    correo_electronico: {
      required: true,
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      requiredMessage: 'El correo es requerido',
      patternMessage: 'Ingresa un correo válido',
    },
    contrasena: {
      required: true,
      minLength: 6,
      requiredMessage: 'La contraseña es requerida',
      minLengthMessage: 'La contraseña debe tener al menos 6 caracteres',
    },
  };

  const { values, errors, setValue, validateForm } = useFormValidation(
    { correo_electronico: '', contrasena: '' },
    validationRules
  );

  // Manejar errores del backend
  useEffect(() => {
    if (error) {
      console.error('❌ Error en login:', error);
      Alert.alert(
        'Error',
        error.message || 'Error al iniciar sesión',
        [{ text: 'OK', onPress: () => dispatch(clearError()) }]
      );
    }
  }, [error, dispatch]);

  // Manejar mensajes exitosos
  useEffect(() => {
    if (message && isAuthenticated) {
      console.log('✅ Login exitoso:', message);
      dispatch(clearMessage());
    }
  }, [message, isAuthenticated, dispatch]);

  const handleLogin = async () => {
    // Validar formulario
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      console.warn('⚠️ Errores de validación:', formErrors);
      Alert.alert('Error', 'Por favor completa todos los campos correctamente');
      return;
    }

    console.log('🔐 Intentando login con:', values.correo_electronico);

    try {
      await dispatch(loginUser({
        correo_electronico: values.correo_electronico.trim().toLowerCase(),
        contrasena: values.contrasena,
      })).unwrap();
      
      console.log('✅ Login exitoso');
      // La navegación se maneja automáticamente en AppNavigator
    } catch (err) {
      console.error('❌ Error en login:', err);
      // El error se muestra en el useEffect de arriba
    }
  };

  return (
    <KeyboardAvoidingView
      style={globalStyles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Supervitec</Text>
          <Text style={styles.subtitle}>Bienvenido de nuevo</Text>
        </View>

        {/* Formulario */}
        <View style={styles.form}>
          <Input
            label="Correo Electrónico"
            value={values.correo_electronico}
            onChangeText={(text) => setValue('correo_electronico', text)}
            placeholder="ejemplo@correo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.correo_electronico}
            editable={!loading}
          />

          <Input
            label="Contraseña"
            value={values.contrasena}
            onChangeText={(text) => setValue('contrasena', text)}
            placeholder="Tu contraseña"
            secureTextEntry
            error={errors.contrasena}
            editable={!loading}
          />

          <TouchableOpacity
            style={styles.forgotPassword}
            onPress={() => navigation.navigate('ForgotPassword')}
            disabled={loading}
          >
            <Text style={styles.forgotPasswordText}>
              ¿Olvidaste tu contraseña?
            </Text>
          </TouchableOpacity>

          <Button
            title={loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
            onPress={handleLogin}
            loading={loading}
            disabled={loading}
          />

          {/* Registro */}
          <View style={styles.registerContainer}>
            <Text style={styles.registerText}>¿No tienes cuenta? </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Register')}
              disabled={loading}
            >
              <Text style={styles.registerLink}>Regístrate</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  form: {
    width: '100%',
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 20,
  },
  forgotPasswordText: {
    color: colors.primary,
    fontSize: 14,
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  registerText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  registerLink: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default LoginScreen;
