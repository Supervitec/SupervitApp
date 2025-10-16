import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Picker } from '@react-native-picker/picker';
import { registerUser, clearError, clearMessage } from '../../store/slices/authSlice';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';

const RegisterScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { loading, error, message } = useSelector(state => state.auth);
  
  const [formData, setFormData] = useState({
    nombre_completo: '',
    correo_electronico: '',
    contrasena: '',
    confirmar_contrasena: '',
  });

  const [region, setRegion] = useState('Caldas');
  const [transporte, setTransporte] = useState('carro');

  useEffect(() => {
    if (error) {
      console.error('❌ Error en registro:', error);
      Alert.alert(
        'Error',
        error.message || 'Error al registrar usuario',
        [{ text: 'OK', onPress: () => dispatch(clearError()) }]
      );
    }
  }, [error, dispatch]);

  useEffect(() => {
    if (message && !loading && !error) {
      console.log('✅ Registro exitoso:', message);
      Alert.alert(
        'Éxito',
        'Cuenta creada exitosamente',
        [{ 
          text: 'OK', 
          onPress: () => {
            dispatch(clearMessage());
            navigation.navigate('Login');
          }
        }]
      );
    }
  }, [message, loading, error, dispatch, navigation]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const validateForm = () => {
    if (!formData.nombre_completo.trim()) {
      Alert.alert('Error', 'El nombre completo es requerido');
      return false;
    }

    if (formData.nombre_completo.trim().length < 2) {
      Alert.alert('Error', 'El nombre debe tener al menos 2 caracteres');
      return false;
    }

    if (!formData.correo_electronico.trim()) {
      Alert.alert('Error', 'El correo es requerido');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.correo_electronico)) {
      Alert.alert('Error', 'Ingresa un correo válido');
      return false;
    }

    if (!formData.contrasena) {
      Alert.alert('Error', 'La contraseña es requerida');
      return false;
    }

    if (formData.contrasena.length < 6) {
      Alert.alert('Error', 'La contraseña debe tener al menos 6 caracteres');
      return false;
    }

    if (!formData.confirmar_contrasena) {
      Alert.alert('Error', 'Confirma tu contraseña');
      return false;
    }

    if (formData.contrasena !== formData.confirmar_contrasena) {
      Alert.alert('Error', 'Las contraseñas no coinciden');
      return false;
    }

    if (!region || !transporte) {
      Alert.alert('Error', 'Por favor selecciona región y transporte');
      return false;
    }

    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) {
      return;
    }

    console.log('📝 Intentando registro:', {
      nombre: formData.nombre_completo,
      correo: formData.correo_electronico,
      region,
      transporte
    });

    try {
      await dispatch(registerUser({
        nombre_completo: formData.nombre_completo.trim(),
        correo_electronico: formData.correo_electronico.trim().toLowerCase(),
        contrasena: formData.contrasena,
        region: region,
        transporte: transporte,
      })).unwrap();
      
      console.log('✅ Registro exitoso');
    } catch (err) {
      console.error('❌ Error en registro:', err);
    }
  };

  return (
    <KeyboardAvoidingView
      style={globalStyles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>Crear Cuenta</Text>
          <Text style={styles.subtitle}>Únete a Supervitec</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Nombre Completo"
            value={formData.nombre_completo}
            onChangeText={(text) => handleInputChange('nombre_completo', text)}
            placeholder="Juan Pérez"
            editable={!loading}
          />

          <Input
            label="Correo Electrónico"
            value={formData.correo_electronico}
            onChangeText={(text) => handleInputChange('correo_electronico', text)}
            placeholder="ejemplo@correo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!loading}
          />

          <View style={styles.pickerContainer}>
            <Text style={styles.pickerLabel}>Región</Text>
            <View style={styles.pickerWrapper}>
              <Picker
                selectedValue={region}
                onValueChange={(value) => {
                  console.log('✅ Región seleccionada:', value);
                  setRegion(value);
                }}
                style={styles.picker}
                enabled={!loading}
              >
                <Picker.Item label="Caldas" value="Caldas" />
                <Picker.Item label="Risaralda" value="Risaralda" />
                <Picker.Item label="Quindío" value="Quindío" />
              </Picker>
            </View>
          </View>

          <View style={styles.pickerContainer}>
            <Text style={styles.pickerLabel}>Tipo de Transporte</Text>
            <View style={styles.pickerWrapper}>
              <Picker
                selectedValue={transporte}
                onValueChange={(value) => {
                  console.log('✅ Transporte seleccionado:', value);
                  setTransporte(value);
                }}
                style={styles.picker}
                enabled={!loading}
              >
                <Picker.Item label="Carro" value="carro" />
                <Picker.Item label="Moto" value="moto" />
              </Picker>
            </View>
          </View>

          <Input
            label="Contraseña"
            value={formData.contrasena}
            onChangeText={(text) => handleInputChange('contrasena', text)}
            placeholder="Mínimo 6 caracteres"
            secureTextEntry
            editable={!loading}
          />

          <Input
            label="Confirmar Contraseña"
            value={formData.confirmar_contrasena}
            onChangeText={(text) => handleInputChange('confirmar_contrasena', text)}
            placeholder="Repite tu contraseña"
            secureTextEntry
            editable={!loading}
          />

          <Button
            title="Registrarse"
            onPress={handleRegister}
            loading={loading}
            style={{ marginTop: 20 }}
          />

          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>¿Ya tienes cuenta? </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Login')}
              disabled={loading}
            >
              <Text style={styles.loginLink}>Inicia sesión</Text>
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
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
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
  pickerContainer: {
    marginVertical: 8,
  },
  pickerLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  loginText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  loginLink: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default RegisterScreen;
