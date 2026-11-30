import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Brand } from '@/constants/Brand';
import { iniciarSesion, obtenerMensajeError } from '@/src/services/api';

export default function LoginScreen() {
  const router = useRouter();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [modalRecuperacion, setModalRecuperacion] = useState(false);

  async function handleLogin() {
    const email = correo.trim();

    if (!email || !contrasena) {
      setError('Ingresa tu correo y contraseña para continuar.');
      return;
    }

    setError(null);
    setEnviando(true);

    try {
      await iniciarSesion({ correo: email, contrasena });
      router.replace('/(tabs)');
    } catch (loginError) {
      setError(obtenerMensajeError(loginError));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <View style={styles.brandMark} />
            <Text style={styles.brandName}>LYNX GYM</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.eyebrow}>ACCESO · SOCIOS</Text>
            <Text style={styles.title}>Bienvenido</Text>
            <Text style={styles.subtitle}>Entra a tu cuenta para continuar.</Text>

            <Text style={styles.label}>Correo electrónico</Text>
            <TextInput
              accessibilityLabel="Correo electrónico"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              onChangeText={setCorreo}
              placeholder="tu@correo.com"
              placeholderTextColor={Brand.muted}
              style={styles.input}
              textContentType="emailAddress"
              value={correo}
            />

            <View style={styles.passwordHeading}>
              <Text style={styles.label}>Contraseña</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setModalRecuperacion(true)}>
                <Text style={styles.forgotPassword}>¿Olvidaste tu contraseña?</Text>
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel="Contraseña"
              autoCapitalize="none"
              autoComplete="password"
              onChangeText={setContrasena}
              onSubmitEditing={handleLogin}
              placeholder="Ingresa tu contraseña"
              placeholderTextColor={Brand.muted}
              secureTextEntry
              style={styles.input}
              textContentType="password"
              value={contrasena}
            />

            {error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={enviando}
              onPress={handleLogin}
              style={({ pressed }) => [
                styles.loginButton,
                pressed && !enviando ? styles.buttonPressed : null,
                enviando ? styles.buttonDisabled : null,
              ]}>
              {enviando ? (
                <ActivityIndicator color={Brand.text} />
              ) : (
                <Text style={styles.loginButtonText}>Iniciar Sesión</Text>
              )}
            </Pressable>
          </View>

          <Text style={styles.footer}>GESTIÓN SIMPLE. ENTRENAMIENTO EXTRAORDINARIO.</Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        animationType="fade"
        onRequestClose={() => setModalRecuperacion(false)}
        transparent
        visible={modalRecuperacion}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>¿Olvidaste tu contraseña?</Text>
            <Text style={styles.modalMessage}>
              Consulta en recepción para recuperar tu acceso.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setModalRecuperacion(false)}
              style={styles.modalButton}>
              <Text style={styles.loginButtonText}>Entendido</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingTop: 34,
    paddingBottom: 24,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandMark: {
    width: 9,
    height: 9,
    borderRadius: 2,
    backgroundColor: Brand.burgundy,
  },
  brandName: {
    color: Brand.text,
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    letterSpacing: 1.6,
  },
  form: {
    width: '100%',
    maxWidth: 390,
    alignSelf: 'center',
    marginVertical: 52,
  },
  eyebrow: {
    color: Brand.burgundy,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    letterSpacing: 1.7,
    marginBottom: 14,
  },
  title: {
    color: Brand.text,
    fontFamily: 'Inter_700Bold',
    fontSize: 30,
    letterSpacing: -0.8,
  },
  subtitle: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 34,
  },
  label: {
    color: Brand.text,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    marginBottom: 9,
  },
  input: {
    backgroundColor: Brand.card,
    borderColor: Brand.card,
    borderRadius: 10,
    borderWidth: 1,
    color: Brand.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    minHeight: 52,
    paddingHorizontal: 16,
    marginBottom: 22,
  },
  passwordHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  forgotPassword: {
    color: Brand.burgundy,
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    marginBottom: 9,
  },
  error: {
    color: '#ff8b8b',
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 18,
    marginTop: -8,
    marginBottom: 16,
  },
  loginButton: {
    alignItems: 'center',
    backgroundColor: Brand.primaryAction,
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 54,
    marginTop: 8,
  },
  buttonPressed: {
    backgroundColor: Brand.red,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  loginButtonText: {
    color: Brand.text,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  footer: {
    color: Brand.muted,
    fontFamily: 'Inter_500Medium',
    fontSize: 9,
    letterSpacing: 1.3,
    textAlign: 'center',
    lineHeight: 16,
  },
  modalBackdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.72)',
    flex: 1,
    justifyContent: 'center',
    padding: 28,
  },
  modalCard: {
    backgroundColor: Brand.card,
    borderRadius: 14,
    maxWidth: 360,
    padding: 24,
    width: '100%',
  },
  modalTitle: {
    color: Brand.text,
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
  },
  modalMessage: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 12,
    marginBottom: 22,
  },
  modalButton: {
    alignItems: 'center',
    backgroundColor: Brand.primaryAction,
    borderRadius: 9,
    justifyContent: 'center',
    minHeight: 48,
  },
});
