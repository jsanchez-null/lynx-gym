# Lynx Gym — Documentación de Semana 4

**Proyecto:** Lynx Gym — Equipo LYNXWARE  
**Materia:** Programación de Dispositivos Móviles J303 — Ejercicio 19-20  
**Fechas tentativas:** lunes 7 – domingo 13 de diciembre de 2026  
**Objetivo:** completar los flujos del trabajador y del dueño.  
**Estado:** avance iniciado el 3 de diciembre de 2026, antes del inicio previsto de la semana.

---

## 1. Responsables

De acuerdo con el reparto del proyecto y el [cronograma](cronograma.md):

- **Erika Daniela Verdugo Rodríguez:** responsable asignada del frontend de Semana 4 (escáner, gestión y panel).
- **José Carlos Sánchez Castro:** apoyo en la implementación e integración de esas pantallas.
- **Paul Urías Sámano:** responsable del backend de accesos, promociones y ventas.

La responsabilidad asignada a Erika se conserva; este registro distingue su responsabilidad de la colaboración de implementación de José Carlos.

## 2. Avance de frontend — 3 dic 2026

- Se agregó navegación de inicio según el rol: socio, trabajador o administrador.
- Se creó la pantalla del trabajador para escanear QR, registrar entrada o salida y consultar/actualizar el aforo. Incluye ingreso manual de código como alternativa a la cámara.
- Se integró `expo-camera` y se configuró el permiso de cámara; no se solicita permiso de audio.
- Se creó la pantalla de gestión de promociones para personal autorizado, con consulta de promociones vigentes y acciones de crear, editar y eliminar.
- Se creó el panel del administrador/dueño con selector de periodo (día, semana o mes), ventas, membresías activas y socios dentro.
- Se añadieron tipos y operaciones del cliente API para accesos, promociones y resumen de ventas.
- Se corrigió el cierre de sesión con una ruta explícita `/login`, evitando la ambigüedad entre los índices del login y las pestañas.
- El aforo del socio ahora se actualiza al enfocar la pantalla y cada 15 segundos mientras permanece visible.

## 3. Verificación

- `npx tsc --noEmit` en `app/`: correcto.
- `npx expo config --type public` en `app/`: correcto; el plugin de cámara se reconoce.
- `npx expo export --platform web` en `app/`: correcto.
- Se inició la API en modo en memoria para pruebas por la red local, sin escribir en SQL Server. Se verificaron login de trabajador, check-in (aforo de 0 a 1), check-out (aforo de 1 a 0), resumen del dueño y creación/eliminación de una promoción temporal.
- Se inició Metro para Expo Go en el puerto local 8082 y respondió por Wi-Fi.
- En la vista web se comprobó que cerrar sesión navega a `/login`; también se verificó que Mi Membresía refleje un check-in hecho desde otra sesión durante el refresco automático.
- La pantalla del dueño y la de gestión de promociones se abrieron con una cuenta de prueba de administrador.
- El usuario confirmó una prueba completa en su teléfono con Expo Go: escaneo y registro de entrada/salida, actualización del aforo, cierre de sesión, registro de socio y panel del administrador; todo funcionó con cuentas y datos de demostración en memoria.
- La base SQL local no tiene registros de membresías, accesos, promociones o pagos, por lo que la prueba de punta a punta contra datos persistidos en SQL Server sigue pendiente.

## 3.5 Avance de backend y base de datos (Paul) — 4 dic 2026

- **Responsable:** Paul Urías Sámano.
- **Validaciones de negocio en Accesos (`backend/Api/Services/AccesosService.cs`):**
  - Se agregó validación de estado y vigencia de la membresía en `CheckInAsync`: ahora rechaza el acceso si la membresía no está `"activa"` (por ejemplo, `"suspendida"`) o si `FechaFin < hoy` (membresía vencida), además de validar que el código QR no venga vacío y normalizar espacios en `CheckInAsync` y `CheckOutAsync`.
- **Robustez en Promos y Panel del Dueño:**
  - `backend/Api/Services/PromosService.cs`: se normalizaron con `Trim()` los campos `Titulo` y `Descripcion` al crear/actualizar promociones, y se agregó manejo de error `SqlException` (`547`, restricción de llave foránea) en `EliminarAsync` para devolver un mensaje claro cuando una promoción está asignada a una membresía existente en lugar de un error 500.
  - `backend/Api/Controllers/DuenoController.cs`: se estableció `"mes"` como valor por defecto y normalización en el parámetro de consulta `periodo` en `GET /api/dueno/ventas`.
