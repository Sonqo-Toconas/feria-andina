# Base de datos del catálogo

## Objetivo

Este esquema inicial implementa únicamente las tablas `usuarios` y `productos` del modelo relacional acordado en M2. La migración no crea pedidos ni líneas de pedido. Está preparada para PostgreSQL y debe revisarse antes de aplicarse.

## Tablas

### `usuarios`

Almacena cooperativas y compradores con un identificador `INTEGER GENERATED ALWAYS AS IDENTITY`, nombre, correo, marcador/hash de contraseña, rol y fecha de creación. El nombre no puede estar vacío. El correo se almacena en minúsculas y sin espacios externos; el formato del correo se valida en el backend. El rol solo puede ser `cooperativa` o `comprador`.

### `productos`

Cada producto tiene una cooperativa propietaria, nombre, descripción opcional, precio, stock, estado activo y fechas de creación y actualización. El nombre no puede estar vacío. Precio y stock no pueden ser negativos; el precio además excluye `NaN` e infinitos. `actualizado_en` tiene un valor inicial, pero su mantenimiento posterior corresponde al backend: no hay triggers.

La FK `productos.cooperativa_id` referencia `usuarios(id)` con `ON DELETE RESTRICT`; por lo tanto, una cuenta con productos asociados no puede eliminarse físicamente. La baja de productos se representa con `activo = FALSE`. Que la cuenta referenciada tenga rol `cooperativa` es una validación de negocio del backend, no una restricción de esta migración.

## Restricciones e índices

- PK identity en ambas tablas.
- `usuarios`: checks de nombre no vacío, correo normalizado y rol permitido.
- Índice único `usuarios_email_normalizado_uq` sobre `lower(btrim(email))` para garantizar unicidad sin distinguir mayúsculas.
- `productos`: FK restrictiva a usuarios, check de nombre no vacío, check de precio finito/no negativo y check de stock no negativo.
- Restricción `UNIQUE (id, cooperativa_id)` en productos, reservada para futuras FK compuestas de `detalle_pedido`.
- Índice parcial `productos_activos_por_cooperativa_id_idx` sobre `(cooperativa_id, id)` para listar productos activos de una cooperativa en orden de ID.
- No se agregan triggers ni tablas de pedidos.

## Aplicación manual

Ejecutar desde la raíz del repositorio. Estos comandos se documentan para su revisión y uso posterior; no se ejecutaron al preparar este cambio.

En desarrollo:

```sh
psql -X -h 127.0.0.1 -p 5432 -U feria_app -W -d feria_andina -v ON_ERROR_STOP=1 -f api/db/migrations/001_catalogo.sql
psql -X -h 127.0.0.1 -p 5432 -U feria_app -W -d feria_andina -v ON_ERROR_STOP=1 -f api/db/seeds/001_catalogo_demo.sql
```

En pruebas, ejecutar los mismos archivos contra la base independiente:

```sh
psql -X -h 127.0.0.1 -p 5432 -U feria_test -W -d feria_andina_test -v ON_ERROR_STOP=1 -f api/db/migrations/001_catalogo.sql
psql -X -h 127.0.0.1 -p 5432 -U feria_test -W -d feria_andina_test -v ON_ERROR_STOP=1 -f api/db/seeds/001_catalogo_demo.sql
```

Desarrollo y pruebas reciben el mismo esquema y los mismos datos de demostración, pero son bases separadas: aplicar los archivos en una no modifica la otra. La migración y el seed están destinados a una base recién inicializada. No son idempotentes: la migración falla si ya existen las tablas y el seed falla ante correos duplicados. El seed no elimina ni sobrescribe registros existentes. No aplicar estos comandos en una base con datos que se deban conservar.

El seed asigna fechas fijas para que sus datos sean repetibles y resuelve las claves de cooperativa por los correos ficticios, nunca por IDs codificados. Los tres correos usan el dominio reservado `example.test`. `NO_AUTENTICABLE_SEED` es un marcador deliberadamente inválido, no una contraseña ni un hash aceptable: la futura autenticación debe rechazar explícitamente estas cuentas mientras conserven ese marcador.

## Consultas de verificación

### Cantidades de cuentas

```sql
SELECT rol, count(*) AS cantidad
FROM usuarios
GROUP BY rol
ORDER BY rol;
```

