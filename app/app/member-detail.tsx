import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Brand } from '@/constants/Brand';
import {
  obtenerDetalleSocio,
  obtenerMensajeError,
  type SocioDetalleDto,
} from '@/src/services/api';

export default function MemberDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [detalle, setDetalle] = useState<SocioDetalleDto | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    const socioId = Number(id);
    if (!socioId) {
      setError('ID de socio inválido.');
      setCargando(false);
      return;
    }

    setCargando(true);
    setError(null);
    try {
      setDetalle(await obtenerDetalleSocio(socioId));
    } catch (err) {
      setError(obtenerMensajeError(err));
    } finally {
      setCargando(false);
    }
  }, [id]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Volver</Text>
        </Pressable>

        {cargando ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Brand.burgundy} />
          </View>
        ) : error || !detalle ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error ?? 'No se encontró el socio.'}</Text>
            <Pressable style={styles.retryButton} onPress={cargar}>
              <Text style={styles.retryText}>Reintentar</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.header}>
              <Text style={styles.brand}>DETALLE DE SOCIO</Text>
              <Text style={styles.title}>{detalle.usuario.nombre}</Text>
              <Text style={styles.subtitle}>{detalle.usuario.correo}</Text>
              {detalle.usuario.telefono ? (
                <Text style={styles.subtitle}>Tel: {detalle.usuario.telefono}</Text>
              ) : null}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Membresía</Text>
              {detalle.membresia ? (
                <>
                  <Text style={styles.rowText}>Plan: {detalle.membresia.tipo}</Text>
                  <Text style={styles.rowText}>Estado: {detalle.membresia.estado}</Text>
                  <Text style={styles.rowText}>
                    Promo: {detalle.membresia.promoTitulo ?? 'Sin promo'}
                  </Text>
                  <Text style={styles.rowText}>
                    Vigencia: {detalle.membresia.fechaInicio} → {detalle.membresia.fechaFin} (
                    {detalle.membresia.diasRestantes} días restantes)
                  </Text>
                  <Text style={styles.qrText}>QR: {detalle.membresia.codigoQr}</Text>
                </>
              ) : (
                <Text style={styles.mutedText}>Sin membresía asignada.</Text>
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Último pago</Text>
              {detalle.ultimoPago ? (
                <>
                  <Text style={styles.rowText}>
                    Monto: ${detalle.ultimoPago.monto.toFixed(2)} MXN
                  </Text>
                  <Text style={styles.rowText}>Método: {detalle.ultimoPago.metodo}</Text>
                  <Text style={styles.rowText}>Fecha: {detalle.ultimoPago.fechaPago}</Text>
                </>
              ) : (
                <Text style={styles.mutedText}>Sin pagos registrados.</Text>
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Últimos accesos</Text>
              {detalle.ultimosAccesos.length > 0 ? (
                detalle.ultimosAccesos.map((acc) => (
                  <View key={acc.id} style={styles.accessItem}>
                    <Text style={styles.rowText}>Entrada: {acc.fechaHoraEntrada}</Text>
                    <Text style={styles.mutedText}>
                      Salida: {acc.fechaHoraSalida ?? 'Dentro ahora'}
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={styles.mutedText}>Sin accesos registrados.</Text>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Brand.background },
  content: { padding: 20, gap: 14 },
  backButton: { alignSelf: 'flex-start', paddingVertical: 4 },
  backText: { color: Brand.burgundy, fontSize: 14, fontWeight: '600' },
  centerBox: { paddingVertical: 40, alignItems: 'center' },
  header: { gap: 4 },
  brand: { color: Brand.muted, fontSize: 12, letterSpacing: 1.5, fontWeight: '700' },
  title: { color: Brand.text, fontSize: 26, fontWeight: '700' },
  subtitle: { color: Brand.muted, fontSize: 14 },
  card: {
    backgroundColor: Brand.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Brand.red,
    gap: 8,
  },
  sectionTitle: { color: Brand.text, fontSize: 16, fontWeight: '700' },
  rowText: { color: Brand.text, fontSize: 14 },
  qrText: { color: Brand.muted, fontSize: 12, fontFamily: 'monospace' },
  mutedText: { color: Brand.muted, fontSize: 14 },
  accessItem: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Brand.red,
    gap: 2,
  },
  errorText: { color: Brand.burgundy, fontSize: 14 },
  retryButton: {
    alignSelf: 'flex-start',
    backgroundColor: Brand.primaryAction,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: { color: Brand.text, fontWeight: '600' },
});
