# Lynx Gym — Documentación de Semana 3

**Proyecto:** Lynx Gym — Equipo LYNXWARE (Paul Urías Sámano, José Carlos Sánchez Castro y Erika Daniela Verdugo Rodríguez)  
**Materia:** Programación de Dispositivos Móviles J303 — Ejercicio 19-20  
**Fechas tentativas:** lunes 30 de noviembre – domingo 6 de diciembre de 2026  
**Objetivo:** construir el flujo del socio: iniciar sesión, consultar membresía y QR, ver aforo y promociones, y conectar las pantallas con la API.  
**Estado de este registro:** avance previo al inicio de la semana, actualizado el 29 de noviembre de 2026. La semana comienza el 30 de noviembre; los pendientes no se consideran terminados.

---

## 1. Alcance y responsables

- **Erika:** frontend y pantallas del socio, según el diseño de Figma: Login, Mi Membresía, Promos y Aforo.
- **José Carlos:** backend de usuarios y membresías; apoyo para conectar la app con la API. Preparó el cliente Axios de la app mientras espera los diseños.
- **Paul:** backend de promociones y aforo, y base de datos según la división acordada.
- **Equipo:** probar el flujo integrado del socio y acordar cualquier ajuste a los contratos de la API.

El alcance viene de [docs/cronograma.md](cronograma.md). El contrato compartido de respuestas `{ ok, data, error }` y los DTOs se describe en [docs/semana-2-models-dtos.md](semana-2-models-dtos.md).

---

## 2. Avance previo — 29 nov 2026

### Cliente de API para React Native y Expo

- **Responsable:** José Carlos Sánchez Castro.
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

### Verificaciones realizadas

- `npx expo install --check`: dependencias compatibles con el SDK instalado.
- `npx expo config --type public`: configuración de Expo válida, incluyendo SecureStore.
- `dotnet build --no-restore` en `backend/Api`: compilación correcta, 0 errores y 0 advertencias.
- Prueba local de la API en modo en memoria:
  - Login del socio de prueba: correcto.
  - `GET /api/membresias/mia`: correcto; devolvió membresía, QR y días restantes.
  - `GET /api/promos`: correcto; devolvió una promoción.
- `npx tsc --noEmit` para la app no terminó correctamente por errores de tipos preexistentes en `app/components/Themed.tsx` (`props` no existe en los tipos de `Text` y `View`). Se debe resolver o confirmar con el equipo antes de usar el chequeo completo como validación final.
- Estas pruebas fueron locales; todavía no prueban la conexión desde Expo Go en un teléfono ni el flujo desde pantallas.

---

## 3. Pendientes de Semana 3

- [ ] Recibir/revisar los diseños de Figma y confirmar con Erika las pantallas y campos del flujo del socio.
- [ ] Integrar el cliente Axios con Login, Mi Membresía, Promos y Aforo cuando estén disponibles las pantallas.
- [ ] Configurar `.env.local` localmente con la IP correcta de la computadora; no subir ese archivo al repositorio.
- [ ] Confirmar que la API pueda escucharse en la red local y probar la conexión desde Expo Go en un teléfono.
- [ ] Verificar el flujo de autorización: rutas protegidas con JWT y respuestas visibles para errores 401/403 o falta de conexión.
- [ ] Confirmar e integrar con Paul `GET /api/aforo`; al 29 de noviembre el endpoint de aforo no aparece entre los controladores implementados del repositorio.
- [ ] Probar el recorrido completo: login → membresía y QR → promociones → aforo.
- [ ] Corregir o acordar el estado de los errores TypeScript en `app/components/Themed.tsx` y repetir el chequeo de tipos.
- [ ] Actualizar este documento conforme se completen tareas durante la semana.

---

## 4. Entregable esperado

Una app Expo conectada a la API que permita al socio iniciar sesión, consultar su membresía con QR fijo, vigencia y días restantes, ver promociones vigentes y consultar el aforo. El flujo debe probarse con la API y, cuando sea posible, desde Expo Go en un dispositivo.

---

## Fuentes

- [Cronograma de trabajo](cronograma.md), sección Semana 3.
- [Contratos Models/DTOs de Semana 2](semana-2-models-dtos.md).
- [README de la app](../app/README.md), configuración para conectar con la API.
- Código de integración: `app/src/services/api.ts` y `app/src/services/authToken.ts`.
