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

## 4. Pendientes de Semana 4

- Coordinar con José Carlos los endpoints y DTOs que requiere la lista y el detalle administrativo de socios (membresía, último pago y accesos).
- Completar la pantalla de usuarios y la navegación hacia el detalle de socio, en cuanto estén disponibles esos contratos de API.
- Probar los flujos con datos persistidos en SQL Server una vez que haya registros de prueba para membresías, pagos, promociones y accesos.
- Actualizar este documento conforme se complete la integración y las pruebas.

## Fuentes

- [Cronograma de trabajo](cronograma.md), división de responsabilidades y Semana 4.
- [Documentación de Semana 3](semana-3-documentacion.md), diseños y pendientes previos.
