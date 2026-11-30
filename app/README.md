# App — Lynx Gym (React Native + Expo, TypeScript)

Estructura según la sección 2.2 del documento de arquitectura.

- `app/` — pantallas y navegación basadas en archivos con Expo Router.
- `src/components/` — TarjetaMembresia, CodigoQR, TarjetaPromo, ContadorAforo, etc.
- `src/services/` — `api.ts`: comunicación tipada con el backend usando Axios; agrega el JWT automáticamente. Ninguna pantalla llama a la API directamente.
- `src/services/authToken.ts` — almacena el JWT con SecureStore en iOS/Android; en web solo lo mantiene en memoria.
- `src/state/` — Sesión y membresía actual (Context API, propuesta).
- `src/utils/` — Formato de fechas, moneda, validaciones.

Flujo del socio implementado: Login → Mi Membresía (QR fijo, vigencia y aforo) ↔ Promos.
Trabajador: Perfil → Registrar socio. Administrador: Perfil → Registrar socio y Configurar precios.
El registro crea usuario, membresía, QR y pago en una sola operación; el pago se registra, no se procesa.

## Conectar con la API

1. Copia `.env.example` como `.env.local` y configura `EXPO_PUBLIC_API_URL` con la IP local de la computadora que ejecuta el backend, por ejemplo `http://192.168.1.10:5222`. No uses `localhost` al probar desde un teléfono: apuntaría al propio teléfono.
2. Ejecuta el backend escuchando en la red local: `dotnet run --urls http://0.0.0.0:5222` desde `backend/Api`. El teléfono y la computadora deben estar en la misma red.
3. Inicia Expo desde `app/` con `npx expo start -c` para cargar la variable de entorno.

El cliente expone operaciones para login, registro completo de socios, membresías, precios y promos vigentes. Solo el administrador puede editar los precios base; trabajador y administrador pueden registrar socios. El backend guarda el monto realmente cobrado y admite efectivo, crédito, débito o transferencia. El login guarda el JWT; las solicitudes siguientes lo envían como `Authorization: Bearer ...`. En web, el token solo dura mientras la aplicación permanece abierta.

## SQL Server (requerido)

La API usa SQL Server por defecto (`Database:UseSqlServer=true`). Desde la raíz del repositorio, prepara una base nueva con:

```powershell
sqlcmd -S localhost -E -i backend\Database\schema.sql
sqlcmd -S localhost -E -i backend\Database\seed.sql
sqlcmd -S localhost -E -i backend\Database\migrations\20261130_add_pricing_and_payment_methods.sql
```

En una base LynxGym existente, ejecuta la migración de precios y métodos de pago antes de iniciar la API. Ajusta `ConnectionStrings:DefaultConnection` si tu instancia no es la predeterminada `localhost`.
