import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Brand } from '@/constants/Brand';
import {
  actualizarPreciosMembresia,
  obtenerMensajeError,
  obtenerMiUsuario,
  obtenerPreciosMembresia,
  type PrecioMembresiaDto,
  type TipoMembresia,
} from '@/src/services/api';

const planes: { tipo: TipoMembresia; etiqueta: string; periodo: string }[] = [
  { tipo: 'mensual', etiqueta: 'Plan mensual', periodo: 'Por mes' },
  { tipo: 'anual', etiqueta: 'Plan anual', periodo: 'Por año' },
  { tipo: 'familiar', etiqueta: 'Plan familiar', periodo: 'Por mes' },
];

export default function PricesScreen() {
  const router = useRouter();
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<string | null>(null);
  const [precios, setPrecios] = useState<Record<TipoMembresia, string>>({
    mensual: '',
    anual: '',
    familiar: '',
  });

  const cargarPrecios = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const usuario = await obtenerMiUsuario();
      if (usuario.rol !== 'administrador') {
        router.replace('/(tabs)/profile');
        return;
      }

      const actuales = await obtenerPreciosMembresia();
      setPrecios({
        mensual: obtenerMonto(actuales, 'mensual'),
        anual: obtenerMonto(actuales, 'anual'),
        familiar: obtenerMonto(actuales, 'familiar'),
      });
    } catch (requestError) {
      setError(obtenerMensajeError(requestError));
    } finally {
      setCargando(false);
    }
  }, [router]);

  useEffect(() => {
    void cargarPrecios();
  }, [cargarPrecios]);

  async function handleGuardar() {
    setError(null);
    setConfirmacion(null);

    const preciosActualizados = planes.map(({ tipo }) => ({
      tipo,
      monto: Number(precios[tipo].replace(',', '.')),
    }));

    if (
      preciosActualizados.some(
        (precio) =>
          !Number.isFinite(precio.monto) ||
          precio.monto <= 0 ||
          precio.monto > 99999999.99 ||
          Math.round(precio.monto * 100) / 100 !== precio.monto,
      )
    ) {
      setError('Cada precio debe ser mayor que cero y tener como máximo dos decimales.');
      return;
    }

    setGuardando(true);
    try {
      const guardados = await actualizarPreciosMembresia(preciosActualizados);
      setPrecios({
        mensual: obtenerMonto(guardados, 'mensual'),
        anual: obtenerMonto(guardados, 'anual'),
        familiar: obtenerMonto(guardados, 'familiar'),
      });
      setConfirmacion('Los precios base se actualizaron correctamente.');
    } catch (requestError) {
      setError(obtenerMensajeError(requestError));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹  Perfil</Text>
        </Pressable>
        <Text style={styles.brand}>LYNX GYM</Text>
        <Text style={styles.title}>Precios de membresía</Text>
        <Text style={styles.subtitle}>
          Actualiza los precios base. El monto cobrado se registra por separado en cada pago.
        </Text>

        {cargando ? (
          <View style={styles.messageCard}>
            <ActivityIndicator color={Brand.burgundy} />
            <Text style={styles.messageText}>Cargando precios...</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorCard}>
            <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>
            {precios.mensual === '' ? (
              <Pressable onPress={() => void cargarPrecios()} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Reintentar</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {confirmacion ? (
          <Text accessibilityRole="alert" style={styles.successText}>{confirmacion}</Text>
        ) : null}

        {!cargando ? (
          <View style={styles.form}>
            {planes.map((plan) => (
              <View key={plan.tipo} style={styles.priceCard}>
                <View style={styles.priceHeading}>
                  <Text style={styles.planTitle}>{plan.etiqueta}</Text>
                  <Text style={styles.period}>{plan.periodo}</Text>
                </View>
                <View style={styles.amountRow}>
                  <Text style={styles.currency}>$</Text>
                  <TextInput
                    accessibilityLabel={`Precio ${plan.etiqueta}`}
                    editable={!guardando}
                    keyboardType="decimal-pad"
                    onChangeText={(value) => {
                      setPrecios((actuales) => ({ ...actuales, [plan.tipo]: value }));
                      setConfirmacion(null);
                    }}
                    style={styles.input}
                    value={precios[plan.tipo]}
                  />
                </View>
              </View>
            ))}

            <Text style={styles.helperText}>
              Los nuevos precios se usarán como sugerencia en los siguientes registros; los pagos
              anteriores conservarán su monto histórico.
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={guardando || cargando}
              onPress={() => void handleGuardar()}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && !guardando ? styles.primaryButtonPressed : null,
                guardando ? styles.disabled : null,
              ]}>
              {guardando ? (
                <ActivityIndicator color={Brand.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Guardar precios</Text>
              )}
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function obtenerMonto(precios: PrecioMembresiaDto[], tipo: TipoMembresia): string {
  const precio = precios.find((item) => item.tipo === tipo);
  return precio ? precio.monto.toFixed(2) : '';
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: Brand.background,
    flex: 1,
  },
  content: {
    flexGrow: 1,
    gap: 12,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 30,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 5,
  },
  backText: {
    color: Brand.burgundy,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  brand: {
    color: Brand.burgundy,
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: 1.8,
  },
  title: {
    color: Brand.text,
    fontFamily: 'Inter_700Bold',
    fontSize: 27,
    marginTop: 2,
  },
  subtitle: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 8,
  },
  form: {
    gap: 13,
  },
  priceCard: {
    backgroundColor: Brand.deepRed,
    borderRadius: 14,
    gap: 13,
    padding: 17,
  },
  priceHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  planTitle: {
    color: Brand.text,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  period: {
    color: Brand.gold,
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
  },
  amountRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  currency: {
    color: Brand.gold,
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
  },
  input: {
    backgroundColor: 'rgba(132,52,53,0.29)',
    borderColor: Brand.red,
    borderRadius: 10,
    borderWidth: 1,
    color: Brand.text,
    flex: 1,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  helperText: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 2,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: Brand.primaryAction,
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 54,
    marginTop: 6,
  },
  primaryButtonPressed: {
    backgroundColor: Brand.red,
  },
  primaryButtonText: {
    color: Brand.white,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  disabled: {
    opacity: 0.6,
  },
  messageCard: {
    alignItems: 'center',
    backgroundColor: Brand.card,
    borderRadius: 12,
    gap: 12,
    justifyContent: 'center',
    minHeight: 130,
    padding: 16,
  },
  messageText: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
  },
  errorCard: {
    backgroundColor: Brand.card,
    borderRadius: 12,
    padding: 14,
  },
  errorText: {
    color: '#ff8b8b',
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 18,
  },
  successText: {
    color: Brand.gold,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
  secondaryButton: {
    alignItems: 'center',
    borderColor: Brand.burgundy,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    marginTop: 10,
  },
  secondaryButtonText: {
    color: Brand.burgundy,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
});
