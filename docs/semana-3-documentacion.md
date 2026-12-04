# Lynx Gym — Documentación de Semana 3

**Proyecto:** Lynx Gym — Equipo LYNXWARE (Paul Urías Sámano, José Carlos Sánchez Castro y Erika Daniela Verdugo Rodríguez)  
**Materia:** Programación de Dispositivos Móviles J303 — Ejercicio 19-20  
**Fechas tentativas:** lunes 30 de noviembre – domingo 6 de diciembre de 2026  
**Objetivo:** construir el flujo del socio: iniciar sesión, consultar membresía y QR, ver aforo y promociones, y conectar las pantallas con la API.  
**Estado de este registro:** actualizado el 30 de noviembre de 2026. Los pendientes no se consideran terminados.

---

## 1. Alcance y responsables

- **Erika Daniela Verdugo Rodríguez:** responsable del frontend y las pantallas del socio según Figma: Login, Mi Membresía, Promos, Aforo, Registrar socio y Perfil, incluida la integración desde la app.
- **José Carlos:** backend de usuarios y membresías; apoyo con contratos y endpoints para conectar el frontend con la API.
- **Paul:** backend de promociones y aforo, y base de datos según la división acordada.
- **Equipo:** probar el flujo integrado del socio y acordar cualquier ajuste a los contratos de la API.

El alcance viene de [docs/cronograma.md](cronograma.md). El contrato compartido de respuestas `{ ok, data, error }` y los DTOs se describe en [docs/semana-2-models-dtos.md](semana-2-models-dtos.md).

---

## 2. Avance previo — 29 nov 2026

### Cliente de API para React Native y Expo

- **Responsable del frontend:** Erika Daniela Verdugo Rodríguez. José Carlos apoya con los contratos y endpoints del backend.
- Se agregó Axios al proyecto y `expo-secure-store` para guardar el JWT de forma segura en iOS y Android.
- Se creó `app/src/services/api.ts` con tipos para `ApiResponse`, login, usuario, membresía y promoción, y operaciones para:
  - iniciar sesión (`POST /api/auth/login`);
  - registrar socio (`POST /api/usuarios`);
  - asignar o renovar membresía (`POST /api/admin/membresias`);
  - consultar la membresía propia (`GET /api/membresias/mia`);
  - consultar promociones vigentes (`GET /api/promos`).
- El cliente guarda el JWT al iniciar sesión y lo agrega como `Authorization: Bearer ...` a las solicitudes posteriores. También proporciona un mensaje de error para respuestas de la API y problemas de conexión.
- Se creó `app/src/services/authToken.ts`: SecureStore en iOS/Android; en web, el token se conserva en memoria mientras la aplicación está abierta.
- Se agregó `app/.env.example` con `EXPO_PUBLIC_API_URL` como ejemplo y se documentó cómo configurar la URL de desarrollo local en [app/README.md](../app/README.md). No se debe usar `localhost` desde un teléfono; hay que usar la IP local de la computadora que ejecuta la API.
- Se registró el plugin `expo-secure-store` en `app/app.json`.

### Implementación inicial del frontend — 30 nov 2026

