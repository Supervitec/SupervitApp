import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { forgotPassword, clearError, clearMessage } from '../../store/slices/authSlice';
import { useFormValidation } from '../../hooks/useFormValidation';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const ForgotPasswordScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { loading, error, message } = useSelector(state => state.auth);
  const [emailSent, setEmailSent] = useState(false);

  const validationRules = {
    correo_electronico: {
      required: true,
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      requiredMessage: 'El correo es requerido',
      patternMessage: 'Ingresa un correo válido',
    },
  };

  const { values, errors, setValue, validateForm } = useFormValidation(
    { correo_electronico: '' },
    validationRules
  );

  useEffect(() => {
    if (error) {
      Alert.alert('Error', error.message || 'Error al solicitar recuperación', [
        { text: 'OK', onPress: () => dispatch(clearError()) },
      ]);
    }
  }, [error, dispatch]);

  useEffect(() => {
    if (message && !error) {
      setEmailSent(true);
      dispatch(clearMessage());
    }
  }, [message, error, dispatch]);

  const handleSubmit = async () => {
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      Alert.alert('Error', 'Ingresa un correo válido');
      return;
    }

    try {
      await dispatch(forgotPassword({
        correo_electronico: values.correo_electronico.trim().toLowerCase(),
      })).unwrap();
    } catch (err) {
      console.error('Error:', err);
    }
  };

  if (emailSent) {
    return (
      <View style={[globalStyles.container, styles.centerContainer]}>
        <Ionicons name="mail-outline" size={80} color={colors.primary} />
        <Text style={styles.successTitle}>Revisa tu correo</Text>
        <Text style={styles.successText}>
          Hemos enviado un enlace de recuperación a{'\n'}
          <Text style={styles.emailText}>{values.correo_electronico}</Text>
        </Text>
        <Button
          title="Volver al inicio"
          onPress={() => navigation.navigate('Login')}
          style={styles.backButton}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={globalStyles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Ionicons name="lock-closed-outline" size={60} color={colors.primary} />
          <Text style={styles.title}>¿Olvidaste tu contraseña?</Text>
          <Text style={styles.subtitle}>
            Ingresa tu correo y te enviaremos un enlace para recuperarla
          </Text>
        </View>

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

          <Button
            title={loading ? 'Enviando...' : 'Enviar enlace'}
            onPress={handleSubmit}
            loading={loading}
            disabled={loading}
          />

          <TouchableOpacity
            style={styles.backToLogin}
            onPress={() => navigation.navigate('Login')}
            disabled={loading}
          >
            <Text style={styles.backToLoginText}>Volver al inicio de sesión</Text>
          </TouchableOpacity>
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
  centerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 20,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  form: {
    width: '100%',
  },
  backToLogin: {
    alignSelf: 'center',
    marginTop: 20,
  },
  backToLoginText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 20,
    marginBottom: 10,
  },
  successText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 30,
  },
  emailText: {
    fontWeight: '600',
    color: colors.text,
  },
  backButton: {
    marginTop: 20,
  },
});

export default ForgotPasswordScreen;
