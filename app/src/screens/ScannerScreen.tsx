import { CameraView, useCameraPermissions } from 'expo-camera';
import { useCallback, useEffect, useRef, useState } from 'react';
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

import { Brand } from '@/constants/Brand';
import {
  obtenerAforo,
  obtenerMensajeError,
  registrarCheckIn,
  registrarCheckOut,
} from '@/src/services/api';

type TipoAcceso = 'entrada' | 'salida';

export default function ScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [tipoAcceso, setTipoAcceso] = useState<TipoAcceso>('entrada');
  const [codigoManual, setCodigoManual] = useState('');
  const [aforo, setAforo] = useState<number | null>(null);
  const [cargandoAforo, setCargandoAforo] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [escaneoTerminado, setEscaneoTerminado] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorAforo, setErrorAforo] = useState<string | null>(null);
  const procesandoRef = useRef(false);

  const actualizarAforo = useCallback(async () => {
    setCargandoAforo(true);
    setErrorAforo(null);
    try {
      setAforo(await obtenerAforo());
    } catch (requestError) {
      setErrorAforo(obtenerMensajeError(requestError));
    } finally {
      setCargandoAforo(false);
    }
  }, []);

  useEffect(() => {
    void actualizarAforo();
  }, [actualizarAforo]);

  const registrarAcceso = useCallback(
    async (codigo: string) => {
      const codigoQr = codigo.trim();
      if (!codigoQr || procesandoRef.current || escaneoTerminado) {
        return;
      }

      procesandoRef.current = true;
      setProcesando(true);
      setError(null);
      setResultado(null);

      try {
        if (tipoAcceso === 'entrada') {
          await registrarCheckIn(codigoQr);
          setResultado('Entrada registrada. El socio puede pasar.');
        } else {
          await registrarCheckOut(codigoQr);
          setResultado('Salida registrada. Hasta pronto.');
        }

        setEscaneoTerminado(true);
        setCodigoManual('');
        await actualizarAforo();
      } catch (requestError) {
        setError(obtenerMensajeError(requestError));
        setEscaneoTerminado(true);
      } finally {
        setProcesando(false);
      }
    },
    [actualizarAforo, escaneoTerminado, tipoAcceso],
  );

  function prepararSiguienteEscaneo() {
    procesandoRef.current = false;
    setEscaneoTerminado(false);
    setResultado(null);
    setError(null);
  }

  function cambiarTipoAcceso(tipo: TipoAcceso) {
    setTipoAcceso(tipo);
    prepararSiguienteEscaneo();
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>LYNX GYM · RECEPCIÓN</Text>
            <Text style={styles.title}>Escáner QR</Text>
          </View>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>TRABAJADOR</Text>
          </View>
        </View>
        <Text style={styles.subtitle}>Registra entradas y salidas de socios.</Text>

        <View style={styles.occupancyCard}>
          <View>
            <Text style={styles.eyebrow}>AFORO ACTUAL</Text>
            {cargandoAforo ? (
              <ActivityIndicator color={Brand.gold} style={styles.aforoLoader} />
            ) : errorAforo ? (
              <Text style={styles.aforoError}>No disponible</Text>
            ) : (
              <Text style={styles.aforoValue}>{aforo ?? 0}</Text>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={cargandoAforo}
            onPress={() => void actualizarAforo()}
            style={styles.refreshButton}>
            <Text style={styles.refreshText}>Actualizar</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Tipo de acceso</Text>
        <View style={styles.modeSelector}>
          {(['entrada', 'salida'] as const).map((tipo) => {
            const activo = tipoAcceso === tipo;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: activo }}
                key={tipo}
                onPress={() => cambiarTipoAcceso(tipo)}
                style={[styles.modeButton, activo ? styles.modeButtonActive : null]}>
                <Text style={[styles.modeText, activo ? styles.modeTextActive : null]}>
                  {tipo === 'entrada' ? 'Registrar entrada' : 'Registrar salida'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {permission?.granted ? (
          <View style={styles.cameraFrame}>
            {escaneoTerminado ? (
              <View style={styles.cameraMessage}>
                <Text style={styles.cameraMessageTitle}>
                  {procesando ? 'Registrando acceso…' : 'Escaneo pausado'}
                </Text>
                <Text style={styles.cameraMessageText}>
                  {procesando ? 'Espera un momento.' : 'Prepara el siguiente código QR.'}
                </Text>
              </View>
            ) : (
              <CameraView
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                facing="back"
                onBarcodeScanned={(scan) => void registrarAcceso(scan.data)}
                style={styles.camera}
              />
            )}
            {!escaneoTerminado ? (
              <View pointerEvents="none" style={styles.scanGuide}>
                <View style={styles.scanCornerTopLeft} />
                <View style={styles.scanCornerTopRight} />
                <View style={styles.scanCornerBottomLeft} />
                <View style={styles.scanCornerBottomRight} />
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.permissionCard}>
            <Text style={styles.permissionTitle}>Permite el acceso a la cámara</Text>
            <Text style={styles.permissionText}>
              La cámara se usa únicamente para leer el código QR de la membresía.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void requestPermission()}
              style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Activar cámara</Text>
            </Pressable>
          </View>
        )}

        <Text style={styles.cameraHint}>Centra el QR de la membresía en el recuadro.</Text>

        {procesando ? (
          <View style={styles.feedbackCard}>
            <ActivityIndicator color={Brand.gold} />
            <Text style={styles.feedbackText}>Validando y registrando acceso…</Text>
          </View>
        ) : null}
        {resultado ? (
          <View style={styles.successCard}>
            <Text style={styles.successTitle}>Acceso permitido</Text>
            <Text style={styles.feedbackText}>{resultado}</Text>
          </View>
        ) : null}
        {error ? (
          <View style={styles.errorCard}>
            <Text accessibilityRole="alert" style={styles.errorTitle}>
              No se pudo registrar
            </Text>
            <Text style={styles.feedbackText}>{error}</Text>
          </View>
        ) : null}
        {errorAforo ? (
          <Text style={styles.inlineError}>No se pudo actualizar el aforo: {errorAforo}</Text>
        ) : null}

        {escaneoTerminado ? (
          <Pressable
            accessibilityRole="button"
            onPress={prepararSiguienteEscaneo}
            style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Escanear siguiente socio</Text>
          </Pressable>
        ) : null}

        <View style={styles.manualCard}>
          <Text style={styles.manualTitle}>Ingresar código manualmente</Text>
          <View style={styles.manualRow}>
            <TextInput
              accessibilityLabel="Código QR de la membresía"
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!procesando && !escaneoTerminado}
              onChangeText={setCodigoManual}
              onSubmitEditing={() => void registrarAcceso(codigoManual)}
              placeholder="Código de membresía"
              placeholderTextColor={Brand.muted}
              returnKeyType="done"
              style={styles.input}
              value={codigoManual}
            />
            <Pressable
              accessibilityRole="button"
              disabled={procesando || escaneoTerminado || !codigoManual.trim()}
              onPress={() => void registrarAcceso(codigoManual)}
              style={[
                styles.manualButton,
                procesando || escaneoTerminado || !codigoManual.trim()
                  ? styles.disabledButton
                  : null,
              ]}>
              <Text style={styles.manualButtonText}>Enviar</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: Brand.background, flex: 1 },
  content: { flexGrow: 1, padding: 22, paddingBottom: 32 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  brand: { color: Brand.burgundy, fontFamily: 'Inter_700Bold', fontSize: 9, letterSpacing: 1.4 },
  title: { color: Brand.text, fontFamily: 'Inter_700Bold', fontSize: 26, marginTop: 7 },
  roleBadge: { backgroundColor: Brand.deepRed, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 8 },
  roleText: { color: Brand.gold, fontFamily: 'Inter_600SemiBold', fontSize: 8, letterSpacing: 0.6 },
  subtitle: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 7, marginBottom: 18 },
  occupancyCard: {
    alignItems: 'center',
    backgroundColor: Brand.card,
    borderColor: Brand.deepRed,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    padding: 15,
  },
  eyebrow: { color: Brand.muted, fontFamily: 'Inter_600SemiBold', fontSize: 9, letterSpacing: 1 },
  aforoLoader: { alignSelf: 'flex-start', marginTop: 10 },
  aforoValue: { color: Brand.gold, fontFamily: 'Inter_700Bold', fontSize: 27, marginTop: 4 },
  aforoError: { color: Brand.muted, fontFamily: 'Inter_500Medium', fontSize: 12, marginTop: 8 },
  refreshButton: { borderColor: Brand.burgundy, borderRadius: 8, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9 },
  refreshText: { color: Brand.text, fontFamily: 'Inter_500Medium', fontSize: 10 },
  sectionTitle: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 13, marginBottom: 9 },
  modeSelector: { flexDirection: 'row', gap: 9, marginBottom: 16 },
  modeButton: { alignItems: 'center', backgroundColor: Brand.card, borderRadius: 9, flex: 1, padding: 12 },
  modeButtonActive: { backgroundColor: Brand.primaryAction },
  modeText: { color: Brand.muted, fontFamily: 'Inter_500Medium', fontSize: 10 },
  modeTextActive: { color: Brand.text },
  cameraFrame: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#171b17',
    borderRadius: 16,
    height: 260,
    justifyContent: 'center',
    overflow: 'hidden',
    width: '100%',
  },
  camera: { height: '100%', width: '100%' },
  scanGuide: { height: 176, position: 'absolute', width: 176 },
  scanCornerTopLeft: { borderColor: Brand.gold, borderLeftWidth: 3, borderTopWidth: 3, borderTopLeftRadius: 12, height: 34, left: 0, position: 'absolute', top: 0, width: 34 },
  scanCornerTopRight: { borderColor: Brand.gold, borderRightWidth: 3, borderTopWidth: 3, borderTopRightRadius: 12, height: 34, position: 'absolute', right: 0, top: 0, width: 34 },
  scanCornerBottomLeft: { borderBottomColor: Brand.gold, borderBottomLeftRadius: 12, borderBottomWidth: 3, borderLeftColor: Brand.gold, borderLeftWidth: 3, bottom: 0, height: 34, left: 0, position: 'absolute', width: 34 },
  scanCornerBottomRight: { borderBottomColor: Brand.gold, borderBottomRightRadius: 12, borderBottomWidth: 3, borderRightColor: Brand.gold, borderRightWidth: 3, bottom: 0, height: 34, position: 'absolute', right: 0, width: 34 },
  cameraMessage: { alignItems: 'center', padding: 24 },
  cameraMessageTitle: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  cameraMessageText: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 8, textAlign: 'center' },
  permissionCard: { alignItems: 'center', backgroundColor: Brand.card, borderRadius: 14, padding: 19 },
  permissionTitle: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  permissionText: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 17, marginTop: 8, textAlign: 'center' },
  primaryButton: { alignItems: 'center', alignSelf: 'stretch', backgroundColor: Brand.primaryAction, borderRadius: 9, marginTop: 14, padding: 13 },
  primaryButtonText: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  cameraHint: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 10, marginTop: 10, textAlign: 'center' },
  feedbackCard: { alignItems: 'center', backgroundColor: Brand.card, borderRadius: 10, flexDirection: 'row', gap: 10, marginTop: 13, padding: 14 },
  feedbackText: { color: Brand.text, flex: 1, fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 17 },
  successCard: { backgroundColor: '#12351f', borderColor: '#377c4d', borderRadius: 10, borderWidth: 1, marginTop: 13, padding: 14 },
  successTitle: { color: '#b8f5c5', fontFamily: 'Inter_600SemiBold', fontSize: 13, marginBottom: 5 },
  errorCard: { backgroundColor: Brand.deepRed, borderColor: Brand.red, borderRadius: 10, borderWidth: 1, marginTop: 13, padding: 14 },
  errorTitle: { color: '#ffb4b4', fontFamily: 'Inter_600SemiBold', fontSize: 13, marginBottom: 5 },
  inlineError: { color: '#ffb4b4', fontFamily: 'Inter_400Regular', fontSize: 10, lineHeight: 15, marginTop: 10 },
  manualCard: { backgroundColor: Brand.card, borderRadius: 12, marginTop: 18, padding: 14 },
  manualTitle: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 12, marginBottom: 10 },
  manualRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  input: { backgroundColor: Brand.background, borderColor: '#30352f', borderRadius: 8, borderWidth: 1, color: Brand.text, flex: 1, fontFamily: 'Inter_400Regular', fontSize: 12, minHeight: 42, paddingHorizontal: 11 },
  manualButton: { alignItems: 'center', backgroundColor: Brand.burgundy, borderRadius: 8, justifyContent: 'center', minHeight: 42, paddingHorizontal: 14 },
  manualButtonText: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 10 },
  disabledButton: { opacity: 0.45 },
});
