# Backend — API Lynx Gym (ASP.NET Core, 3 capas)

Estructura según la sección 2.3 del documento de arquitectura.

- `Controllers/` — Rutas: reciben peticiones, validan lo básico, devuelven HTTP. Sin reglas de negocio.
- `Services/` — Reglas de negocio y validaciones (ej.: no permitir check-in con membresía vencida).
- `Repositories/` — Única capa que toca la base de datos (SQL Server).
- `Models/DTOs/` — Contratos de entrada/salida de la API.
- `Auth/` — JWT: login, generación y validación de token, roles.
- `Middleware/` — Manejo de errores y respuestas estándar `{ ok, data, error }`.

Rutas principales: `/api/auth/login`, `/api/membresias/mia`, `/api/promos`,
`/api/accesos/check-in`, `/api/accesos/check-out`, `/api/aforo`, `/api/accesos/activos`,
`/api/usuarios`, `/api/admin/socios`, `/api/admin/membresias`, `/api/precios` (GET para trabajador/admin y PUT solo administrador),
`/api/dueno/ventas`, `/api/dueno/resumen`.

## SQL Server

SQL Server es el almacén requerido y `Database:UseSqlServer` está habilitado por defecto. Para una base nueva, desde la raíz del repositorio:

```powershell
sqlcmd -S localhost -E -i backend\Database\schema.sql
sqlcmd -S localhost -E -i backend\Database\seed.sql
sqlcmd -S localhost -E -i backend\Database\migrations\20261130_add_pricing_and_payment_methods.sql
```

La migración es idempotente: agrega los precios iniciales ($599 mensual, $4,599 anual y $899 familiar mensual) y amplía los métodos permitidos en `Pagos` sin borrar el historial. En bases existentes, ejecuta solo la migración. La creación del socio, membresía y pago usa una transacción SQL para que no queden registros parciales.

Con `Database:UseSqlServer=true`, usuarios, membresías, pagos, promociones, accesos, aforo y precios usan repositorios SQL Server. La instancia local `MSSQLSERVER` está instalada; hay que iniciar el servicio antes de ejecutar la API.
