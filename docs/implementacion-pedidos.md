# Implementación del servicio transaccional de pedidos

## Alcance

Esta implementación prepara la confirmación atómica de un carrito. No crea rutas HTTP, controladores ni autenticación completa. El servicio recibe una identidad que debe provenir del contexto autenticado confiable; no la obtiene del body, query ni de cabeceras HTTP arbitrarias, y no incorpora autenticación ficticia. No modifica el frontend, las migraciones, los seeds ni la infraestructura existente.

## Archivos y responsabilidades

- `api/src/tipos/pedidos.ts`: contratos independientes de entrada, productos bloqueados, pedidos, líneas, DTO y repositorio.
- `api/src/errores/pedidos.errores.ts`: clase tipada para distinguir errores de negocio de fallos inesperados.
- `api/src/validaciones/pedidos.validacion.ts`: validación estricta de la entrada `unknown`.
- `api/src/utilidades/importes.ts`: conversión y operaciones monetarias exactas con `bigint`.
- `api/src/repositorios/pedidos.repositorio.ts`: operaciones SQL parametrizadas usando el cliente recibido dentro de la transacción.
- `api/src/servicios/pedidos.servicio.ts`: coordinación transaccional, validación de reglas, agrupación y construcción del DTO.
- `api/tests/pedidos.validacion.test.ts`: casos de validación estricta.
- `api/tests/importes.test.ts`: casos exactos de aritmética monetaria.
- `api/tests/pedidos.repositorio.test.ts`: parametrización, bloqueo, precio histórico y descuento defensivo.
- `api/tests/pedidos.servicio.test.ts`: flujo transaccional y errores con dobles tipados.

## Validación estricta

La entrada debe ser un objeto cuya única propiedad propia sea `productos`; una propiedad heredada no satisface ese requisito. El arreglo no puede estar vacío ni superar 100 elementos distintos. Cada elemento debe ser un objeto con únicamente `productoId` y `cantidad`; ambos campos deben ser propios y números enteros finitos entre 1 y 2147483647. Se rechazan duplicados y no se realizan conversiones implícitas.

La identidad autenticada tiene el contrato `{ usuarioId: number, rol: "comprador" | "cooperativa" }`. Antes de adquirir una conexión, el servicio exige que `usuarioId` sea un entero positivo dentro del rango PostgreSQL `INTEGER` y que el rol pertenezca a ese conjunto. La falta de identidad o una identidad inválida produce `NO_AUTENTICADO`; una identidad reconocida con rol `cooperativa` produce `ROL_NO_AUTORIZADO` antes de validar el carrito. Después de validar el carrito, PostgreSQL vuelve a verificar que el usuario exista y conserve el rol `comprador`.

## Aritmética exacta

Los precios PostgreSQL `NUMERIC(12,2)` se reciben como strings y se convierten a centavos `bigint`. Un precio válido tiene como máximo diez dígitos enteros y dos decimales. La cantidad usada en la multiplicación debe ser un entero entre 1 y 2147483647. La multiplicación y suma usan `bigint`, por lo que no dependen de `Number.MAX_SAFE_INTEGER`; los importes derivados no se limitan al rango de `NUMERIC(12,2)`.

Los precios cero se aceptan. Los negativos, formatos no finitos, exponentes, números con más de dos decimales y valores incompatibles con `NUMERIC(12,2)` se rechazan. El servicio convierte cualquier fallo interno de cálculo a `ERROR_INTERNO` y realiza rollback si ya existe una transacción.

## Flujo transaccional

1. Verificar la identidad confiable: tipo y rango de `usuarioId`, y rol reconocido.
2. Rechazar el rol de identidad `cooperativa` antes de validar el carrito.
3. Validar la forma estricta del carrito antes de adquirir conexión.
4. Obtener un solo cliente del pool y ejecutar `BEGIN`.
5. Consultar y bloquear el comprador; PostgreSQL exige que exista y su rol siga siendo `comprador`.
6. Bloquear productos por ID ascendente.
7. Verificar existencia, actividad, roles de cooperativas y stock.
8. Agrupar productos por cooperativa y ordenar cooperativas y líneas.
9. Insertar un pedido por cooperativa y sus líneas históricas.
10. Descontar stock mediante una actualización defensiva.
11. Construir el DTO exacto.
12. Ejecutar `COMMIT` una sola vez y exigir que el resultado de PostgreSQL indique `COMMIT`.
13. Devolver el resultado y liberar el cliente después de la confirmación.

El servicio confirma una única unidad lógica usando exactamente el mismo cliente para todas las operaciones. Un error posterior a `BEGIN` provoca un intento de `ROLLBACK`; un `BEGIN` fallido destruye el cliente. Si falla `ROLLBACK`, también se destruye. Después de un `COMMIT` confirmado, el cliente se libera normalmente.

Si `COMMIT` responde con el comando explícito `ROLLBACK`, esa respuesta indica que la transacción no se confirmó. En cambio, un fallo de comunicación durante `COMMIT` deja incierto el resultado: el servidor podría haber confirmado la transacción antes de perderse la respuesta. En ambos casos el servicio informa `ERROR_INTERNO`, intenta `ROLLBACK` solo como limpieza y conserva la política conservadora de descartar el cliente, incluso si el rollback responde sin error. Ante un fallo de comunicación, ese intento no demuestra que una confirmación previa no haya ocurrido. Los errores secundarios de limpieza no reemplazan el error original ni los códigos de negocio establecidos en M2.

