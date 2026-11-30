import { useCallback, useEffect, useMemo, useState } from 'react';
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
import QRCode from 'react-native-qrcode-svg';

import { Brand } from '@/constants/Brand';
import {
  obtenerMensajeError,
  obtenerMiUsuario,
  obtenerPreciosMembresia,
  obtenerPromosVigentes,
  registrarSocioCompleto,
  type MetodoPago,
  type PrecioMembresiaDto,
  type PromoDto,
  type RegistroSocioDto,
  type TipoMembresia,
} from '@/src/services/api';

const planes: { tipo: TipoMembresia; etiqueta: string }[] = [
  { tipo: 'mensual', etiqueta: 'Mensual' },
  { tipo: 'anual', etiqueta: 'Anual' },
  { tipo: 'familiar', etiqueta: 'Familiar' },
];

const metodos: { tipo: MetodoPago; etiqueta: string }[] = [
  { tipo: 'efectivo', etiqueta: 'Efectivo' },
  { tipo: 'credito', etiqueta: 'Crédito' },
  { tipo: 'debito', etiqueta: 'Débito' },
  { tipo: 'transferencia', etiqueta: 'Transferencia' },
];

export default function RegisterScreen() {
  const router = useRouter();
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [precios, setPrecios] = useState<PrecioMembresiaDto[]>([]);
  const [promos, setPromos] = useState<PromoDto[]>([]);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [telefono, setTelefono] = useState('');
  const [tipo, setTipo] = useState<TipoMembresia>('mensual');
  const [promoId, setPromoId] = useState<number | null>(null);
  const [metodo, setMetodo] = useState<MetodoPago>('efectivo');
  const [monto, setMonto] = useState('');
  const [registro, setRegistro] = useState<RegistroSocioDto | null>(null);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const usuario = await obtenerMiUsuario();
      if (usuario.rol === 'socio') {
        router.replace('/(tabs)/profile');
        return;
      }

      const [preciosActuales, promociones] = await Promise.all([
        obtenerPreciosMembresia(),
        obtenerPromosVigentes(),
      ]);

      setPrecios(preciosActuales);
      setPromos(promociones);
    } catch (requestError) {
      setError(obtenerMensajeError(requestError));
    } finally {
      setCargando(false);
    }
  }, [router]);

  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);

  const precioBase = precios.find((precio) => precio.tipo === tipo)?.monto;
  const promoSeleccionada = useMemo(
    () => promos.find((promo) => promo.id === promoId) ?? null,
    [promoId, promos],
  );

  useEffect(() => {
    if (precioBase === undefined) {
      return;
    }

    const descuento = promoSeleccionada?.descuento ?? 0;
    const montoSugerido = Math.max(0, precioBase * (1 - descuento / 100));
    setMonto(montoSugerido.toFixed(2));
  }, [precioBase, promoSeleccionada]);

  async function handleRegistrar() {
    setError(null);
    const correoNormalizado = correo.trim();
    const montoCobrado = Number(monto.replace(',', '.'));

    if (
      !nombre.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoNormalizado) ||
      contrasena.length < 8 ||
      !Number.isFinite(montoCobrado) ||
      montoCobrado <= 0
    ) {
      setError('Revisa el nombre, correo, contraseña (mínimo 8 caracteres) y monto cobrado.');
      return;
    }

    setGuardando(true);
    try {
      const respuesta = await registrarSocioCompleto({
        nombre: nombre.trim(),
        correo: correoNormalizado,
        contrasena,
        telefono: telefono.trim() || null,
        tipo,
        promoId,
        monto: montoCobrado,
        metodo,
      });
      setRegistro(respuesta);
    } catch (requestError) {
      setError(obtenerMensajeError(requestError));
    } finally {
      setGuardando(false);
    }
  }

  function limpiarFormulario() {
    setRegistro(null);
    setNombre('');
    setCorreo('');
    setContrasena('');
    setTelefono('');
    setTipo('mensual');
    setPromoId(null);
    setMetodo('efectivo');
    setError(null);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹  Perfil</Text>
        </Pressable>
        <Text style={styles.brand}>LYNX GYM</Text>
        <Text style={styles.title}>Registrar socio</Text>
        <Text style={styles.subtitle}>Crea la cuenta y registra su membresía y pago.</Text>

        {cargando ? (
          <View style={styles.messageCard}>
            <ActivityIndicator color={Brand.burgundy} />
            <Text style={styles.messageText}>Cargando precios y promociones...</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorCard}>
            <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>
            {precios.length === 0 ? (
              <Pressable onPress={() => void cargarDatos()} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Reintentar</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {registro ? (
          <View style={styles.successCard}>
            <Text style={styles.successTitle}>Socio registrado</Text>
            <Text style={styles.successText}>
              {registro.usuario.nombre} · {registro.usuario.correo}
            </Text>
            <Text style={styles.successText}>
              Plan {registro.membresia.tipo} · ${registro.montoCobrado.toFixed(2)} ·{' '}
              {metodos.find((item) => item.tipo === registro.metodo)?.etiqueta}
            </Text>
            <View style={styles.qrContainer}>
              <QRCode
                backgroundColor={Brand.white}
                color={Brand.background}
                ecl="H"
                quietZone={8}
                size={176}
                value={registro.membresia.codigoQr}
              />
            </View>
            <Text style={styles.successText}>Código QR: {registro.membresia.codigoQr}</Text>
            <Pressable onPress={limpiarFormulario} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Registrar otro socio</Text>
            </Pressable>
            <Pressable
              onPress={() => router.replace('/(tabs)/profile')}
              style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Volver al perfil</Text>
            </Pressable>
          </View>
        ) : null}

        {!cargando && !registro && precios.length > 0 ? (
          <View style={styles.form}>
            <Text style={styles.sectionTitle}>Datos del socio</Text>
            <Text style={styles.label}>Nombre completo</Text>
            <TextInput
              autoCapitalize="words"
              onChangeText={setNombre}
              placeholder="Nombre y apellidos"
              placeholderTextColor={Brand.muted}
              style={styles.input}
              value={nombre}
            />
            <Text style={styles.label}>Correo electrónico</Text>
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={setCorreo}
              placeholder="socio@correo.com"
              placeholderTextColor={Brand.muted}
              style={styles.input}
              value={correo}
            />
            <Text style={styles.label}>Contraseña</Text>
            <TextInput
              autoCapitalize="none"
              onChangeText={setContrasena}
              placeholder="Mínimo 8 caracteres"
              placeholderTextColor={Brand.muted}
              secureTextEntry
              style={styles.input}
              value={contrasena}
            />
            <Text style={styles.label}>Teléfono (opcional)</Text>
            <TextInput
              keyboardType="phone-pad"
              onChangeText={setTelefono}
              placeholder="Número de teléfono"
              placeholderTextColor={Brand.muted}
              style={styles.input}
              value={telefono}
            />

            <Text style={styles.sectionTitle}>Membresía</Text>
            <Text style={styles.label}>Tipo de plan</Text>
            <View style={styles.choices}>
              {planes.map((plan) => (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected: tipo === plan.tipo }}
                  key={plan.tipo}
                  onPress={() => setTipo(plan.tipo)}
                  style={[styles.choice, tipo === plan.tipo ? styles.choiceSelected : null]}>
                  <Text style={[styles.choiceText, tipo === plan.tipo ? styles.choiceTextSelected : null]}>
                    {plan.etiqueta}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.helperText}>
              Precio base: ${precioBase?.toFixed(2) ?? '—'}
              {tipo === 'familiar' ? ' / mes' : tipo === 'mensual' ? ' / mes' : ' / año'}
            </Text>

            <Text style={styles.label}>Promoción</Text>
            <View style={styles.choices}>
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: promoId === null }}
                onPress={() => setPromoId(null)}
                style={[styles.choice, promoId === null ? styles.choiceSelected : null]}>
                <Text style={[styles.choiceText, promoId === null ? styles.choiceTextSelected : null]}>
                  Sin promo
                </Text>
              </Pressable>
              {promos.map((promo) => (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected: promoId === promo.id }}
                  key={promo.id}
                  onPress={() => setPromoId(promo.id)}
                  style={[styles.choice, promoId === promo.id ? styles.choiceSelected : null]}>
                  <Text style={[styles.choiceText, promoId === promo.id ? styles.choiceTextSelected : null]}>
                    {promo.titulo} · {promo.descuento}%
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Monto realmente cobrado</Text>
            <TextInput
              keyboardType="decimal-pad"
              onChangeText={setMonto}
              style={styles.input}
              value={monto}
            />
            <Text style={styles.helperText}>
              El precio sugerido incluye la promoción seleccionada. Puedes corregirlo al monto cobrado en caja.
            </Text>

            <Text style={styles.sectionTitle}>Método de pago (solo registro)</Text>
            <View style={styles.choices}>
              {metodos.map((opcion) => (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected: metodo === opcion.tipo }}
                  key={opcion.tipo}
                  onPress={() => setMetodo(opcion.tipo)}
                  style={[styles.choice, metodo === opcion.tipo ? styles.choiceSelected : null]}>
                  <Text style={[styles.choiceText, metodo === opcion.tipo ? styles.choiceTextSelected : null]}>
                    {opcion.etiqueta}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={guardando}
              onPress={() => void handleRegistrar()}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && !guardando ? styles.primaryButtonPressed : null,
                guardando ? styles.disabled : null,
              ]}>
              {guardando ? (
                <ActivityIndicator color={Brand.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Registrar socio</Text>
              )}
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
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
    marginBottom: 6,
  },
  form: {
    gap: 8,
  },
  sectionTitle: {
    color: Brand.text,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    marginTop: 12,
    marginBottom: 4,
  },
  label: {
    color: Brand.text,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    marginTop: 5,
  },
  input: {
    backgroundColor: 'rgba(132,52,53,0.29)',
    borderColor: Brand.red,
    borderRadius: 12,
    borderWidth: 1,
    color: Brand.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    minHeight: 52,
    paddingHorizontal: 15,
  },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choice: {
    borderColor: Brand.red,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  choiceSelected: {
    backgroundColor: Brand.deepRed,
    borderColor: Brand.burgundy,
  },
  choiceText: {
    color: Brand.muted,
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
  },
  choiceTextSelected: {
    color: Brand.text,
  },
  helperText: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    lineHeight: 15,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: Brand.primaryAction,
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 54,
    marginTop: 12,
  },
  primaryButtonPressed: {
    backgroundColor: Brand.red,
  },
  primaryButtonText: {
    color: Brand.white,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  secondaryButton: {
    alignItems: 'center',
    alignSelf: 'stretch',
    borderColor: Brand.burgundy,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 46,
    marginTop: 8,
  },
  secondaryButtonText: {
    color: Brand.burgundy,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  disabled: {
    opacity: 0.6,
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
  successCard: {
    backgroundColor: Brand.deepRed,
    borderRadius: 14,
    gap: 10,
    padding: 18,
  },
  successTitle: {
    color: Brand.gold,
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
  },
  successText: {
    color: Brand.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 18,
  },
  qrContainer: {
    alignSelf: 'center',
    backgroundColor: Brand.white,
    borderRadius: 12,
    padding: 10,
    marginVertical: 8,
  },
});