- Se revisó el frame de acceso directamente en Figma: mide 390 × 844 px y usa el fondo `#0C0E0D`. La implementación toma los colores y la fuente Inter del sistema visual documentado; las capturas se usaron solo como contraste visual.
- Se creó la pantalla inicial de Login en `app/app/index.tsx`, conectada a `POST /api/auth/login`, con validación de campos, estado de envío, error visible y el modal informativo de recuperación de contraseña.
- Se reemplazaron las pantallas de plantilla por Mi Membresía y Promos en `app/app/(tabs)/index.tsx` y `app/app/(tabs)/two.tsx`. Mi Membresía consulta `GET /api/membresias/mia`, genera el QR a partir del código fijo y consulta `GET /api/aforo`; Promos consulta `GET /api/promos`.
- Se agregaron la navegación inferior de Inicio/Promos, los tokens visuales de Lynx Gym, la tipografía Inter y la generación del QR. Las pantallas incluyen estados de carga, error y reintento.
- Se agregó la pestaña Perfil en `app/app/(tabs)/profile.tsx`, con datos del socio desde `GET /api/usuarios/mia`, su membresía desde `GET /api/membresias/mia` y la opción de cerrar sesión. La app cliente ahora expone `obtenerMiUsuario()` en `app/src/services/api.ts`.
- Se corrigió `app/app/+html.tsx` para incluir los nodos de hidratación y estilos que Expo Router aporta al render web. También se corrigieron incompatibilidades de tipos preexistentes en `Themed.tsx` y `ExternalLink.tsx`.
- Se completó Registro de socio en `app/app/register.tsx`: trabajador/administrador puede crear la cuenta, elegir plan y promo, registrar el monto realmente cobrado y seleccionar efectivo, crédito, débito o transferencia. El endpoint `POST /api/admin/socios` crea usuario, membresía, QR y pago dentro de una transacción.
- Se agregó `app/app/prices.tsx` para que solo el administrador edite los precios base; el personal autorizado puede consultarlos al registrar. Los valores iniciales son $599 mensual, $4,599 anual y $899 familiar mensual. Los precios se persisten mediante `GET/PUT /api/precios`; las membresías históricas conservan el monto que se cobró en su momento.
- El API valida y guarda los cuatro métodos de pago. Se actualizó `backend/Database/schema.sql` y se agregó la migración `backend/Database/migrations/20261130_add_pricing_and_payment_methods.sql` para bases existentes.

### Verificaciones realizadas

- `npx expo install --check`: dependencias compatibles con el SDK instalado.
- `npx expo config --type public`: configuración de Expo válida, incluyendo SecureStore.
- `npx tsc --noEmit`: compilación de tipos de la app correcta, sin errores.
- `npx expo export --platform web` y `npx expo export --platform ios`: exportaciones correctas; el bundle iOS se generó para Expo Go.
- Validación visual en navegador a 390 × 844 px: Login, modal de recuperación, navegación a Inicio/Promos y validación de campos vacíos.
- En la validación inicial, antes de levantar la API, las solicitudes del frontend a membresía, aforo y promociones recibieron conexión rechazada; los estados de error se mostraron correctamente. El login y el flujo integrado se verificaron posteriormente (ver “Verificación integrada”).
- `dotnet build --no-restore` en `backend/Api`: compilación correcta, 0 errores y 0 advertencias.
- Prueba local de la API en modo en memoria:
  - Login del socio de prueba: correcto.
  - `GET /api/membresias/mia`: correcto; devolvió membresía, QR y días restantes.
  - `GET /api/promos`: correcto; devolvió una promoción.
- Las pruebas directas de API anteriores no comprobaban por sí mismas la conexión desde Expo Go; la validación posterior desde Expo Web se registra en “Verificación integrada”.

### Verificación integrada — 30 nov 2026

- Se configuró `app/.env.local` con la IP local actual de la computadora (`192.168.100.170:5222`); el archivo está ignorado por Git y no debe subirse.
- La API se ejecutó en modo en memoria, escuchando en `0.0.0.0:5222`. Desde Expo Web se verificó el inicio de sesión y el recorrido por Mi Membresía/QR, aforo y Promos con respuestas de la API.
- Se verificaron los endpoints de check-in/check-out: el aforo subió a 1 y volvió a 0. También se comprobaron las respuestas 401 sin token y 403 al solicitar una ruta exclusiva de trabajador con una cuenta de socio.
- El Perfil se abrió desde la navegación de la app y mostró los datos del usuario y su membresía consultados a la API.
- `npx tsc --noEmit`: correcto tras integrar Perfil. `dotnet test --no-restore` en `backend/Api.Tests`: 4 pruebas superadas, 0 fallidas.
- `dotnet test backend/Api.Tests --no-restore`: 12 pruebas superadas, incluidas altas, registro de los cuatro métodos, monto cobrado y actualización/validación de precios. Estas pruebas unitarias usan repositorios en memoria; no sustituyen la comprobación de integración SQL.
- En un iPhone con Expo Go, conectado a la misma Wi-Fi, se abrió la app desde el servidor Expo (puerto 8082), se inició sesión y cargaron las pantallas con datos de la API. La API permanece en el puerto 5222; ambos puertos cumplen funciones distintas.

