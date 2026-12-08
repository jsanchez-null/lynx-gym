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
import { useRouter } from 'expo-router';

import { Brand } from '@/constants/Brand';
import {
  cerrarSesion,
  obtenerMensajeError,
  obtenerMiActividad,
  obtenerMiMembresia,
  obtenerMiUsuario,
  type ActividadSocioDto,
  type MembresiaDto,
  type UsuarioDto,
} from '@/src/services/api';

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
  });
}

function formatDuration(minutes: number | null): string {
  if (minutes === null) {
    return 'En curso';
  }
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  return hours > 0 ? `${hours} h ${rest} min` : `${rest} min`;
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString('es-MX', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function PerfilScreen() {
  const router = useRouter();
  const [usuario, setUsuario] = useState<UsuarioDto | null>(null);
  const [membresia, setMembresia] = useState<MembresiaDto | null>(null);
  const [actividad, setActividad] = useState<ActividadSocioDto | null>(null);
  const [errorUsuario, setErrorUsuario] = useState<string | null>(null);
  const [errorMembresia, setErrorMembresia] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);

  const cargarPerfil = useCallback(async () => {
    setCargando(true);
    setErrorUsuario(null);
    setErrorMembresia(null);

    try {
      const usuarioActual = await obtenerMiUsuario();
      setUsuario(usuarioActual);

      if (usuarioActual.rol === 'socio') {
        try {
          setMembresia(await obtenerMiMembresia());
        } catch (requestError) {
          setErrorMembresia(obtenerMensajeError(requestError));
        }
        try {
          setActividad(await obtenerMiActividad());
        } catch {
          setActividad(null);
        }
      } else {
        setMembresia(null);
        setActividad(null);
      }
    } catch (requestError) {
      setErrorUsuario(obtenerMensajeError(requestError));
    }

    setCargando(false);
  }, []);

  useEffect(() => {
    void cargarPerfil();
  }, [cargarPerfil]);

  async function handleLogout() {
    setCerrandoSesion(true);
    setErrorUsuario(null);

    try {
      await cerrarSesion();
      router.replace('/login');
    } catch (logoutError) {
      setErrorUsuario(obtenerMensajeError(logoutError));
    } finally {
      setCerrandoSesion(false);
    }
  }

  const membresiaActiva = membresia?.estado === 'activa';
  const nombreCorto = usuario?.nombre.split(' ')[0];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.brand}>LYNX GYM</Text>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Perfil</Text>
            <View style={styles.statusBadge}>
              <View
                style={[
                  styles.statusDot,
                  !membresiaActiva ? styles.inactiveDot : null,
                ]}
              />
              <Text style={styles.statusText}>
                {membresiaActiva ? 'Membresía Activa' : 'Membresía Inactiva'}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.greeting}>
          {nombreCorto ? `Hola, ${nombreCorto}` : 'Información de tu cuenta'}
        </Text>

        {cargando && !usuario ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={Brand.gold} />
            <Text style={styles.secondaryText}>Cargando tu perfil...</Text>
          </View>
        ) : null}

        {errorUsuario ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{errorUsuario}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void cargarPerfil()}
              style={styles.retryButton}>
              <Text style={styles.retryText}>Intentar de nuevo</Text>
            </Pressable>
          </View>
        ) : null}

        {usuario ? (
          <View style={styles.memberData}>
            <Text style={styles.memberDataTitle}>Datos del socio</Text>
            <Text style={styles.memberDataText}>Nombre: {usuario.nombre}</Text>
            <Text style={styles.memberDataText}>Correo: {usuario.correo}</Text>
            <Text style={styles.memberDataText}>
              N.º de socio: {String(usuario.id).padStart(5, '0')}
            </Text>
          </View>
        ) : null}

        {membresia ? (
          <View style={styles.membershipCard}>
            <View style={styles.membershipHeading}>
              <Text style={styles.membershipTitle}>Membresía</Text>
              <View style={styles.membershipStatus}>
                <View
                  style={[
                    styles.statusDot,
                    !membresiaActiva ? styles.inactiveDot : null,
                  ]}
                />
                <Text style={styles.membershipStatusText}>
                  {membresiaActiva ? 'Activa' : membresia.estado}
                </Text>
              </View>
            </View>
            <Text style={styles.membershipPlan}>
              Plan {membresia.tipo} · Acceso completo
            </Text>
            <Text style={styles.membershipExpiry}>
              Vence en {membresia.diasRestantes} días ({formatDate(membresia.fechaFin)})
            </Text>
          </View>
        ) : null}

        {errorMembresia ? (
          <Text accessibilityRole="alert" style={styles.membershipError}>
            No se pudo cargar la membresía: {errorMembresia}
          </Text>
        ) : null}

        {usuario?.rol === 'socio' && actividad ? (
          <View style={styles.activitySection}>
            <Text style={styles.activityTitle}>Mi actividad</Text>
            <View style={styles.activityMetrics}>
              <View style={styles.metricCard}>
                <Text style={styles.metricValue}>{formatDuration(actividad.minutosHoy)}</Text>
                <Text style={styles.metricLabel}>Hoy</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricValue}>{formatDuration(actividad.minutosSemana)}</Text>
                <Text style={styles.metricLabel}>Esta semana</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricValue}>
                  {formatDuration(actividad.promedioMinutosPorVisita)}
                </Text>
                <Text style={styles.metricLabel}>Promedio por visita</Text>
              </View>
            </View>
            <View style={styles.visitSummary}>
              <Text style={styles.visitSummaryText}>
                {actividad.visitasCompletadas} visitas completadas · {actividad.visitasSemana} esta semana
              </Text>
            </View>
            {actividad.historial.slice(0, 10).map((acceso) => (
              <View key={acceso.id} style={styles.visitRow}>
                <View style={styles.visitInfo}>
                  <Text style={styles.visitDate}>
                    {formatDateTime(acceso.fechaHoraEntrada)}
                  </Text>
                  <Text style={styles.visitDetail}>
                    Entrada → {acceso.fechaHoraSalida
                      ? formatDateTime(acceso.fechaHoraSalida)
                      : 'Dentro ahora'}
                  </Text>
                </View>
                <Text style={styles.visitDuration}>{formatDuration(acceso.duracionMinutos)}</Text>
              </View>
            ))}
            {actividad.historial.length === 0 ? (
              <Text style={styles.noActivity}>Todavía no tienes visitas registradas.</Text>
            ) : null}
          </View>
        ) : null}

        {usuario && usuario.rol !== 'socio' ? (
          <View style={styles.staffActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/register')}
              style={styles.staffButton}>
              <Text style={styles.staffButtonText}>Registrar socio</Text>
            </Pressable>
            {usuario.rol === 'administrador' ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/prices')}
                style={styles.staffButton}>
                <Text style={styles.staffButtonText}>Configurar precios</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={cerrandoSesion}
          onPress={() => void handleLogout()}
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && !cerrandoSesion ? styles.pressed : null,
            cerrandoSesion ? styles.disabled : null,
          ]}>
          {cerrandoSesion ? (
            <ActivityIndicator color={Brand.white} />
          ) : (
            <Text style={styles.logoutText}>Cerrar sesión</Text>
          )}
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
    gap: 20,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 28,
  },
  header: {
    gap: 12,
  },
  brand: {
    color: Brand.muted,
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: 2,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  title: {
    color: Brand.text,
    flex: 1,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 27,
    letterSpacing: -0.8,
  },
  statusBadge: {
    alignItems: 'center',
    backgroundColor: Brand.deepRed,
    borderRadius: 30,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  statusDot: {
    backgroundColor: Brand.gold,
    borderRadius: 3,
    height: 6,
    width: 6,
  },
  inactiveDot: {
    backgroundColor: Brand.muted,
  },
  statusText: {
    color: Brand.gold,
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
  },
  greeting: {
    color: Brand.muted,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
  loadingCard: {
    alignItems: 'center',
    backgroundColor: Brand.card,
    borderRadius: 14,
    gap: 12,
    justifyContent: 'center',
    minHeight: 140,
  },
  secondaryText: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
  },
  memberData: {
    alignItems: 'center',
    backgroundColor: Brand.white,
    borderRadius: 20,
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 22,
  },
  memberDataTitle: {
    color: '#11170a',
    fontFamily: 'Inter_600SemiBold',
    fontSize: 20,
    marginBottom: 2,
  },
  memberDataText: {
    color: '#11170a',
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    textAlign: 'center',
  },
  membershipCard: {
    backgroundColor: Brand.deepRed,
    borderRadius: 16,
    gap: 12,
    padding: 18,
  },
  membershipHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  membershipTitle: {
    color: Brand.text,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  membershipStatus: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  membershipStatusText: {
    color: Brand.gold,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9,
  },
  membershipPlan: {
    color: Brand.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },
  membershipExpiry: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
  },
  membershipError: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 17,
  },
  activitySection: {
    backgroundColor: Brand.card,
    borderRadius: 16,
    gap: 10,
    padding: 16,
  },
  activityTitle: {
    color: Brand.text,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
  },
  activityMetrics: {
    flexDirection: 'row',
    gap: 8,
  },
  metricCard: {
    backgroundColor: Brand.deepRed,
    borderRadius: 12,
    flex: 1,
    gap: 5,
    minHeight: 78,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  metricValue: {
    color: Brand.gold,
    fontFamily: 'Inter_700Bold',
    fontSize: 12,
    textAlign: 'center',
  },
  metricLabel: {
    color: Brand.muted,
    fontFamily: 'Inter_500Medium',
    fontSize: 9,
    textAlign: 'center',
  },
  visitSummary: {
    borderBottomColor: Brand.burgundy,
    borderBottomWidth: 1,
    paddingBottom: 8,
  },
  visitSummaryText: {
    color: Brand.muted,
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
  },
  visitRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
  },
  visitInfo: {
    flex: 1,
    gap: 3,
  },
  visitDate: {
    color: Brand.text,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
  visitDetail: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 9,
  },
  visitDuration: {
    color: Brand.gold,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
  },
  noActivity: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
  },
  errorCard: {
    backgroundColor: Brand.card,
    borderRadius: 14,
    padding: 16,
  },
  errorText: {
    color: '#ff8b8b',
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 18,
  },
  staffActions: {
    gap: 10,
  },
  staffButton: {
    alignItems: 'center',
    backgroundColor: Brand.deepRed,
    borderColor: Brand.burgundy,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 50,
  },
  staffButtonText: {
    color: Brand.gold,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  retryButton: {
    alignSelf: 'flex-start',
    borderColor: Brand.gold,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  retryText: {
    color: Brand.gold,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
  logoutButton: {
    alignItems: 'center',
    backgroundColor: Brand.primaryAction,
    borderRadius: 14,
    justifyContent: 'center',
    minHeight: 54,
  },
  logoutText: {
    color: Brand.white,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  pressed: {
    opacity: 0.84,
  },
  disabled: {
    opacity: 0.65,
  },
});
