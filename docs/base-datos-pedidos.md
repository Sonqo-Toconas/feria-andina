# Base de datos de pedidos — Feria Andina

## Objetivo

La migración `002_pedidos.sql` completa el modelo relacional de pedidos diseñado en M2 y respalda la persistencia de `POST /api/pedidos`. Crea `pedidos` y `detalle_pedido` dentro de una transacción.

Esta migración **no es idempotente** y requiere que `001_catalogo.sql` se haya aplicado previamente. No crea datos de demostración. Durante M4.3 se aplicó y el esquema se verificó estructuralmente en las bases de desarrollo y pruebas. La ejecución M4.8 usó la base de pruebas ya inicializada; no volvió a ejecutar las migraciones ni probó su aplicación desde cero.

## Tablas y campos

### `pedidos`

| Campo | Tipo | Nulabilidad y valor predeterminado | Propósito |
|---|---|---|---|
| `id` | `INTEGER GENERATED ALWAYS AS IDENTITY` | No nulo; PK | Identificador del pedido. |
| `comprador_id` | `INTEGER` | No nulo | Usuario comprador. |
| `cooperativa_id` | `INTEGER` | No nulo | Usuario responsable de atenderlo. |
| `estado` | `VARCHAR(20)` | No nulo; `recibido` | Estado actual: `recibido`, `preparado` o `entregado`. |
| `confirmado_en` | `TIMESTAMPTZ` | No nulo; `CURRENT_TIMESTAMP` | Instante de confirmación. |
| `preparado_en` | `TIMESTAMPTZ` | Admite `NULL` | Instante de preparación. |
| `entregado_en` | `TIMESTAMPTZ` | Admite `NULL` | Instante de entrega. |

### `detalle_pedido`

| Campo | Tipo | Nulabilidad y valor predeterminado | Propósito |
|---|---|---|---|
| `pedido_id` | `INTEGER` | No nulo | Pedido al que pertenece la línea. |
| `producto_id` | `INTEGER` | No nulo | Producto de la línea. |
| `cooperativa_id` | `INTEGER` | No nulo | Garantiza que el pedido y el producto corresponden a la misma cooperativa. |
| `cantidad` | `INTEGER` | No nulo | Unidades confirmadas, estrictamente positivas. |
| `precio_unitario` | `NUMERIC(12,2)` | No nulo | Precio histórico finito, no negativo y expresado con precisión decimal exacta. |

No se almacenan subtotal ni total. Se derivan de las líneas con aritmética exacta decimal: `cantidad * precio_unitario` y la suma de esos subtotales.

## Claves y restricciones

- `pedidos.id` es la clave primaria identity.
- `pedidos_comprador_fk` y `pedidos_cooperativa_fk` referencian `usuarios(id)` con `ON DELETE RESTRICT`.
- `pedidos_id_cooperativa_uq` declara `UNIQUE (id, cooperativa_id)` para que el detalle pueda referenciar ambas columnas.
- `pedidos_estado_valido_ck` limita el estado a los tres valores admitidos.
- `pedidos_comprador_distinto_cooperativa_ck` impide que comprador y cooperativa sean el mismo usuario.
- `pedidos_fechas_estado_coherentes_ck` requiere fechas explícitamente nulas para `recibido`, fecha de preparación informada y entrega nula para `preparado`, y ambas fechas informadas para `entregado`.
- `pedidos_preparado_no_antes_confirmado_ck` impide una fecha de preparación anterior a la confirmación.
- `pedidos_entregado_no_antes_preparado_ck` impide una fecha de entrega anterior a la preparación y requiere que esta última esté informada cuando hay fecha de entrega.
- `detalle_pedido_pk` es la clave primaria compuesta `(pedido_id, producto_id)`, por lo que un producto aparece como máximo una vez en cada pedido.
- `detalle_pedido_pedido_cooperativa_fk` referencia `(pedidos.id, pedidos.cooperativa_id)` y `detalle_pedido_producto_cooperativa_fk` referencia `(productos.id, productos.cooperativa_id)`. Ambas usan `ON DELETE RESTRICT` y garantizan que la línea use la cooperativa del pedido y del producto.
- `detalle_pedido_cantidad_positiva_ck` exige `cantidad > 0`.
- `detalle_pedido_precio_finito_no_negativo_ck` exige precio mayor o igual a cero y excluye explícitamente `NaN`, `Infinity` y `-Infinity`.

Las FK son compatibles con `001_catalogo.sql`: `usuarios.id` y `productos.id` son `INTEGER`; `productos.cooperativa_id` también es `INTEGER`; y la migración 001 declara `UNIQUE (productos.id, productos.cooperativa_id)`, clave requerida por la FK compuesta del detalle. Esta migración no modifica esas tablas.