---

## 3. Avance de Paul — 28 nov 2026

### 3.1 Endpoints de Accesos y Aforo (RF05, RF07, RF08)

- **Responsable:** Paul Urías Sámano.
- Se creó `backend/Api/Controllers/AccesosController.cs` con 4 endpoints:
  - `POST /api/accesos/check-in`: recibe `CheckInRequest` (`CodigoQr`), busca la membresía por QR, crea un registro en `Accesos` con `FechaHoraSalida = null` y devuelve `ApiResponse<AccesoDto>`.
  - `POST /api/accesos/check-out`: recibe `CheckOutRequest` (`CodigoQr`), busca el acceso activo (sin salida) de esa membresía, registra `FechaHoraSalida = DateTime.UtcNow` y devuelve `ApiResponse<AccesoDto>`.
  - `GET /api/accesos/activos`: devuelve `ApiResponse<List<AccesoDto>>` con todos los accesos que tienen `FechaHoraSalida` nula (socios dentro ahora).
  - `GET /api/aforo`: devuelve `ApiResponse<int>` con el conteo de accesos activos (socios dentro ahora).
- Se creó `backend/Api/Services/AccesosService.cs` con la interfaz `IAccesosService` y la implementación `AccesosService`:
  - `CheckInAsync(codigoQr)`: valida que el QR exista, crea el acceso y lo persiste vía repositorio.
  - `CheckOutAsync(codigoQr)`: busca el acceso abierto del QR, cierra la salida y actualiza vía repositorio.
  - `GetActivosAsync()`: filtra accesos con salida nula y los mapea a `AccesoDto`.
  - `GetAforoAsync()`: cuenta accesos con salida nula.
- Se creó `backend/Api/Repositories/IAccesosRepository.cs` con la interfaz del repositorio:
  - `GetByIdAsync(id)`, `AddAsync(acceso)`, `UpdateAsync(acceso)`, `GetMembresiaByQrAsync(codigoQr)`, `GetActivosAsync()`, `GetAforoAsync()`.
- **DTOs nuevos:**
  - `CheckOutRequest.cs`: request con `CodigoQr` (con `[Required]`).
  - `AforoDto.cs`: contiene `SociosDentro` (int).

### 3.2 CRUD de Promociones (RF06, RF11)

- **Responsable:** Paul Urías Sámano.
- Se creó `backend/Api/Controllers/PromosController.cs` con 4 endpoints:
  - `GET /api/promos`: devuelve solo las promociones vigentes (`ApiResponse<List<PromoDto>>`).
  - `POST /api/promos`: crea una nueva promoción y devuelve `ApiResponse<PromoDto>` con HTTP 201.
  - `PUT /api/promos/{id}`: actualiza una promoción existente; devuelve 400 si no existe.
  - `DELETE /api/promos/{id}`: elimina una promoción; devuelve 400 si no existe.
- Se creó `backend/Api/Services/PromosService.cs` con la interfaz `IPromosService` y la implementación `PromosService`:
  - `GetVigentesAsync()`: consulta el repositorio por promos vigentes y las mapea a `PromoDto`.
  - `CrearAsync(dto)`: crea un `Promo` desde el DTO, lo persiste y devuelve el DTO con el Id asignado.
  - `ActualizarAsync(id, dto)`: busca la promo por id, actualiza sus campos y persiste.
  - `EliminarAsync(id)`: busca la promo por id y la elimina del repositorio.
- Usa el `IPromoRepository` existente (creado por Jose en Semana 2) con métodos `GetVigentesAsync()`, `GetByIdAsync(id)`, `AddAsync(promo)`, `UpdateAsync(promo)`, `DeleteAsync(id)`.

### 3.3 Panel del Dueño — Ventas (RF12)

- **Responsable:** Paul Urías Sámano.
- Se creó `backend/Api/Controllers/DuenoController.cs` con 1 endpoint:
  - `GET /api/dueno/ventas?periodo=dia|semana|mes`: devuelve `ApiResponse<VentasResumenDto>` con el total de ventas del periodo, membresías activas y socios dentro.
