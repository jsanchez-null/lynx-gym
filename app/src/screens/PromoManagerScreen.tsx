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

import { Brand } from '@/constants/Brand';
import {
  actualizarPromo,
  crearPromo,
  eliminarPromo,
  obtenerMensajeError,
  obtenerPromosVigentes,
  type PromoDto,
  type PromoRequest,
} from '@/src/services/api';

function toDateInput(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function displayDate(value: string): string {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) {
    return value;
  }

  return new Date(year, month - 1, day).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function PromoManagerScreen() {
  const [promos, setPromos] = useState<PromoDto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [promoEditando, setPromoEditando] = useState<PromoDto | null>(null);
  const [promoEliminar, setPromoEliminar] = useState<number | null>(null);
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [descuento, setDescuento] = useState('');
  const [fechaInicio, setFechaInicio] = useState(() => toDateInput(new Date()));
  const [fechaFin, setFechaFin] = useState(() => {
    const fin = new Date();
    fin.setDate(fin.getDate() + 30);
    return toDateInput(fin);
  });

  const cargarPromos = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setPromos(await obtenerPromosVigentes());
    } catch (requestError) {
      setError(obtenerMensajeError(requestError));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarPromos();
  }, [cargarPromos]);

  function limpiarFormulario() {
    setPromoEditando(null);
    setTitulo('');
    setDescripcion('');
    setDescuento('');
    setFechaInicio(toDateInput(new Date()));
    const fin = new Date();
    fin.setDate(fin.getDate() + 30);
    setFechaFin(toDateInput(fin));
    setError(null);
  }

  function editar(promo: PromoDto) {
    setPromoEditando(promo);
    setTitulo(promo.titulo);
    setDescripcion(promo.descripcion ?? '');
    setDescuento(String(promo.descuento));
    setFechaInicio(promo.fechaInicio.slice(0, 10));
    setFechaFin(promo.fechaFin.slice(0, 10));
    setError(null);
    setMensaje(null);
  }

  async function guardarPromo() {
    setError(null);
    setMensaje(null);

    const porcentaje = Number(descuento.replace(',', '.'));
    if (
      !titulo.trim() ||
      !Number.isFinite(porcentaje) ||
      porcentaje < 0 ||
      !validDate(fechaInicio) ||
      !validDate(fechaFin) ||
      fechaFin < fechaInicio
    ) {
      setError('Revisa el título, descuento y fechas. Usa AAAA-MM-DD y un fin igual o posterior al inicio.');
      return;
    }

    const request: PromoRequest = {
      titulo: titulo.trim(),
      descripcion: descripcion.trim() || null,
      descuento: porcentaje,
      fechaInicio,
      fechaFin,
    };

    setGuardando(true);
    try {
      const promoGuardada = promoEditando
        ? await actualizarPromo(promoEditando.id, request)
        : await crearPromo(request);

      setPromos((actuales) => {
        const existe = actuales.some((promo) => promo.id === promoGuardada.id);
        if (existe) {
          return actuales.map((promo) =>
            promo.id === promoGuardada.id ? promoGuardada : promo,
          );
        }
        return [promoGuardada, ...actuales];
      });
      setMensaje(promoEditando ? 'Promoción actualizada.' : 'Promoción creada.');
      limpiarFormulario();
    } catch (requestError) {
      setError(obtenerMensajeError(requestError));
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarEliminacion(id: number) {
    setError(null);
    setMensaje(null);
    setGuardando(true);
    try {
      await eliminarPromo(id);
      setPromos((actuales) => actuales.filter((promo) => promo.id !== id));
      setPromoEliminar(null);
      if (promoEditando?.id === id) {
        limpiarFormulario();
      }
      setMensaje('Promoción eliminada.');
    } catch (requestError) {
      setError(obtenerMensajeError(requestError));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>LYNX GYM · OPERACIÓN</Text>
        <Text style={styles.title}>Gestión de promos</Text>
        <Text style={styles.subtitle}>Administra las promociones vigentes del gimnasio.</Text>

        {error ? (
          <View style={styles.errorCard}>
            <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>
            {promos.length === 0 ? (
              <Pressable onPress={() => void cargarPromos()} style={styles.outlineButton}>
                <Text style={styles.outlineButtonText}>Reintentar</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        {mensaje ? <Text style={styles.successMessage}>{mensaje}</Text> : null}

        <View style={styles.formCard}>
          <View style={styles.formHeading}>
            <Text style={styles.formTitle}>
              {promoEditando ? 'Editar promoción' : 'Nueva promoción'}
            </Text>
            {promoEditando ? (
              <Pressable accessibilityRole="button" onPress={limpiarFormulario}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </Pressable>
            ) : null}
          </View>

          <Text style={styles.label}>Título</Text>
          <TextInput
            accessibilityLabel="Título de la promoción"
            maxLength={100}
            onChangeText={setTitulo}
            placeholder="Ej. Bienvenida de temporada"
            placeholderTextColor={Brand.muted}
            style={styles.input}
            value={titulo}
          />

          <Text style={styles.label}>Descripción (opcional)</Text>
          <TextInput
            accessibilityLabel="Descripción de la promoción"
            multiline
            onChangeText={setDescripcion}
            placeholder="Detalles para los socios"
            placeholderTextColor={Brand.muted}
            style={[styles.input, styles.descriptionInput]}
            value={descripcion}
          />

          <Text style={styles.label}>Descuento (%)</Text>
          <TextInput
            accessibilityLabel="Descuento porcentual"
            keyboardType="decimal-pad"
            onChangeText={setDescuento}
            placeholder="25"
            placeholderTextColor={Brand.muted}
            style={styles.input}
            value={descuento}
          />

          <View style={styles.dateRow}>
            <View style={styles.dateColumn}>
              <Text style={styles.label}>Fecha inicio</Text>
              <TextInput
                accessibilityLabel="Fecha de inicio"
                autoCapitalize="none"
                maxLength={10}
                onChangeText={setFechaInicio}
                placeholder="AAAA-MM-DD"
                placeholderTextColor={Brand.muted}
                style={styles.input}
                value={fechaInicio}
              />
            </View>
            <View style={styles.dateColumn}>
              <Text style={styles.label}>Fecha fin</Text>
              <TextInput
                accessibilityLabel="Fecha de fin"
                autoCapitalize="none"
                maxLength={10}
                onChangeText={setFechaFin}
                placeholder="AAAA-MM-DD"
                placeholderTextColor={Brand.muted}
                style={styles.input}
                value={fechaFin}
              />
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={guardando}
            onPress={() => void guardarPromo()}
            style={[styles.primaryButton, guardando ? styles.disabled : null]}>
            {guardando ? (
              <ActivityIndicator color={Brand.text} />
            ) : (
              <Text style={styles.primaryButtonText}>
                {promoEditando ? 'Guardar cambios' : 'Crear promoción'}
              </Text>
            )}
          </Pressable>
        </View>

        <View style={styles.listHeading}>
          <Text style={styles.sectionTitle}>Promociones vigentes</Text>
          {cargando ? <ActivityIndicator color={Brand.gold} /> : null}
        </View>

        {!cargando && promos.length === 0 && !error ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Aún no hay promociones vigentes</Text>
            <Text style={styles.emptyText}>Crea una promoción con el formulario de arriba.</Text>
          </View>
        ) : null}

        {promos.map((promo) => (
          <View key={promo.id} style={styles.promoCard}>
            <View style={styles.promoHeader}>
              <View style={styles.discountBadge}>
                <Text style={styles.discountValue}>{promo.descuento}%</Text>
                <Text style={styles.discountCaption}>OFF</Text>
              </View>
              <View style={styles.promoCopy}>
                <Text style={styles.promoTitle}>{promo.titulo}</Text>
                {promo.descripcion ? (
                  <Text style={styles.promoDescription}>{promo.descripcion}</Text>
                ) : null}
              </View>
            </View>
            <Text style={styles.dateLabel}>
              {displayDate(promo.fechaInicio)} – {displayDate(promo.fechaFin)}
            </Text>
            {promoEliminar === promo.id ? (
              <View style={styles.confirmBox}>
                <Text style={styles.confirmText}>¿Eliminar esta promoción?</Text>
                <View style={styles.actionRow}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={guardando}
                    onPress={() => void confirmarEliminacion(promo.id)}
                    style={styles.deleteButton}>
                    <Text style={styles.deleteButtonText}>
                      {guardando ? 'Eliminando…' : 'Sí, eliminar'}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPromoEliminar(null)}
                    style={styles.outlineButton}>
                    <Text style={styles.outlineButtonText}>Cancelar</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.actionRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => editar(promo)}
                  style={styles.outlineButton}>
                  <Text style={styles.outlineButtonText}>Editar</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setPromoEliminar(promo.id)}
                  style={styles.deleteButton}>
                  <Text style={styles.deleteButtonText}>Eliminar</Text>
                </Pressable>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: Brand.background, flex: 1 },
  content: { flexGrow: 1, padding: 22, paddingBottom: 32 },
  brand: { color: Brand.burgundy, fontFamily: 'Inter_700Bold', fontSize: 9, letterSpacing: 1.4 },
  title: { color: Brand.text, fontFamily: 'Inter_700Bold', fontSize: 26, marginTop: 8 },
  subtitle: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16, marginTop: 6, marginBottom: 16 },
  formCard: { backgroundColor: Brand.card, borderColor: '#292c28', borderRadius: 14, borderWidth: 1, padding: 16 },
  formHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  formTitle: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  cancelText: { color: Brand.burgundy, fontFamily: 'Inter_500Medium', fontSize: 10 },
  label: { color: Brand.muted, fontFamily: 'Inter_500Medium', fontSize: 10, marginBottom: 7 },
  input: { backgroundColor: Brand.background, borderColor: '#30352f', borderRadius: 8, borderWidth: 1, color: Brand.text, fontFamily: 'Inter_400Regular', fontSize: 12, marginBottom: 13, minHeight: 43, paddingHorizontal: 11 },
  descriptionInput: { minHeight: 76, paddingTop: 11, textAlignVertical: 'top' },
  dateRow: { flexDirection: 'row', gap: 10 },
  dateColumn: { flex: 1 },
  primaryButton: { alignItems: 'center', backgroundColor: Brand.primaryAction, borderRadius: 9, marginTop: 2, minHeight: 44, justifyContent: 'center' },
  primaryButtonText: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  disabled: { opacity: 0.6 },
  errorCard: { backgroundColor: Brand.deepRed, borderRadius: 10, marginBottom: 12, padding: 13 },
  errorText: { color: '#ffb4b4', fontFamily: 'Inter_500Medium', fontSize: 11, lineHeight: 17 },
  successMessage: { color: '#b8f5c5', fontFamily: 'Inter_500Medium', fontSize: 11, marginBottom: 12 },
  listHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 22, marginBottom: 10 },
  sectionTitle: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  emptyCard: { backgroundColor: Brand.card, borderRadius: 12, padding: 16 },
  emptyTitle: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  emptyText: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 10, lineHeight: 15, marginTop: 6 },
  promoCard: { backgroundColor: Brand.deepRed, borderColor: Brand.red, borderRadius: 12, borderWidth: 1, marginBottom: 11, padding: 14 },
  promoHeader: { alignItems: 'flex-start', flexDirection: 'row', gap: 12 },
  discountBadge: { alignItems: 'baseline', flexDirection: 'row', gap: 3 },
  discountValue: { color: Brand.gold, fontFamily: 'Inter_700Bold', fontSize: 23 },
  discountCaption: { color: Brand.gold, fontFamily: 'Inter_600SemiBold', fontSize: 8 },
  promoCopy: { flex: 1 },
  promoTitle: { color: Brand.text, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  promoDescription: { color: Brand.muted, fontFamily: 'Inter_400Regular', fontSize: 10, lineHeight: 15, marginTop: 5 },
  dateLabel: { color: Brand.muted, fontFamily: 'Inter_500Medium', fontSize: 9, marginTop: 11 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  outlineButton: { alignItems: 'center', borderColor: Brand.burgundy, borderRadius: 7, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8 },
  outlineButtonText: { color: Brand.text, fontFamily: 'Inter_500Medium', fontSize: 9 },
  deleteButton: { alignItems: 'center', backgroundColor: '#621014', borderColor: '#9b2528', borderRadius: 7, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8 },
  deleteButtonText: { color: '#ffb4b4', fontFamily: 'Inter_500Medium', fontSize: 9 },
  confirmBox: { borderTopColor: 'rgba(242,244,238,0.12)', borderTopWidth: 1, marginTop: 12, paddingTop: 10 },
  confirmText: { color: Brand.text, fontFamily: 'Inter_500Medium', fontSize: 10 },
});
