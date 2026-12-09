import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand } from '@/constants/Brand';
import {
  type MembresiaDto,
  obtenerAforo,
  obtenerMensajeError,
  obtenerMiMembresia,
  obtenerMiUsuario,
  type UsuarioDto,
} from '@/src/services/api';
import OwnerDashboardScreen from '@/src/screens/OwnerDashboardScreen';
import ScannerScreen from '@/src/screens/ScannerScreen';

export default function HomeScreen() {
  const [rol, setRol] = useState<UsuarioDto['rol'] | null>(null);
  const [errorRol, setErrorRol] = useState<string | null>(null);
  const [cargandoRol, setCargandoRol] = useState(true);

  const cargarRol = useCallback(async () => {
    setCargandoRol(true);
    setErrorRol(null);
    try {
      const usuario = await obtenerMiUsuario();
      setRol(usuario.rol);
    } catch (requestError) {
      setErrorRol(obtenerMensajeError(requestError));
    } finally {
      setCargandoRol(false);
    }
  }, []);

  useEffect(() => {
    void cargarRol();
  }, [cargarRol]);

  if (cargandoRol) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.roleState}>
          <ActivityIndicator color={Brand.gold} />
          <Text style={styles.roleStateText}>Cargando tu espacio...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (errorRol || !rol) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.roleState}>
          <Text style={styles.roleErrorTitle}>No pudimos validar tu sesión</Text>
          <Text style={styles.roleStateText}>
            {errorRol ?? 'No se encontró el rol de tu cuenta.'}
          </Text>
          <Pressable onPress={() => void cargarRol()} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Intentar de nuevo</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (rol === 'trabajador') {
    return <ScannerScreen />;
  }

  if (rol === 'administrador') {
    return <OwnerDashboardScreen />;
  }

  return <SocioMembershipScreen />;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function SocioMembershipScreen() {
  const [membresia, setMembresia] = useState<MembresiaDto | null>(null);
  const [aforo, setAforo] = useState<number | null>(null);
  const [errorMembresia, setErrorMembresia] = useState<string | null>(null);
  const [errorAforo, setErrorAforo] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setErrorMembresia(null);
    setErrorAforo(null);

    const [resultadoMembresia, resultadoAforo] = await Promise.allSettled([
      obtenerMiMembresia(),
      obtenerAforo(),
    ]);

    if (resultadoMembresia.status === 'fulfilled') {
      setMembresia(resultadoMembresia.value);
    } else {
      setErrorMembresia(obtenerMensajeError(resultadoMembresia.reason));
    }

    if (resultadoAforo.status === 'fulfilled') {
      setAforo(resultadoAforo.value);
    } else {
      setErrorAforo(obtenerMensajeError(resultadoAforo.reason));
    }

    setCargando(false);
  }, []);

  const actualizarAforo = useCallback(async () => {
    try {
      setAforo(await obtenerAforo());
      setErrorAforo(null);
    } catch (requestError) {
      setErrorAforo(obtenerMensajeError(requestError));
    }
  }, []);

  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);

  useFocusEffect(
    useCallback(() => {
      void actualizarAforo();
      const intervalId = setInterval(() => {
        void actualizarAforo();
      }, 15000);

      return () => clearInterval(intervalId);
    }, [actualizarAforo]),
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>LYNX GYM</Text>
            <Text style={styles.greeting}>Mi Membresía</Text>
          </View>
          <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>SOCIO</Text>
          </View>
        </View>

        <Text style={styles.intro}>Tu acceso al entrenamiento, siempre contigo.</Text>

        {cargando && !membresia ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={Brand.burgundy} size="large" />
            <Text style={styles.loadingText}>Cargando tu membresía...</Text>
          </View>
        ) : null}

        {errorMembresia ? (
          <View style={styles.messageCard}>
            <Text style={styles.messageTitle}>No pudimos cargar tu membresía</Text>
            <Text style={styles.messageText}>{errorMembresia}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void cargarDatos()}
              style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Intentar de nuevo</Text>
            </Pressable>
          </View>
        ) : null}

        {membresia ? (
          <View style={styles.membershipCard}>
            <View style={styles.membershipTop}>
              <View>
                <Text style={styles.cardEyebrow}>MEMBRESÍA {membresia.estado.toUpperCase()}</Text>
                <Text style={styles.plan}>{membresia.tipo}</Text>
              </View>
              <View
                style={[
                  styles.statePill,
                  membresia.estado !== 'activa' ? styles.inactivePill : null,
                ]}>
                <Text style={styles.stateText}>{membresia.estado.toUpperCase()}</Text>
              </View>
            </View>

            <View style={styles.qrContainer}>
              {membresia.codigoQr.trim() ? (
                <QRCode
                  backgroundColor={Brand.white}
                  color={Brand.background}
                  ecl="H"
                  quietZone={10}
                  size={184}
                  value={membresia.codigoQr}
                />
              ) : (
                <Text style={styles.qrUnavailable}>Código QR no disponible.</Text>
              )}
            </View>
            {membresia.codigoQr.trim() ? (
              <Text selectable style={styles.qrCodeText}>{membresia.codigoQr}</Text>
            ) : null}
            <Text style={styles.qrHint}>Presenta este código en recepción</Text>

            <View style={styles.cardDivider} />
            <View style={styles.detailsRow}>
              <View>
                <Text style={styles.detailLabel}>VIGENCIA</Text>
                <Text style={styles.detailValue}>{formatDate(membresia.fechaFin)}</Text>
              </View>
              <View style={styles.daysContainer}>
                <Text style={styles.detailLabel}>DÍAS RESTANTES</Text>
                <Text style={styles.daysValue}>{membresia.diasRestantes}</Text>
              </View>
            </View>
            {membresia.promoTitulo ? (
              <Text style={styles.promoLabel}>Promoción: {membresia.promoTitulo}</Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.aforoCard}>
          <View style={styles.aforoHeader}>
            <Text style={styles.cardEyebrow}>AFORO EN VIVO</Text>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>AHORA</Text>
            </View>
          </View>
          {aforo === null ? (
            <Text style={styles.aforoError}>
              {errorAforo ?? (cargando ? 'Consultando aforo...' : 'Aforo no disponible.')}
            </Text>
          ) : (
            <View style={styles.aforoValueRow}>
              <Text style={styles.aforoValue}>{aforo}</Text>
              <Text style={styles.aforoCaption}>socios dentro del gimnasio</Text>
            </View>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => void cargarDatos()}
          style={({ pressed }) => [styles.refreshButton, pressed ? styles.pressed : null]}>
          <Text style={styles.refreshText}>
            {cargando && membresia ? 'Actualizando...' : 'Actualizar información'}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 28,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  brand: {
    color: Brand.burgundy,
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: 1.8,
  },
  greeting: {
    color: Brand.text,
    fontFamily: 'Inter_700Bold',
    fontSize: 25,
    letterSpacing: -0.5,
    marginTop: 8,
  },
  statusBadge: {
    alignItems: 'center',
    backgroundColor: Brand.deepRed,
    borderRadius: 20,
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  statusDot: {
    backgroundColor: Brand.gold,
    borderRadius: 4,
    height: 7,
    width: 7,
  },
  statusText: {
    color: Brand.gold,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9,
    letterSpacing: 0.8,
  },
  intro: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    marginTop: 9,
    marginBottom: 19,
  },
  loadingCard: {
    alignItems: 'center',
    backgroundColor: Brand.card,
    borderRadius: 14,
    justifyContent: 'center',
    minHeight: 300,
    padding: 24,
  },
  loadingText: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    marginTop: 14,
  },
  membershipCard: {
    backgroundColor: Brand.deepRed,
    borderRadius: 16,
    padding: 18,
  },
  membershipTop: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardEyebrow: {
    color: Brand.muted,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9,
    letterSpacing: 1.2,
  },
  plan: {
    color: Brand.text,
    fontFamily: 'Inter_700Bold',
    fontSize: 19,
    marginTop: 7,
    textTransform: 'capitalize',
  },
  statePill: {
    backgroundColor: Brand.deepRed,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  inactivePill: {
    backgroundColor: 'rgba(124,8,10,0.3)',
  },
  stateText: {
    color: Brand.gold,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 8,
    letterSpacing: 0.6,
  },
  qrContainer: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: Brand.white,
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: 18,
    minHeight: 204,
    minWidth: 204,
    padding: 10,
  },
  qrUnavailable: {
    color: Brand.background,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    padding: 20,
    textAlign: 'center',
  },
  qrCodeText: {
    color: Brand.text,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    letterSpacing: 1,
    marginTop: 12,
    textAlign: 'center',
  },
  qrHint: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    marginTop: 6,
    textAlign: 'center',
  },
  cardDivider: {
    backgroundColor: 'rgba(242,244,238,0.12)',
    height: 1,
    marginVertical: 17,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailLabel: {
    color: Brand.muted,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 8,
    letterSpacing: 0.9,
  },
  detailValue: {
    color: Brand.text,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    marginTop: 7,
  },
  daysContainer: {
    alignItems: 'flex-end',
  },
  daysValue: {
    color: Brand.burgundy,
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    marginTop: 2,
  },
  promoLabel: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    marginTop: 14,
  },
  aforoCard: {
    backgroundColor: Brand.deepRed,
    borderRadius: 14,
    marginTop: 14,
    padding: 16,
  },
  aforoHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  liveBadge: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  liveDot: {
    backgroundColor: Brand.gold,
    borderRadius: 3,
    height: 6,
    width: 6,
  },
  liveText: {
    color: Brand.gold,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 8,
    letterSpacing: 0.8,
  },
  aforoValueRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 9,
    marginTop: 11,
  },
  aforoValue: {
    color: Brand.text,
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
  },
  aforoCaption: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
  },
  aforoError: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 10,
  },
  messageCard: {
    backgroundColor: Brand.card,
    borderRadius: 14,
    padding: 18,
  },
  messageTitle: {
    color: Brand.text,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  messageText: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },
  secondaryButton: {
    alignSelf: 'flex-start',
    borderColor: Brand.burgundy,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  secondaryButtonText: {
    color: Brand.burgundy,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
  refreshButton: {
    alignItems: 'center',
    paddingVertical: 17,
  },
  refreshText: {
    color: Brand.muted,
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
  },
  pressed: {
    opacity: 0.7,
  },
  roleState: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 26,
  },
  roleStateText: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
    textAlign: 'center',
  },
  roleErrorTitle: {
    color: Brand.text,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    textAlign: 'center',
  },
});