- Este endpoint es la única ruta de resumen del dueño; no se mantiene un `GET /api/dueno/resumen` duplicado.
- Se creó `backend/Api/Services/DuenoService.cs` con la interfaz `IDuenoService` y la implementación `DuenoService`:
  - `GetResumenAsync(periodo)`: consulta `IPagoRepository.GetTotalAsync(periodo)` para el monto total, `IMembresiaRepository.CountActivasAsync()` para membresías activas e `IAccesosRepository.CountActivosAsync()` para socios dentro.
- **Dependencias:** requiere `IPagoRepository` (pendiente de implementación para SQL Server), `IMembresiaRepository` y `IAccesosRepository`.

### 3.4 Pruebas unitarias

- **Responsable:** Paul Urías Sámano.
- Se creó el proyecto de pruebas `backend/Api.Tests/` con xUnit.
- Se creó `backend/Api.Tests/AccesosServiceTests.cs`:
  - `FakeAccesosRepository`: implementación en memoria del repositorio de accesos para pruebas, con una membresía de prueba (`CodigoQr = "QR123"`).
  - `CheckIn_WithValidQr_ReturnsOkAndAddsAcceso`: verifica que un check-in con QR válido devuelve `Ok = true`, crea el acceso con `MembresiaId = 1` y el aforo sube a 1.
  - `CheckOut_WithExistingAcceso_ClosesAcceso`: verifica que un check-out tras un check-in devuelve `Ok = true` y `FechaHoraSalida` no es nula.

### 3.5 Resumen de archivos creados por Paul

| Archivo | Tipo | Descripción |
|---|---|---|
| `Controllers/AccesosController.cs` | Controller | check-in, check-out, activos, aforo |
| `Controllers/PromosController.cs` | Controller | CRUD de promociones |
| `Controllers/DuenoController.cs` | Controller | Resumen de ventas del dueño |
| `Services/AccesosService.cs` | Service + Interface | Lógica de accesos y aforo |
| `Services/PromosService.cs` | Service + Interface | CRUD de promociones |
| `Services/DuenoService.cs` | Service + Interface | Resumen de ventas |
| `Repositories/IAccesosRepository.cs` | Interface | Contrato del repositorio de accesos |
| `Models/DTOs/CheckOutRequest.cs` | DTO | Request para check-out |
| `Models/DTOs/AforoDto.cs` | DTO | Socios dentro (int) |
| `Api.Tests/AccesosServiceTests.cs` | Tests | Pruebas unitarias de AccesosService |

**Commit:** `4d2fbf6` — *"Semana 3: Implementación de Accesos, Promos y Dueno (Paul)"*

---
## 4. Avances del Proyecto – Diseño de Interfaces (UI/UX)

- **Responsable:** Erika Daniela Verdugo Rodríguez
- **Entregable:** Diseño de pantallas en Figma listas para implementación.
- **Estado:** Completado (revisión final el 29 de noviembre de 2026)
- **Archivo de Figma:** https://www.figma.com/design/4uWpHA8HcAKkDGmX9VR4f2/Lynx-Gym

### Pantallas (8 + 1 modal)

1. Login ("Acceso · Forma") — correo + contraseña, "¿Olvidaste tu contraseña?", botón "Iniciar Sesión".
2. Mi Membresía ("Inicio · LYNX GYM") — "Hola, Alex", membresía activa, QR, vence en 22 días, aforo 28/60.
3. Promos ("Promociones · LYNX GYM") — 3 tarjetas de promo.
4. Recepción · Escáner QR — control de acceso, aforo en vivo, acceso permitido.
5. Administración · Gestionar Membresía — asignar/renovar membresía.
6. Promociones · Detalle de bienvenida — 25% en tu primer mes.
7. Registrar socio — formulario (nombre, correo, contraseña, plan, promo).
8. Perfil — datos del socio, membresía, cerrar sesión.
+ Modal "Acceso · Olvidaste tu contraseña" — ventanita "Consulta en recepción para recuperar tu acceso.", botón "Entendido".

### Cambios aplicados en la revisión final (29 nov 2026)

