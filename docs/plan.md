# Plan y cierre del MVP — Feria Andina

**Módulo:** 6 — Proyecto integrador

**Fecha límite:** 9 de diciembre de 2026, 23:59
**Alcance:** recorrido funcional obligatorio; no incluye pagos, envíos, notificaciones, registro público ni recuperación de contraseñas.

## Estado comprobado al cierre del 10/12/2026

| Requisito | Estado final | Evidencia / alcance |
|---|---|---|
| RF1. Login comprador/cooperativa | Implementado | Sesiones expiran a las 8 horas; cookie `HttpOnly`; identidad y rol resueltos en el servidor; sin registro público. Pruebas HTTP de autenticación. |
| RF2. ABM de productos y stock | Implementado | CRUD lógico protegido por rol y propiedad; catálogo público conserva su consulta paginada. Pruebas HTTP y PostgreSQL. |
| RF3. Carrito y confirmación | Implementado | Carrito frontend y confirmación transaccional con precio de base de datos, validación y descuento atómico de stock. Pruebas frontend, backend e integración. |
| RF4. Estados de pedido | Implementado | Historial, detalle y transiciones secuenciales con fechas persistidas; la cooperativa propietaria es la única que puede avanzar pedidos. Pruebas HTTP e integración PostgreSQL. |
| RF5. Panel de ventas | Implementado | Resumen por producto y mes de pedidos entregados, con rango temporal y zona `America/Argentina/Jujuy`. Pruebas de servicio, HTTP e integración. |

Las cinco historias funcionales están implementadas. La interfaz incluye el flujo de compra y las vistas de gestión para cooperativas; US06 es el requisito transversal de interfaz para RF1–RF5. La verificación final del 10/12/2026 registró 303 pruebas aprobadas y lint, typecheck y build con código 0; el detalle está en [Bitácora M6](bitacora-m6.md) y [evidencia final](evidencias/m6/verificacion-final.txt).

## Roles, historias y aceptación

Las estimaciones S/M/L son tamaños relativos de trabajo, no horas ni compromisos de calendario. Todas las historias listadas son obligatorias para el MVP; P0/P1 indica orden dentro del camino crítico, no funcionalidad opcional.

| ID / prioridad / tamaño | Rol e historia | Estado al cierre |
|---|---|---|
| US01 · P0 · M | Como comprador o cooperativa, quiero iniciar y cerrar una sesión para usar las funciones de mi rol. | Implementada; pruebas de autenticación HTTP y verificación final. |
| US02 · P0 · L | Como cooperativa, quiero administrar mis productos y existencias. | Implementada; pruebas de gestión HTTP e integración PostgreSQL. |
| US03 · P0 · L | Como comprador, quiero agregar productos al carrito y confirmar una compra disponible. | Implementada; pruebas de carrito, pedidos e integración transaccional. |
| US04 · P0 · M | Como cooperativa, quiero consultar mis pedidos y avanzar su preparación y entrega. | Implementada; pruebas HTTP y regresión de ciclo de estados con PostgreSQL real. |
| US05 · P1 · M | Como cooperativa, quiero ver ventas entregadas agrupadas por producto y mes. | Implementada; pruebas de servicio, HTTP e integración PostgreSQL. |
| US06 · P0 · M | Como usuario de celular o escritorio, quiero completar el recorrido de mi rol en una interfaz simple. | Implementada; interfaz React y pruebas frontend; demo grabada según confirmación del desarrollador. |

## Sprints propuestos

No se asignan fechas intermedias ni integrantes: no hay datos para inventarlos. Ordenar el trabajo en sprints cortos, revisar el alcance al cerrar cada uno y reservar el último bloque para pruebas de integración y correcciones antes del límite.

| Sprint | Objetivo y alcance | Salida verificable |
|---|---|---|
| 1 — Identidad y catálogo | US01 y US02: migración de sesiones, login/identidad/logout, middleware de rol y propiedad; operaciones de producto y pruebas. | Sesiones expiran; una cooperativa completa ABM solo sobre sus productos; catálogo actual sin regresión. |
| 2 — Compra y cumplimiento | US03 y US04: conectar el resolver real al servicio transaccional existente; carrito/confirmación; consulta y transiciones de pedidos. | Flujo comprador completo y ciclo de estados con aislamiento entre cooperativas. |
| 3 — Ventas y cierre | US05, US06 y regresión: consultas, panel, responsive, pruebas focalizadas y gates de CI. | Recorrido obligatorio probado en frontend y PostgreSQL; lint, tipos, tests y builds verdes. |

## Consultas parametrizadas de ventas

Los dos endpoints reciben `desde` (inclusive) y `hasta` (exclusive) como fechas ISO `YYYY-MM-DD`; validan `desde < hasta`. El ID de cooperativa se toma exclusivamente de la sesión (`$3`), nunca de la query. Los parámetros se envían separados del SQL. Se convierten los límites de fecha local a instantes `TIMESTAMPTZ`, manteniendo el índice temporal y el calendario de Jujuy.

