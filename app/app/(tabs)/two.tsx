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
  obtenerMiUsuario,
  obtenerPromosVigentes,
  type PromoDto,
  type UsuarioDto,
} from '@/src/services/api';
import PromoManagerScreen from '@/src/screens/PromoManagerScreen';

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

export default function PromotionsRoute() {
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
        <View style={styles.loading}>
          <ActivityIndicator color={Brand.burgundy} />
          <Text style={styles.loadingText}>Cargando promociones...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (errorRol || !rol) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.messageCard}>
          <Text style={styles.messageTitle}>No pudimos validar tu sesión</Text>
          <Text style={styles.messageText}>
            {errorRol ?? 'No se encontró el rol de tu cuenta.'}
          </Text>
          <Pressable onPress={() => void cargarRol()} style={styles.retryButton}>
            <Text style={styles.retryText}>Intentar de nuevo</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return rol === 'socio' ? <PublicPromosScreen /> : <PromoManagerScreen />;
}

function PublicPromosScreen() {
  const [promos, setPromos] = useState<PromoDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand}>LYNX GYM</Text>
        <Text style={styles.title}>Promociones</Text>
        <Text style={styles.subtitle}>Beneficios vigentes para entrenar más.</Text>

        {cargando ? (
          <View style={styles.loading}>
            <ActivityIndicator color={Brand.burgundy} size="large" />
            <Text style={styles.loadingText}>Cargando promociones...</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.messageCard}>
            <Text style={styles.messageTitle}>No pudimos cargar las promociones</Text>
            <Text style={styles.messageText}>{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void cargarPromos()}
              style={styles.retryButton}>
              <Text style={styles.retryText}>Intentar de nuevo</Text>
            </Pressable>
          </View>
        ) : null}

        {!cargando && !error && promos.length === 0 ? (
          <View style={styles.messageCard}>
            <Text style={styles.messageTitle}>No hay promociones vigentes</Text>
            <Text style={styles.messageText}>
              Vuelve a revisar más adelante para conocer nuevos beneficios.
            </Text>
          </View>
        ) : null}

        {promos.map((promo, index) => (
          <View
            key={promo.id}
            style={[styles.promoCard, index === 0 ? styles.featuredCard : null]}>
            <View style={styles.discountBadge}>
              <Text
                style={[
                  styles.discount,
                  index === 0 ? styles.featuredDiscount : null,
                ]}>
                {promo.descuento}%
              </Text>
              <Text
                style={[
                  styles.discountCaption,
                  index === 0 ? styles.featuredDiscount : null,
                ]}>
                OFF
              </Text>
            </View>
            <Text
              style={[
                styles.promoTitle,
                index === 0 ? styles.featuredPromoTitle : null,
              ]}>
              {promo.titulo}
            </Text>
            {promo.descripcion ? (
              <Text style={styles.description}>{promo.descripcion}</Text>
            ) : null}
            <View style={styles.cardDivider} />
            <Text style={styles.validity}>
              Válida hasta {formatDate(promo.fechaFin)}
            </Text>
          </View>
        ))}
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
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 28,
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
    letterSpacing: -0.5,
    marginTop: 8,
  },
  subtitle: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    marginTop: 7,
    marginBottom: 20,
  },
  loading: {
    alignItems: 'center',
    backgroundColor: Brand.card,
    borderRadius: 14,
    justifyContent: 'center',
    minHeight: 220,
  },
  loadingText: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    marginTop: 12,
  },
  promoCard: {
    backgroundColor: 'rgba(107,5,6,0.24)',
    borderColor: Brand.burgundy,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 13,
    padding: 17,
  },
  featuredCard: {
    backgroundColor: Brand.burgundy,
  },
  discountBadge: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 5,
  },
  discount: {
    color: Brand.burgundy,
    fontFamily: 'Inter_700Bold',
    fontSize: 29,
    letterSpacing: -0.8,
  },
  discountCaption: {
    color: Brand.burgundy,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9,
    letterSpacing: 1,
  },
  promoTitle: {
    color: Brand.text,
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    lineHeight: 23,
    marginTop: 10,
  },
  featuredPromoTitle: {
    color: Brand.gold,
  },
  featuredDiscount: {
    color: Brand.gold,
  },
  description: {
    color: Brand.muted,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },
  cardDivider: {
    backgroundColor: 'rgba(242,244,238,0.12)',
    height: 1,
    marginTop: 15,
    marginBottom: 11,
  },
  validity: {
    color: Brand.muted,
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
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
  retryButton: {
    alignSelf: 'flex-start',
    borderColor: Brand.burgundy,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  retryText: {
    color: Brand.burgundy,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
});