Las restricciones `CHECK` validan el estado y las fechas presentes en una fila. No demuestran por sí solas la secuencia histórica de cambios de estado ni impiden saltos o retrocesos entre actualizaciones.

## Índices

- `pedidos_comprador_historial_idx` sobre `(comprador_id, confirmado_en DESC, id DESC)`: permite recuperar el historial del comprador en orden descendente estable.
- `pedidos_cooperativa_listado_idx` sobre `(cooperativa_id, confirmado_en DESC, id DESC)`: permite listar los pedidos de una cooperativa con el mismo orden estable.
- `pedidos_entregados_fecha_idx` sobre `entregado_en`, parcial para `estado = 'entregado'`: reduce el conjunto indexado para consultas y reportes por fecha de entrega.
- `detalle_pedido_producto_idx` sobre `(producto_id, pedido_id)`: facilita consultar/agrupar líneas por producto y acceder al pedido asociado.

No se duplican índices de la PK de `pedidos`, de `pedidos_id_cooperativa_uq`, de `detalle_pedido_pk` ni de la restricción única `(productos.id, productos.cooperativa_id)` ya declarada por la migración 001. PostgreSQL crea índices para PK y UNIQUE; no crea automáticamente índices para todas las columnas que referencian las FK.

## Diagrama entidad-relación

```mermaid
erDiagram
    USUARIOS ||--o{ PEDIDOS : compra
    USUARIOS ||--o{ PEDIDOS : gestiona
    PEDIDOS ||--o{ DETALLE_PEDIDO : contiene
    PRODUCTOS ||--o{ DETALLE_PEDIDO : incluye

    USUARIOS {
        integer id PK
    }
    PRODUCTOS {
        integer id PK
        integer cooperativa_id FK
    }
    PEDIDOS {
        integer id PK
        integer comprador_id FK
        integer cooperativa_id FK
        varchar estado
        timestamptz confirmado_en
        timestamptz preparado_en
        timestamptz entregado_en
    }
    DETALLE_PEDIDO {
        integer pedido_id PK, FK
        integer producto_id PK, FK
        integer cooperativa_id FK
        integer cantidad
        numeric precio_unitario
    }
```

La relación de detalle con pedido es obligatoria para cada línea. La base no puede garantizar con estas restricciones que cada pedido tenga al menos una línea.

## Garantías de PostgreSQL

- IDs y unicidad de las claves primarias y únicas.
- Existencia de usuarios, pedidos y productos referenciados, y prevención de su borrado cuando haya dependencias, mediante FK restrictivas.
- Valores de estado permitidos, comprador diferente de cooperativa y correspondencia de fechas con el estado almacenado.
- Orden cronológico de las fechas que estén informadas.
- Una sola línea por producto y pedido, cantidad positiva y precio finito no negativo.
- Correspondencia de cooperativa entre pedido, línea y producto.

## Responsabilidades pendientes del backend

- Verificar que las cuentas tengan los roles de comprador y cooperativa apropiados.
- Garantizar que cada pedido confirmado tenga al menos una línea.
- Agrupar los productos del carrito por cooperativa y crear un pedido por cooperativa.
- Coordinar la confirmación atómica de todo el carrito.
- Bloquear productos durante la confirmación y descontar el stock.
- Obtener precios históricos desde PostgreSQL, no confiar en precios del cliente.
- Mantener inmutables las líneas confirmadas.
- Autorizar el acceso a pedidos según comprador o cooperativa propietaria.
- Validar las transiciones permitidas entre estados, sin saltos ni retrocesos.

Esta etapa no incorpora triggers, procedimientos almacenados ni autenticación.

## Aplicación manual

Los comandos siguientes documentan la aplicación manual de la migración; no se ejecutaron como parte de M4.8. Ejecutarlos desde la raíz del repositorio con `psql` disponible. `-W` solicita la contraseña de forma interactiva; no escribirla en el comando ni guardarla en este documento. No aplicar el seed del catálogo de nuevo.

Desarrollo, después de haber aplicado `001_catalogo.sql` a `feria_andina`:

```sh
psql -X -h 127.0.0.1 -p 5432 -U feria_app -W -d feria_andina -v ON_ERROR_STOP=1 -f api/db/migrations/002_pedidos.sql
```

Pruebas, después de haber aplicado `001_catalogo.sql` a la base independiente `feria_andina_test`:

```sh
psql -X -h 127.0.0.1 -p 5432 -U feria_test -W -d feria_andina_test -v ON_ERROR_STOP=1 -f api/db/migrations/002_pedidos.sql
```

Aplicar la migración por separado en cada base. La transacción hace que la creación de tablas e índices se confirme como una unidad. La migración no es idempotente: si ya se crearon sus tablas, volver a aplicarla fallará. No usar estos comandos en una base sin la migración 001 ni en una base con un esquema incompatible.

