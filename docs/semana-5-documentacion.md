# Lynx Gym — Documentación Semana 5

**Equipo:** LYNXWARE  
**Materia:** Programación de Dispositivos Móviles J303  
**Objetivo:** Cierre final, mejoras solicitadas por el profesor y entrega.

## Cambios incorporados

### Historial de actividad del socio

El perfil del socio ahora consulta su historial de entradas y salidas mediante el endpoint
`GET /api/usuarios/mia/actividad`.

La información mostrada incluye:

- Entradas y salidas registradas.
- Duración de cada visita.
- Tiempo registrado el día actual.
- Tiempo registrado durante la semana actual.
- Promedio de duración por visita.
- Cantidad de visitas completadas.
- Cantidad de visitas de la semana.

El historial utiliza los registros almacenados en `dbo.Accesos`. Cuando el socio continúa dentro
del gimnasio, su salida aparece como activa y la duración se calcula con la hora actual.

### Administración dinámica de planes

El administrador puede:

- Crear planes con nombre, identificador, duración y precio.
- Modificar un plan existente.
- Desactivar un plan.
- Eliminar un plan.

Los endpoints disponibles son:

- `GET /api/precios`
- `POST /api/precios`
- `PUT /api/precios/{id}`
- `DELETE /api/precios/{id}`

El registro de socios muestra solamente los planes activos y usa su duración para calcular la
fecha final de la membresía.

## Migración de base de datos

Ejecutar antes de usar SQL Server:

```text
backend\Database\migrations\20261208_dynamic_membership_plans.sql
```

La migración crea o adapta `dbo.PreciosMembresia` con:

- `Id`
- `Tipo`
- `Nombre`
- `DuracionDias`
- `Monto`
- `Activo`

También elimina la restricción antigua que limitaba `Membresias.Tipo` a mensual, anual o familiar.

Configuración comprobada localmente:

- Servidor: `(localdb)\MSSQLLocalDB`
- Base de datos: `LynxGym`
- Tablas: `Usuarios`, `Promos`, `Membresias`, `Accesos`, `Pagos`, `PreciosMembresia`

## Validación

- Backend compilado sin errores.
- Aplicación validada sin errores de TypeScript.
- 27 pruebas backend aprobadas.
- Esquema y migración aplicados en SQL Server LocalDB.
- Datos iniciales preparados para mensual, anual y familiar.

## Pendiente para demostración

1. Iniciar la API.
2. Iniciar Expo.
3. Registrar o iniciar sesión con una cuenta de cada rol.
4. Demostrar el flujo de socio: historial y duración.
5. Demostrar el flujo de administrador: crear, modificar y desactivar un plan.
6. Demostrar entrada, salida, aforo y ventas.