- Gestionar Membresía: fechas por contrato — "Fecha Inicio" dice "Hoy", "Fecha Expiración" dice "Automática", sin selectores manuales de fecha; texto de ayuda actualizado.
- "¿Olvidaste tu contraseña?": modal con prototipo (clic abre la ventanita centrada, "Entendido" la cierra). No tiene endpoint: es solo informativa, el socio consulta en recepción.
- Escáner: barra de navegación del trabajador — Escanear (activa) / Registrar / Promos, con los iconos correctos (regalo en Promos, persona en Registrar).
- Sistema visual: tema oscuro, fuente Inter, fondo `#0c0e0d`, texto `#f2f4ee`, gris `#92988e` y tarjeta `#171b17`. La paleta guinda de Figma se aplica por función: acento `#af090b`, acción primaria `#9f0608`, estado activo/borde `#7c080a` y superficies profundas `#2a0001`, con acentos dorados `#fc0`. Pantallas de 390×844.
- Archivo renombrado de "Sin título" a "Lynx Gym".

### Lo que sigue siendo de ejemplo (se sustituye por datos de la API)

- El QR es una imagen de demostración: la app debe dibujar el QR fijo real que viene de `GET /api/membresias/mia`.
- Los textos de las promos son ejemplos: las promos reales vienen de `GET /api/promos`.
- "Hola, Alex", el aforo y el vencimiento son datos de ejemplo.

### Pendiente para Semana 4 (no de esta semana)

- Pantalla Usuarios (lista) del administrador, como entrada a Gestionar Membresía.
- Conexiones de prototipo de las pestañas del trabajador y del administrador.
- Pantallas del dueño: Panel, Ventas, Usuarios y Promos.

## 5. Pendientes de Semana 3

- [x] Recibir/revisar los diseños de Figma y confirmar con Erika las pantallas y campos del flujo del socio. Revisado y cerrado el 29 nov (8 pantallas + modal, ver §4).
- [x] Integrar y probar con la API el cliente Axios para Login, Mi Membresía/QR, Promos y Aforo desde Expo Web.
- [x] Configurar `app/.env.local` con la IP local actual; no subir ese archivo al repositorio.
- [x] Confirmar que la API puede escuchar en la interfaz de red local (`0.0.0.0:5222`).
- [x] Probar desde un iPhone con Expo Go: conexión por Wi-Fi, inicio de sesión y carga de pantallas con datos de la API.
- [x] Verificar autorización: JWT, respuesta 401 sin token y 403 al acceder como socio a una ruta exclusiva de trabajador.
- [x] Implementar y probar Perfil con datos obtenidos de la API.
- [x] Definir precios base y opciones de método de pago; la app solo registrará el pago, no lo procesará.
- [x] Implementar Registrar socio con creación transaccional de usuario, membresía y pago.
- [x] Implementar precios editables por administrador/dueño y persistencia SQL Server.
- [x] Confirmar e integrar con Paul `GET /api/aforo`; implementado en `AccesosController.cs` como `GET /api/aforo` → `ApiResponse<int>` (commit `4d2fbf6`).
- [x] Probar el recorrido integrado: login → membresía y QR → promociones → aforo.
- [x] Corregir las incompatibilidades de tipos en `app/components/Themed.tsx` y `app/components/ExternalLink.tsx`; `npx tsc --noEmit` pasa.
- [x] Actualizar este documento conforme se completen tareas durante la semana.
- [ ] Aplicar la migración y validar los endpoints contra SQL Server. La instancia local `MSSQLSERVER` está instalada, pero al último intento seguía detenida; Windows negó iniciar el servicio desde esta sesión. El backend ya queda configurado para usar SQL Server por defecto.

---

## 6. Entregable esperado

Una app Expo conectada a la API que permita al socio iniciar sesión, consultar su membresía con QR fijo, vigencia y días restantes, ver promociones vigentes y consultar el aforo. El flujo debe probarse con la API y, cuando sea posible, desde Expo Go en un dispositivo.

---

## Fuentes

- [Cronograma de trabajo](cronograma.md), sección Semana 3.
- [Contratos Models/DTOs de Semana 2](semana-2-models-dtos.md).
- [README de la app](../app/README.md), configuración para conectar con la API.
- Código de integración: `app/src/services/api.ts` y `app/src/services/authToken.ts`.
