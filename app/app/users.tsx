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

import { Brand } from '@/constants/Brand';
import {
  obtenerMensajeError,
  obtenerSociosResumen,
  type SocioResumenDto,
} from '@/src/services/api';

export default function UsersScreen() {
  const router = useRouter();
  const [socios, setSocios] = useState<SocioResumenDto[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setSocios(await obtenerSociosResumen());
    } catch (err) {
      setError(obtenerMensajeError(err));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return socios;
    return socios.filter(
      (s) =>
        s.nombre.toLowerCase().includes(q) ||
        s.correo.toLowerCase().includes(q),
    );
  }, [socios, busqueda]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>← Volver</Text>
          </Pressable>
          <Text style={styles.brand}>LYNX GYM</Text>
          <Text style={styles.title}>Socios</Text>
          <Text style={styles.subtitle}>Consulta membresías, pagos y accesos</Text>
        </View>

        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por nombre o correo..."
          placeholderTextColor={Brand.muted}
          value={busqueda}
          onChangeText={setBusqueda}
          autoCapitalize="none"
        />

        {cargando ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Brand.burgundy} />
          </View>
        ) : error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={cargar}>
              <Text style={styles.retryText}>Reintentar</Text>
            </Pressable>
          </View>
        ) : filtrados.length === 0 ? (
          <Text style={styles.emptyText}>No se encontraron socios.</Text>
        ) : (
          filtrados.map((socio) => (
            <Pressable
              key={socio.id}
              style={styles.card}
              onPress={() =>
                router.push({
                  pathname: '/member-detail' as never,
                  params: { id: String(socio.id) },
                } as never)
              }
            >
              <View style={styles.cardRow}>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>{socio.nombre}</Text>
                  <Text style={styles.cardEmail}>{socio.correo}</Text>
                </View>
                <View
                  style={[
                    styles.badge,
                    socio.estadoMembresia === 'activa'
                      ? styles.badgeActive
                      : styles.badgeInactive,
                  ]}
                >
                  <Text style={styles.badgeText}>
                    {socio.estadoMembresia ?? 'sin plan'}
                  </Text>
                </View>
              </View>
              {socio.tipoMembresia ? (
                <Text style={styles.cardMeta}>
                  Plan {socio.tipoMembresia}
                  {socio.fechaFin ? ` · Vence ${socio.fechaFin}` : ''}
                </Text>
              ) : null}
            </Pressable>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Brand.background },
  content: { padding: 20, gap: 14 },
  header: { gap: 4 },
  backButton: { alignSelf: 'flex-start', paddingVertical: 4 },
  backText: { color: Brand.burgundy, fontSize: 14, fontWeight: '600' },
  brand: { color: Brand.muted, fontSize: 12, letterSpacing: 1.5, fontWeight: '700' },
  title: { color: Brand.text, fontSize: 28, fontWeight: '700' },
  subtitle: { color: Brand.muted, fontSize: 14 },
  searchInput: {
    backgroundColor: Brand.card,
    color: Brand.text,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Brand.red,
  },
  centerBox: { paddingVertical: 40, alignItems: 'center' },
  errorBox: {
    backgroundColor: Brand.card,
    padding: 16,
    borderRadius: 12,
    gap: 10,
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
  emptyText: { color: Brand.muted, textAlign: 'center', marginTop: 24 },
  card: {
    backgroundColor: Brand.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Brand.red,
    gap: 6,
  },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  cardInfo: { flex: 1, gap: 2 },
  cardName: { color: Brand.text, fontSize: 16, fontWeight: '700' },
  cardEmail: { color: Brand.muted, fontSize: 13 },
  cardMeta: { color: Brand.muted, fontSize: 12, textTransform: 'capitalize' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeActive: { backgroundColor: '#143d25' },
  badgeInactive: { backgroundColor: '#3a1518' },
  badgeText: { color: Brand.text, fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
});
