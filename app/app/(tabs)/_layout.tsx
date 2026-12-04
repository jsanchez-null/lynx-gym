import { useEffect, useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { Tabs } from 'expo-router';

import { Brand } from '@/constants/Brand';
import { obtenerMiUsuario, type UsuarioDto } from '@/src/services/api';

export default function TabLayout() {
  const [rol, setRol] = useState<UsuarioDto['rol'] | null>(null);

  useEffect(() => {
    let mounted = true;
    obtenerMiUsuario()
      .then((usuario) => {
        if (mounted) {
          setRol(usuario.rol);
        }
      })
      .catch(() => {
        if (mounted) {
          setRol(null);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const inicioTitulo =
    rol === 'trabajador' ? 'Escáner' : rol === 'administrador' ? 'Ventas' : 'Inicio';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Brand.burgundy,
        tabBarInactiveTintColor: Brand.muted,
        tabBarStyle: {
          backgroundColor: Brand.background,
          borderTopColor: Brand.red,
          height: 66,
          paddingTop: 7,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontFamily: 'Inter_500Medium',
          fontSize: 10,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: inicioTitulo,
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={
                rol === 'trabajador'
                  ? { ios: 'qrcode.viewfinder', android: 'qr_code_scanner', web: 'qr_code_scanner' }
                  : rol === 'administrador'
                    ? { ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' }
                    : { ios: 'house.fill', android: 'home', web: 'home' }
              }
              tintColor={color}
              size={21}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          title: rol === null || rol === 'socio' ? 'Promos' : 'Gestión',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'gift.fill',
                android: 'card_giftcard',
                web: 'card_giftcard',
              }}
              tintColor={color}
              size={21}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'person.fill',
                android: 'person',
                web: 'person',
              }}
              tintColor={color}
              size={21}
            />
          ),
        }}
      />
    </Tabs>
  );
}