## Consultas de verificación

Inspeccionar las restricciones de ambas tablas:

```sql
SELECT conrelid::regclass AS tabla, conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid IN ('pedidos'::regclass, 'detalle_pedido'::regclass)
ORDER BY tabla, conname;
```

Inspeccionar índices de pedidos y líneas:

```sql
SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE tablename IN ('pedidos', 'detalle_pedido')
ORDER BY tablename, indexname;
```

Buscar líneas sin pedido o producto correspondiente, o con cooperativa distinta:

```sql
SELECT detalle_pedido.pedido_id, detalle_pedido.producto_id, detalle_pedido.cooperativa_id
FROM detalle_pedido
LEFT JOIN pedidos
	ON pedidos.id = detalle_pedido.pedido_id
	AND pedidos.cooperativa_id = detalle_pedido.cooperativa_id
LEFT JOIN productos
	ON productos.id = detalle_pedido.producto_id
	AND productos.cooperativa_id = detalle_pedido.cooperativa_id
WHERE pedidos.id IS NULL OR productos.id IS NULL;
```

La consulta debe devolver cero filas; las FK compuestas evitan crear esas relaciones inválidas.

Consultar pedidos sin líneas para detectar una regla que debe garantizar la aplicación:

```sql
SELECT pedidos.id
FROM pedidos
LEFT JOIN detalle_pedido ON detalle_pedido.pedido_id = pedidos.id
WHERE detalle_pedido.pedido_id IS NULL;
```

Esta consulta puede devolver pedidos: la ausencia de líneas no está prohibida por la migración y debe prevenirse en el backend.

## Casos de integridad para pruebas

Probar cada inserción/actualización inválida de forma aislada en una base de pruebas; verificar el error esperado y revertir la transacción de prueba. No realizar estas pruebas en desarrollo con datos que deban conservarse.

- Aceptar pedido `recibido` sin fechas de preparación ni entrega; aceptar `preparado` con preparación informada y entrega nula; aceptar `entregado` con ambas fechas informadas y en orden.
- Rechazar un estado desconocido, comprador igual a cooperativa, combinaciones incoherentes de estado/fechas y fechas fuera de orden.
- Rechazar referencias a usuarios inexistentes y borrar usuarios referenciados por pedidos.
- Aceptar una línea cuyo pedido y producto comparten cooperativa; rechazar pedido/producto de cooperativas distintas y referencias inexistentes.
- Rechazar cantidad cero o negativa, precio negativo, `NaN`, `Infinity` y `-Infinity`; aceptar cantidad positiva y precio cero.
- Rechazar dos líneas con el mismo producto para el mismo pedido; aceptar el mismo producto en pedidos diferentes.
- Rechazar el borrado de pedidos con líneas y de productos con líneas.
- Confirmar que la migración no impide pedidos sin líneas; la prueba de creación de pedidos del backend debe verificar que el servicio no los confirme.
- Verificar que las restricciones de fila no se traten como garantía de secuencia histórica: probar en el backend que no se permitan saltos ni retrocesos de estado.

## Riesgos y limitaciones

### Verificación automatizada M4.8

La evidencia `docs/evidencias/m4/resultado-integracion.txt` registra seis pruebas automatizadas de restricciones PostgreSQL, aprobadas dentro de las 22 pruebas de pedidos: se insertó un pedido/detalle válido y se revirtió la transacción; se rechazó cantidad cero por `detalle_pedido_cantidad_positiva_ck`; se aceptó precio cero; se rechazó la FK compuesta cuando pedido y producto pertenecían a cooperativas distintas; se rechazó un estado `recibido` con fecha de preparación por `pedidos_fechas_estado_coherentes_ck`; y se rechazó stock negativo por `productos_stock_no_negativo`. Las pruebas se ejecutaron con transacciones aisladas y sus cambios se revirtieron.

Esto es distinto de la verificación estructural de M4.3, que comprobó el esquema después de aplicar las migraciones, y de las comprobaciones manuales originalmente enumeradas en este documento. No se afirma que esas comprobaciones manuales se hayan ejecutado. M4.8 tampoco volvió a ejecutar las migraciones.

- La ejecución M4.8 verificó casos seleccionados contra PostgreSQL en la base de pruebas ya migrada; no constituye una prueba de migración desde cero ni cubre todas las restricciones enumeradas aquí.
- Esta migración presupone que los objetos y restricciones de `001_catalogo.sql` están presentes y son compatibles.
- No se garantiza aquí la existencia de al menos una línea por pedido, los roles, las transiciones históricas, autorización, atomicidad del carrito, concurrencia de stock ni inmutabilidad posterior a la confirmación; son responsabilidades del backend en esta etapa.
- La migración no incluye mecanismo de seguimiento ni reversión automatizada.