# App — Lynx Gym (React Native + Expo, TypeScript)

Estructura según la sección 2.2 del documento de arquitectura.

- `src/screens/` — Login, MiMembresia, Promos, Aforo, Escaner, Gestion, Ventas, Perfil
- `src/components/` — TarjetaMembresia, CodigoQR, TarjetaPromo, ContadorAforo, etc.
- `src/services/` — `api.ts`: comunicación tipada con el backend usando Axios; agrega el JWT automáticamente. Ninguna pantalla llama a la API directamente.
- `src/services/authToken.ts` — almacena el JWT con SecureStore en iOS/Android; en web solo lo mantiene en memoria.
- `src/state/` — Sesión y membresía actual (Context API, propuesta).
- `src/navigation/` — Flujo entre pantallas según el rol (React Navigation).
- `src/utils/` — Formato de fechas, moneda, validaciones.

Navegación: Login → Mi Membresía (tarjeta + QR fijo, vigencia) → Promos → Aforo.
Trabajador: Escáner → Resultado, Registrar socio. Administrador: Gestión y Ventas.

## Conectar con la API

1. Copia `.env.example` como `.env.local` y configura `EXPO_PUBLIC_API_URL` con la IP local de la computadora que ejecuta el backend, por ejemplo `http://192.168.1.10:5222`. No uses `localhost` al probar desde un teléfono: apuntaría al propio teléfono.
2. Ejecuta el backend escuchando en la red local: `dotnet run --urls http://0.0.0.0:5222` desde `backend/Api`. El teléfono y la computadora deben estar en la misma red.
3. Inicia Expo desde `app/` con `npx expo start -c` para cargar la variable de entorno.

El cliente expone operaciones para login, registro de socios, membresías y promos vigentes. El login guarda el JWT; las solicitudes siguientes lo envían como `Authorization: Bearer ...`. En web, el token solo dura mientras la aplicación permanece abierta.