En una base recién cargada se esperan dos cooperativas y un comprador.

### Cantidades y relaciones por cooperativa

```sql
SELECT
	usuarios.email,
	count(productos.id) AS total,
	count(productos.id) FILTER (WHERE productos.activo) AS activos,
	count(productos.id) FILTER (WHERE NOT productos.activo) AS inactivos,
	count(productos.id) FILTER (
		WHERE productos.activo AND productos.stock = 0
	) AS activos_sin_stock
FROM usuarios
LEFT JOIN productos ON productos.cooperativa_id = usuarios.id
WHERE usuarios.rol = 'cooperativa'
GROUP BY usuarios.id, usuarios.email
ORDER BY usuarios.email;
```

El seed aporta 26 productos (25 activos y 1 inactivo) para `cooperativa.puna@example.test`, y 5 (4 activos y 1 inactivo) para `cooperativa.quebrada@example.test`: 31 en total, 29 activos y 2 inactivos. Puna Clara tiene dos productos activos sin stock y Quebrada Viva tiene uno.

### Productos activos ordenados por ID

```sql
SELECT usuarios.email, productos.id, productos.nombre, productos.precio, productos.stock
FROM productos
JOIN usuarios ON usuarios.id = productos.cooperativa_id
WHERE productos.activo = TRUE
ORDER BY usuarios.email, productos.id;
```

### Comprobación de relaciones huérfanas

```sql
SELECT productos.id, productos.cooperativa_id
FROM productos
LEFT JOIN usuarios ON usuarios.id = productos.cooperativa_id
WHERE usuarios.id IS NULL;
```

La consulta debe devolver cero filas; la FK impide crear esa relación inválida.

## Verificación de restricciones

Primero se pueden inspeccionar las definiciones registradas:

```sql
SELECT conrelid::regclass AS tabla, conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid IN ('usuarios'::regclass, 'productos'::regclass)
ORDER BY tabla, conname;

SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE tablename IN ('usuarios', 'productos')
ORDER BY tablename, indexname;
```

Para probar el comportamiento, usar una base de pruebas desechable ya inicializada. Ejecutar cada intento inválido de forma aislada dentro de `BEGIN` y finalizar con `ROLLBACK`; el resultado esperado es un error de restricción. No hacer estas pruebas en desarrollo con datos que deban conservarse.

- Insertar un usuario con nombre vacío, correo vacío/no normalizado o rol distinto de `cooperativa` y `comprador`: debe fallar por `CHECK`.
- Insertar un correo ya existente en su forma normalizada: debe fallar por unicidad. Una variante en mayúsculas también puede fallar antes por la restricción `CHECK` de normalización, antes de comprobarse la unicidad.
- Insertar un producto con nombre vacío, precio negativo, `NaN` o stock negativo: debe fallar por `CHECK`. `Infinity` y `-Infinity` pueden ser rechazados al convertir el valor a `NUMERIC(12,2)`, antes de evaluar el `CHECK`.
- Insertar un producto con `cooperativa_id` inexistente: debe fallar por FK.
- Eliminar una cooperativa que tenga productos: debe fallar por `ON DELETE RESTRICT`.
- Insertar precio cero o stock cero: debe aceptarse; ambos son valores permitidos.

## Diferencias entre desarrollo y pruebas

`feria_andina` es la base de desarrollo y `feria_andina_test` es una base independiente para pruebas. Ambas deben inicializarse explícitamente con la misma migración; el seed solo se aplica donde se necesiten datos de demostración. Las operaciones de prueba y sus transacciones no deben apuntar accidentalmente a desarrollo. Este cambio no lee variables `.env` ni configura conexiones de aplicación.

## Limitaciones y pendientes

- No se implementan `pedidos` ni `detalle_pedido`; la restricción única de productos deja preparada una referencia compuesta futura.
- La asignación de productos a usuarios con rol `cooperativa`, la validación del formato del correo y las reglas de autenticación pertenecen al backend.
- El marcador del seed no es autenticable y deberá rechazarse en la futura implementación de login.
- No hay triggers; el backend debe actualizar `actualizado_en` al modificar productos.
- No hay capa de versionado/seguimiento de migraciones ni reversión automatizada.
- La migración no es idempotente y el seed está diseñado para bases recién inicializadas; no repara ni actualiza datos existentes.