## Bloqueos y concurrencia

El repositorio bloquea productos con `SELECT ... FOR UPDATE` y ordena por ID. También consulta comprador y cooperativas con `FOR SHARE`, y adquiere cooperativas en orden ascendente de ID. `FOR SHARE` impide que otra transacción modifique o elimine los roles verificados mientras se confirma el pedido, a diferencia de `FOR KEY SHARE`, que no impediría una actualización de la columna `rol`. Los bloqueos de usuarios se limitan a las filas verificadas y son compatibles entre lecturas concurrentes. Las operaciones de una confirmación comparten el mismo `PoolClient` transaccional. El descuento verifica `stock >= cantidad` y exige exactamente una fila modificada.

`STOCK_INSUFICIENTE` representa una condición conocida antes de escribir. `CONFLICTO_CONCURRENTE` representa una operación defensiva que no pudo actualizar exactamente una fila. Los errores SQLSTATE inesperados no se clasifican automáticamente como conflicto de stock.

La concurrencia y atomicidad deben verificarse también contra PostgreSQL real. Las pruebas actuales son unitarias con dobles y no constituyen integración.

## Códigos de error

- `NO_AUTENTICADO`: falta de identidad válida o comprador inexistente.
- `ROL_NO_AUTORIZADO`: comprador con otro rol o cooperativa propietaria sin rol cooperativa.
- `SOLICITUD_INVALIDA`: estructura o tipos inválidos del body.
- `PRODUCTO_DUPLICADO`: un producto aparece más de una vez.
- `PRODUCTO_NO_ENCONTRADO`: producto inexistente.
- `PRODUCTO_NO_DISPONIBLE`: producto inactivo.
- `STOCK_INSUFICIENTE`: stock menor que la cantidad solicitada.
- `CONFLICTO_CONCURRENTE`: actualización defensiva que no modifica exactamente la fila esperada.
- `ERROR_INTERNO`: fallo PostgreSQL o interno inesperado, sin exponer SQL, stack, credenciales ni detalles del driver.

## Pruebas implementadas

Las suites usan Vitest y dobles tipados. Cubren propiedades propias frente a heredadas, cantidades fuera de rango y el producto exacto del precio y cantidad máximos; SQL parametrizado, bloqueo de roles y productos, precio NUMERIC como string, parámetros de INSERT y descuento con distintos `rowCount`; además de identidad previa a conexión, fallos de pool, inserciones y descuentos parciales, roles, secuencia transaccional, resultado de COMMIT, errores de rollback, destrucción/liberación y uso de un único cliente.

Resultados previos de P017: **92 pruebas aprobadas en 7 archivos**, incluidas 33 pruebas nuevas.

Resultados reales de P017.1, ejecutados desde `api/`:

- `npm.cmd run typecheck`: aprobado.
- `npm.cmd run build`: aprobado.
- `npm.cmd test`: **101 pruebas aprobadas en 7 archivos**.
- La suite pasa de 92 a 101 pruebas: un incremento neto de 9, considerando la reorganización de casos existentes; no representa necesariamente 9 pruebas nuevas.

Resultados reales de P017.2, ejecutados desde `api/`:

- `npm.cmd run typecheck`: aprobado.
- `npm.cmd run build`: aprobado.
- `npm.cmd test`: **103 pruebas aprobadas en 7 archivos**.
- Respecto de P017.1, la suite aumenta en 2 pruebas netas al recuperar los dos casos transaccionales.

La suite real se ejecuta desde `api/` con:

```sh
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
```

## Hallazgos pendientes de Clean Code

Se registran para evaluación posterior durante M4, sin refactorización general en P017.1:

- Un bloque `catch` alrededor de la validación que solo vuelve a lanzar el mismo error.
- Tipos exportados sin consumidor confirmado en el código revisado, entre ellos `ErrorNegocioPedidos` y `ReintentoCommit`.
- La propiedad `pedidoId` se guarda en `operacionesPendientes`, pero no se consulta al procesarlas.
- `confirmarCarrito` concentra validación de reglas, coordinación transaccional, agrupación, persistencia y construcción del DTO; evaluar si su responsabilidad es excesiva.

## Limitaciones

- Todavía no existe un endpoint HTTP operativo de pedidos.
- La autenticación completa y la integración del contexto autenticado desde middleware permanecen pendientes.
- No existe idempotencia persistente para el futuro `POST`.
- Las pruebas de esta actividad usan dobles tipados; no demuestran rollback real, bloqueo concurrente ni el resultado de una conexión perdida durante `COMMIT` en PostgreSQL.
- La prueba de bloqueos, la recuperación ante carreras reales y el comportamiento del commit incierto requieren pruebas de integración posteriores contra PostgreSQL. No se conectó a una base real en P017.1.
- No se modificaron las migraciones ni se crearon datos adicionales.