**Ventas por producto:**

```sql
SELECT dp.producto_id AS "productoId",
       pr.nombre,
       SUM(dp.cantidad)::bigint AS unidades,
       SUM(dp.cantidad::numeric * dp.precio_unitario)::numeric(30, 2)::text AS total
FROM pedidos AS p
JOIN detalle_pedido AS dp
  ON dp.pedido_id = p.id AND dp.cooperativa_id = p.cooperativa_id
JOIN productos AS pr
  ON pr.id = dp.producto_id AND pr.cooperativa_id = dp.cooperativa_id
WHERE p.cooperativa_id = $3
  AND p.estado = 'entregado'
  AND p.entregado_en >= ($1::date::timestamp AT TIME ZONE 'America/Argentina/Jujuy')
  AND p.entregado_en < ($2::date::timestamp AT TIME ZONE 'America/Argentina/Jujuy')
GROUP BY dp.producto_id, pr.nombre
ORDER BY dp.producto_id;
```

**Ventas por mes local:**

```sql
SELECT date_trunc('month', p.entregado_en AT TIME ZONE 'America/Argentina/Jujuy')::date AS mes,
       SUM(dp.cantidad)::bigint AS unidades,
       SUM(dp.cantidad::numeric * dp.precio_unitario)::numeric(30, 2)::text AS total
FROM pedidos AS p
JOIN detalle_pedido AS dp
  ON dp.pedido_id = p.id AND dp.cooperativa_id = p.cooperativa_id
WHERE p.cooperativa_id = $3
  AND p.estado = 'entregado'
  AND p.entregado_en >= ($1::date::timestamp AT TIME ZONE 'America/Argentina/Jujuy')
  AND p.entregado_en < ($2::date::timestamp AT TIME ZONE 'America/Argentina/Jujuy')
GROUP BY mes
ORDER BY mes;
```

Estas consultas agregan los importes desde `detalle_pedido.precio_unitario`, no desde el precio actual del catálogo. La etiqueta del producto se toma del catálogo vigente; si se necesita preservar también el nombre histórico, se requeriría persistirlo en la línea y queda fuera de esta propuesta.

## Ramas sugeridas

Son nombres propuestos, no ramas ni issues creados.

- `feat/m6/autenticacion-sesiones` — US01 y base de autorización.
- `feat/m6/gestion-catalogo` — US02.
- `feat/m6/flujo-pedidos` — US03 y US04.
- `feat/m6/panel-ventas` — US05.
- `feat/m6/recorrido-frontend` — US06.
- `ci/push-main` — ejecutar el workflow también ante push a `main`.

## Secuencia mínima y riesgos

1. Añadir tabla de sesiones (hash del token opaco, usuario, creación y expiración) y endpoints de autenticación; usar hash seguro de contraseña con `node:crypto` (scrypt) y cookie `HttpOnly`, `SameSite=Lax`, `Path=/api`, `Max-Age=28800`, `Secure` en producción. Conectar el resolver real; no confiar en identidad enviada por cliente.
2. Implementar CRUD protegido de productos con baja lógica y pruebas de propiedad. No cambiar la respuesta ni los parámetros del catálogo público actual.
3. Integrar carrito y `POST /pedidos` existente. Añadir consulta de pedidos y transición de estado bajo transacción; devolver 404 para recursos de otra cooperativa.
4. Añadir ambas consultas de ventas, endpoints y vistas. El conteo usa exclusivamente pedidos entregados y precios históricos.
5. Ejecutar integración PostgreSQL, pruebas frontend/backend, lint, typecheck y builds; corregir el workflow para `pull_request` y `push` a `main`.

Riesgos a resolver durante la implementación:

- El seed actual asigna `NO_AUTENTICABLE_SEED`; no sirve para probar login. Definir aprovisionamiento inicial privado y hashes reales para entornos de prueba sin añadir registro público ni publicar contraseñas.
- La migración de sesión debe añadirse después de las existentes y probarse en una base desechable ya preparada conforme al procedimiento del proyecto.
- La cookie requiere comprobar `Origin` en operaciones mutables además de `SameSite`; la sesión debe revocarse al logout y expirar en base de datos, no solo en el navegador.
- Producto y pedido de otra cooperativa deben producir 404 sin filtrar existencia. La consulta de ventas debe derivar la cooperativa de la sesión.
- La propuesta de meses usa la zona local Jujuy; los tests deben fijar límites y cambios de fecha explícitamente.
- El deadline es la fecha indicada por el requerimiento; no hay información para afirmar disponibilidad, capacidad del equipo o duración real de los sprints.

## CI al cierre

El workflow de [CI](../.github/workflows/ci.yml) declara eventos `pull_request` dirigido a `main` y `push` a `main`. Para ambos ejecuta instalación, lint, typecheck, pruebas ordinarias y build de API y web. La suite de integración PostgreSQL no forma parte del workflow. No se agrega despliegue ni se incorporan dependencias.