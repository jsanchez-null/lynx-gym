import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Brand } from '@/constants/Brand';
import {
  actualizarPlanMembresia,
  crearPlanMembresia,
  eliminarPlanMembresia,
  obtenerMensajeError,
  obtenerMiUsuario,
  obtenerPreciosMembresia,
  type PrecioMembresiaDto,
} from '@/src/services/api';

type DraftPlan = {
  id?: number;
  tipo: string;
  nombre: string;
  duracionDias: string;
  monto: string;
  activo: boolean;
};

export default function PricesScreen() {
  const router = useRouter();
  const [planes, setPlanes] = useState<PrecioMembresiaDto[]>([]);
  const [draft, setDraft] = useState<DraftPlan>({
    tipo: '',
    nombre: '',
    duracionDias: '30',
    monto: '',
    activo: true,
  });
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const usuario = await obtenerMiUsuario();
      if (usuario.rol !== 'administrador') {
        router.replace('/(tabs)/profile');
        return;
      }
      setPlanes(await obtenerPreciosMembresia());
    } catch (requestError) {
      setError(obtenerMensajeError(requestError));
    } finally {
      setCargando(false);
    }
  }, [router]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  function editar(plan: PrecioMembresiaDto) {
    setDraft({
      id: plan.id,
      tipo: plan.tipo,
      nombre: plan.nombre,
      duracionDias: String(plan.duracionDias),
      monto: String(plan.monto),
      activo: plan.activo,
    });
  }

  function limpiar() {
    setDraft({ tipo: '', nombre: '', duracionDias: '30', monto: '', activo: true });
  }

  async function guardar() {
    setError(null);
    setConfirmacion(null);
    const duracionDias = Number(draft.duracionDias);
    const monto = Number(draft.monto.replace(',', '.'));
    if (!draft.tipo.trim() || !draft.nombre.trim() || duracionDias <= 0 ||
      !Number.isFinite(monto) || monto <= 0) {
      setError('Completa el identificador, nombre, duración y precio.');
      return;
    }

    setGuardando(true);
    try {
      const request = {
        tipo: draft.tipo.trim().toLowerCase(),
        nombre: draft.nombre.trim(),
        duracionDias,
        monto,
        activo: draft.activo,
      };
      if (draft.id) {
        await actualizarPlanMembresia(draft.id, request);
        setConfirmacion('Plan actualizado correctamente.');
      } else {
        await crearPlanMembresia(request);
        setConfirmacion('Plan agregado correctamente.');
      }
      limpiar();
      setPlanes(await obtenerPreciosMembresia());
    } catch (requestError) {
      setError(obtenerMensajeError(requestError));
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(plan: PrecioMembresiaDto) {
    setGuardando(true);
    setError(null);
    setConfirmacion(null);
    try {
      await eliminarPlanMembresia(plan.id);
      setConfirmacion(`Se eliminó ${plan.nombre}.`);
      limpiar();
      setPlanes(await obtenerPreciosMembresia());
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
          <Text style={styles.backText}>‹ Perfil</Text>
        </Pressable>
        <Text style={styles.brand}>LYNX GYM</Text>
        <Text style={styles.title}>Administrar planes</Text>
        <Text style={styles.subtitle}>Agrega, modifica, desactiva o elimina planes de membresía.</Text>

        {cargando ? <ActivityIndicator color={Brand.gold} /> : null}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {confirmacion ? <Text accessibilityRole="alert" style={styles.success}>{confirmacion}</Text> : null}

        {planes.map((plan) => (
          <View key={plan.id} style={styles.planRow}>
            <Pressable style={styles.planInfo} onPress={() => editar(plan)}>
              <Text style={styles.planName}>{plan.nombre}</Text>
              <Text style={styles.planDetail}>
                {plan.tipo} · {plan.duracionDias} días · ${plan.monto}
              </Text>
              <Text style={plan.activo ? styles.active : styles.inactive}>
                {plan.activo ? 'Activo' : 'Inactivo'}
              </Text>
            </Pressable>
            <Pressable disabled={guardando} onPress={() => void eliminar(plan)} style={styles.deleteButton}>
              <Text style={styles.deleteText}>Eliminar</Text>
            </Pressable>
          </View>
        ))}

        <View style={styles.form}>
          <Text style={styles.formTitle}>{draft.id ? 'Modificar plan' : 'Nuevo plan'}</Text>
          <TextInput placeholder="Identificador (ej. trimestral)" placeholderTextColor={Brand.muted}
            style={styles.input} value={draft.tipo}
            onChangeText={(tipo) => setDraft((actual) => ({ ...actual, tipo }))} />
          <TextInput placeholder="Nombre visible" placeholderTextColor={Brand.muted}
            style={styles.input} value={draft.nombre}
            onChangeText={(nombre) => setDraft((actual) => ({ ...actual, nombre }))} />
          <View style={styles.rowInputs}>
            <TextInput placeholder="Días" placeholderTextColor={Brand.muted}
              keyboardType="number-pad" style={[styles.input, styles.half]}
              value={draft.duracionDias}
              onChangeText={(duracionDias) => setDraft((actual) => ({ ...actual, duracionDias }))} />
            <TextInput placeholder="Precio" placeholderTextColor={Brand.muted}
              keyboardType="decimal-pad" style={[styles.input, styles.half]}
              value={draft.monto}
              onChangeText={(monto) => setDraft((actual) => ({ ...actual, monto }))} />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Plan activo</Text>
            <Switch value={draft.activo} onValueChange={(activo) => setDraft((actual) => ({ ...actual, activo }))} />
          </View>
          <Pressable disabled={guardando} onPress={() => void guardar()} style={styles.saveButton}>
            {guardando ? <ActivityIndicator color={Brand.white} /> :
              <Text style={styles.saveText}>{draft.id ? 'Guardar cambios' : 'Agregar plan'}</Text>}
          </Pressable>
          {draft.id ? (
            <Pressable onPress={limpiar} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancelar edición</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Brand.background },
  content: { flexGrow: 1, gap: 12, paddingHorizontal: 22, paddingTop: 16, paddingBottom: 30 },
  backButton: { alignSelf: 'flex-start', paddingVertical: 5 },
  backText: { color: Brand.burgundy, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  brand: { color: Brand.burgundy, fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 2 },
  title: { color: Brand.text, fontFamily: 'Inter_700Bold', fontSize: 27 },
  subtitle: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 12, marginBottom: 6 },
  error: { color: '#ff8b8b', fontFamily: 'Inter_500Medium', fontSize: 12 },
  success: { color: Brand.gold, fontFamily: 'Inter_500Medium', fontSize: 12 },
  planRow: { alignItems: 'center', backgroundColor: Brand.card, borderRadius: 14, flexDirection: 'row', padding: 14 },
  planInfo: { flex: 1, gap: 4 },
  planName: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  planDetail: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 11 },
  active: { color: Brand.gold, fontFamily: 'Inter_600SemiBold', fontSize: 10 },
  inactive: { color: '#ff8b8b', fontFamily: 'Inter_600SemiBold', fontSize: 10 },
  deleteButton: { borderColor: '#ff8b8b', borderRadius: 8, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 7 },
  deleteText: { color: '#ff8b8b', fontFamily: 'Inter_600SemiBold', fontSize: 10 },
  form: { backgroundColor: Brand.white, borderRadius: 16, gap: 10, marginTop: 8, padding: 16 },
  formTitle: { color: '#11170a', fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  input: { backgroundColor: '#f3f1e8', borderRadius: 10, color: '#11170a', paddingHorizontal: 12, paddingVertical: 11 },
  rowInputs: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  switchRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  switchText: { color: '#11170a', fontFamily: 'Inter_500Medium', fontSize: 12 },
  saveButton: { alignItems: 'center', backgroundColor: Brand.primaryAction, borderRadius: 12, justifyContent: 'center', minHeight: 48 },
  saveText: { color: Brand.white, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  cancelButton: { alignItems: 'center', minHeight: 36, justifyContent: 'center' },
  cancelText: { color: Brand.burgundy, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
});
