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

import { Brand } from '@/constants/Brand';
import {
  obtenerMensajeError,
  obtenerVentasResumen,
  type PeriodoVentas,
  type VentasResumenDto,
} from '@/src/services/api';

const periodos: { valor: PeriodoVentas; etiqueta: string }[] = [
  { valor: 'dia', etiqueta: 'Día' },
  { valor: 'semana', etiqueta: 'Semana' },
  { valor: 'mes', etiqueta: 'Mes' },
];

const moneda = new Intl.NumberFormat('es-MX', {
  currency: 'MXN',
  maximumFractionDigits: 2,
  style: 'currency',
});

export default function OwnerDashboardScreen() {
  const [periodo, setPeriodo] = useState<PeriodoVentas>('dia');
  const [resumen, setResumen] = useState<VentasResumenDto | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargarResumen = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setResumen(await obtenerVentasResumen(periodo));
    } catch (requestError) {
      setError(obtenerMensajeError(requestError));
    } finally {
      setCargando(false);
    }
  }, [periodo]);

  useEffect(() => {
    void cargarResumen();
  }, [cargarResumen]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand}>LYNX GYM · ADMINISTRACIÓN</Text>
        <View style={styles.heading}>
          <View>
            <Text style={styles.title}>Resumen</Text>
            <Text style={styles.subtitle}>Actividad y ventas del gimnasio.</Text>
          </View>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>DUEÑO</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Periodo de ventas</Text>
        <View style={styles.periodSelector}>
          {periodos.map((item) => {
            const activo = periodo === item.valor;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: activo }}
                key={item.valor}
                onPress={() => setPeriodo(item.valor)}
                style={[styles.periodButton, activo ? styles.periodButtonActive : null]}>
                <Text style={[styles.periodText, activo ? styles.periodTextActive : null]}>
                  {item.etiqueta}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {cargando ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={Brand.gold} size="large" />
            <Text style={styles.mutedText}>Consultando el resumen…</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>No pudimos cargar las ventas</Text>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void cargarResumen()}
              style={styles.retryButton}>
              <Text style={styles.retryText}>Intentar de nuevo</Text>
            </Pressable>
          </View>
        ) : null}

        {resumen ? (
          <>
            <View style={styles.salesCard}>
              <Text style={styles.eyebrow}>VENTAS · {periodos.find((item) => item.valor === periodo)?.etiqueta.toUpperCase()}</Text>
              <Text style={styles.salesAmount}>{moneda.format(resumen.total)}</Text>
              <Text style={styles.salesCaption}>Pagos registrados en el periodo</Text>
            </View>

            <Text style={styles.sectionTitle}>Operación actual</Text>
            <View style={styles.metricsRow}>
              <View style={styles.metricCard}>
                <Text style={styles.metricValue}>{resumen.membresiasActivas}</Text>
                <Text style={styles.metricLabel}>Membresías activas</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricValue}>{resumen.sociosDentro}</Text>
                <Text style={styles.metricLabel}>Socios dentro</Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={cargando}
              onPress={() => void cargarResumen()}
              style={styles.refreshButton}>
              <Text style={styles.refreshText}>
                {cargando ? 'Actualizando…' : 'Actualizar resumen'}
              </Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: Brand.background, flex: 1 },
  content: { flexGrow: 1, padding: 22, paddingBottom: 32 },
  brand: { color: Brand.burgundy, fontFamily: 'Inter_700Bold', fontSize: 9, letterSpacing: 1.4 },
  heading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  title: { color: Brand.text, fontFamily: 'Inter_700Bold', fontSize: 28 },
  subtitle: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 5 },
  roleBadge: { backgroundColor: Brand.deepRed, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 8 },
  roleText: { color: Brand.gold, fontFamily: 'Inter_600SemiBold', fontSize: 8, letterSpacing: 0.6 },
  sectionTitle: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 13, marginBottom: 10, marginTop: 23 },
  periodSelector: { backgroundColor: Brand.card, borderRadius: 10, flexDirection: 'row', padding: 4 },
  periodButton: { alignItems: 'center', borderRadius: 7, flex: 1, paddingVertical: 10 },
  periodButtonActive: { backgroundColor: Brand.primaryAction },
  periodText: { color: Brand.muted, fontFamily: 'Inter_500Medium', fontSize: 11 },
  periodTextActive: { color: Brand.text },
  loadingCard: { alignItems: 'center', backgroundColor: Brand.card, borderRadius: 14, marginTop: 18, minHeight: 180, justifyContent: 'center' },
  mutedText: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 12 },
  errorCard: { backgroundColor: Brand.deepRed, borderRadius: 12, marginTop: 18, padding: 16 },
  errorTitle: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  errorText: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 17, marginTop: 7 },
  retryButton: { alignSelf: 'flex-start', borderColor: Brand.burgundy, borderRadius: 7, borderWidth: 1, marginTop: 12, paddingHorizontal: 12, paddingVertical: 8 },
  retryText: { color: Brand.text, fontFamily: 'Inter_500Medium', fontSize: 10 },
  salesCard: { backgroundColor: Brand.deepRed, borderColor: Brand.red, borderRadius: 15, borderWidth: 1, marginTop: 18, padding: 18 },
  eyebrow: { color: Brand.muted, fontFamily: 'Inter_600SemiBold', fontSize: 9, letterSpacing: 1 },
  salesAmount: { color: Brand.gold, fontFamily: 'Inter_700Bold', fontSize: 33, letterSpacing: -0.8, marginTop: 13 },
  salesCaption: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 10, marginTop: 6 },
  metricsRow: { flexDirection: 'row', gap: 11 },
  metricCard: { backgroundColor: Brand.card, borderColor: '#292c28', borderRadius: 13, borderWidth: 1, flex: 1, minHeight: 118, justifyContent: 'center', padding: 15 },
  metricValue: { color: Brand.text, fontFamily: 'Inter_700Bold', fontSize: 27 },
  metricLabel: { color: Brand.muted, fontFamily: 'Inter_500Medium', fontSize: 10, lineHeight: 15, marginTop: 7 },
  refreshButton: { alignItems: 'center', paddingVertical: 19 },
  refreshText: { color: Brand.burgundy, fontFamily: 'Inter_600SemiBold', fontSize: 11 },
});