- **Pruebas unitarias (`backend/Api.Tests/`):**
  - `AccesosServiceTests.cs`: se actualizó `FakeAccesosRepository` con membresías activa, vencida y suspendida, y se agregaron pruebas para rechazar check-in con membresía vencida, suspendida y check-out sin acceso activo.
  - `PromosServiceTests.cs`: se agregaron pruebas unitarias para creación, listado de vigentes, rechazo de fechas inválidas, actualización y eliminación de promociones.
  - `DuenoServiceTests.cs`: se agregaron pruebas unitarias para `GetResumenAsync` con periodos `"dia"`, `"semana"`, `"mes"` y rechazo de periodo inválido.
  - Resultado de `dotnet test backend/Api.Tests --no-build --verbosity normal`: **22 pruebas totales, 22 correctas, 0 fallidas**.
- **Base de datos SQL Server (`(localdb)\MSSQLLocalDB` / `LynxGym`):**
  - Se aplicó la migración `backend/Database/migrations/20261130_add_pricing_and_payment_methods.sql` y `backend/Database/seed.sql`.
  - Se verificaron las 6 tablas (`Accesos`, `Membresias`, `Pagos`, `PreciosMembresia`, `Promos`, `Usuarios`), los 3 usuarios base (`admin@lynxgym.com`, `trabajador@lynxgym.com`, `socio@lynxgym.com`), los 3 precios base en `PreciosMembresia`, el índice único filtrado `UX_Accesos_Membresia_Activo` y la restricción `CK_Pagos_Metodo` (4 métodos: `efectivo`, `credito`, `debito`, `transferencia`).

## 3.6 Avance de backend — Lista y detalle administrativo de socios (José Carlos) — 4 dic 2026

- **Responsable:** José Carlos Sánchez Castro.
- Se definieron los contratos en `backend/Api/Models/DTOs/AdminSocioDtos.cs`: `SocioResumenDto`, `UltimoPagoDto` y `SocioDetalleDto` (membresía, último pago y últimos accesos).
- Se ampliaron los repositorios (`IUsuarioRepository`, `IPagoRepository`, `IAccesosRepository` y sus implementaciones `InMemory` y `Sql`) con `GetSociosAsync()`, `GetUltimoPagoPorMembresiaAsync()` y `GetUltimosPorMembresiaAsync()`.
- Se implementaron `ObtenerSociosResumenAsync()` y `ObtenerDetalleSocioAsync(int usuarioId)` en `UsuarioService.cs` y se expusieron en `UsuariosController.cs` (`GET /api/usuarios/socios` y `GET /api/usuarios/socios/{id}`) protegidos para `trabajador,administrador`.
- Se agregaron pruebas unitarias en `backend/Api.Tests/Week4AdminSociosTests.cs`.

## 3.7 Avance de frontend — Pantalla de usuarios y detalle de socio (Erika Daniela) — 4 dic 2026

- **Responsable:** Erika Daniela Verdugo Rodríguez.
- Se agregaron `SocioResumenDto`, `UltimoPagoDto`, `SocioDetalleDto`, `obtenerSociosResumen()` y `obtenerDetalleSocio(id)` en `app/src/services/api.ts`.
- Se creó `app/app/users.tsx`: lista de socios con buscador por nombre o correo, estado de membresía y navegación hacia el detalle.
- Se creó `app/app/member-detail.tsx`: detalle completo del socio con datos de usuario, plan de membresía, promo o "Sin promo", vigencia, último pago y últimos accesos.
- Verificación TypeScript en `app/`: `tsc --noEmit` ejecutado con 0 errores.

## 3.8 Verificación integral y SQL Server (Paul) — 4 dic 2026

- **Responsable:** Paul Urías Sámano.
- Se insertaron registros de prueba persistidos en `(localdb)\MSSQLLocalDB` (`LynxGym`): 1 promoción vigente (`Promo de bienvenida`), membresía activa para `Alex Socio` (`LYNX-3-DEMOQR01`) y su pago registrado en `Pagos`.
- `dotnet test backend/Api.Tests --verbosity normal`: **25 pruebas totales, 25 correctas, 0 fallidas**.

## 4. Pendientes de Semana 4

- [x] Coordinar con José Carlos los endpoints y DTOs que requiere la lista y el detalle administrativo de socios (membresía, último pago y accesos).
- [x] Completar la pantalla de usuarios y la navegación hacia el detalle de socio, en cuanto estén disponibles esos contratos de API.
- [x] Probar los flujos con datos persistidos en SQL Server una vez que haya registros de prueba para membresías, pagos, promociones y accesos.
- [x] Actualizar este documento conforme se complete la integración y las pruebas.

## Fuentes

- [Cronograma de trabajo](cronograma.md), división de responsabilidades y Semana 4.
- [Documentación de Semana 3](semana-3-documentacion.md), diseños y pendientes previos.
