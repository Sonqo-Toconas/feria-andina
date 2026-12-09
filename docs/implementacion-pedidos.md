# Implementación del servicio transaccional de pedidos

## P018 — Endpoint HTTP de confirmación

P018 conecta `POST /api/pedidos` con el servicio transaccional aprobado, sin modificarlo. La respuesta exitosa tiene status `201` y la forma `{ "data": { "pedidos": [...] } }`. Los importes se conservan como strings decimales; el servicio agrupa el carrito y puede devolver un pedido por cooperativa.

Solicitud de ejemplo:

```json
{
	"productos": [
		{ "productoId": 18, "cantidad": 2 },
		{ "productoId": 27, "cantidad": 1 }
	]
}
```

Respuesta de ejemplo para los dos productos solicitados, agrupados en pedidos de sus respectivas cooperativas:

```json
{
	"data": {
		"pedidos": [
			{
				"id": 101,
				"compradorId": 31,
				"cooperativaId": 4,
				"estado": "recibido",
				"confirmadoEn": "2026-12-09T12:00:00.000Z",
				"preparadoEn": null,
				"entregadoEn": null,
				"moneda": "ARS",
				"lineas": [
					{
						"productoId": 18,
						"cantidad": 2,
						"precioUnitario": "62000.00",
						"subtotal": "124000.00"
					}
				],
				"total": "124000.00"
			},
			{
				"id": 102,
				"compradorId": 31,
				"cooperativaId": 8,
				"estado": "recibido",
				"confirmadoEn": "2026-12-09T12:00:00.000Z",
				"preparadoEn": null,
				"entregadoEn": null,
				"moneda": "ARS",
				"lineas": [
					{
						"productoId": 27,
						"cantidad": 1,
						"precioUnitario": "14500.50",
						"subtotal": "14500.50"
					}
				],
				"total": "14500.50"
			}
		]
	}
}
```

`crearApp(repositorioProductos, dependenciasPedidos)` recibe explícitamente `ServicioPedidos` y un resolvedor de identidad confiable. La segunda dependencia conserva compatibilidad con las llamadas existentes a `crearApp(repositorioProductos)`. `server.ts` construye el repositorio y servicio de pedidos reutilizando el mismo pool PostgreSQL del catálogo; no crea un pool adicional. La aplicación no abre conexiones ni escucha puertos al importarse.

Orden HTTP para `POST /api/pedidos`: resolver identidad; validar identidad y rol; autorizar `comprador`; validar `Content-Type`; parsear JSON con límite de 32768 bytes; rechazar body vacío; invocar controlador; adaptar errores de pedidos. El router se monta antes de `express.json` global, por lo que JSON malformado anónimo responde `401` y un rol cooperativa responde `403` sin parsear el body. `application/json; charset=utf-8` se admite.

Mientras no exista autenticación real, el servidor inyecta un resolvedor que devuelve ausencia de identidad: todos los POST reales responden `401 NO_AUTENTICADO`. No se aceptan IDs desde body, query o cabeceras, ni se autentica al comprador demo. Las identidades válidas o no autorizadas se inyectan solo en las pruebas HTTP. Estas pruebas no habilitan pedidos desde el frontend.

Errores conforme a la sección 6.3 de [API de pedidos](api-pedidos.md):

| HTTP | Código |
|---|---|
| 400 | `SOLICITUD_INVALIDA`, `PRODUCTO_DUPLICADO` |
| 401 | `NO_AUTENTICADO` |
| 403 | `ROL_NO_AUTORIZADO` |
| 404 | `PRODUCTO_NO_ENCONTRADO` |
| 409 | `PRODUCTO_NO_DISPONIBLE`, `STOCK_INSUFICIENTE`, `CONFLICTO_CONCURRENTE` |
| 413 | `CUERPO_DEMASIADO_GRANDE` |
| 415 | `TIPO_CONTENIDO_NO_ADMITIDO` |
| 500 | `ERROR_INTERNO` |

Los errores siguen `{ "error": { "code": "...", "message": "...", "details": [] } }` con los mensajes exactos del contrato. `productoId` solo se incluye para errores que lo permiten; errores desconocidos, del parser o del driver no exponen detalles internos. Si los headers ya se enviaron, el manejador delega el error.

Pruebas ordinarias con Vitest y Supertest, usando servicios y repositorios dobles tipados; no conectan a PostgreSQL. Desde `api/`, resultados reales de P018:

- `npm.cmd run typecheck`: aprobado.
- `npm.cmd run build`: aprobado.
- `npm.cmd test`: 127 pruebas aprobadas en 8 archivos, incluidas 24 pruebas HTTP nuevas. Este es el resultado histórico de P018 y la línea base previa a P020.

No se ejecutó `npm.cmd run test:integration`; no se accedió a PostgreSQL. La suite HTTP valida la integración Express-servicio con dobles, no la atomicidad/concurrencia real ni el despliegue. La autenticación, las rutas GET/PATCH de pedidos, la idempotencia persistente y la integración del frontend siguen fuera de alcance.

## P020 — casos borde de stock

Resultados reales de esta ejecución desde `api/`:

- `npm.cmd run typecheck`: aprobado.
- `npm.cmd run build`: aprobado.
- `npm.cmd test`: 138 pruebas aprobadas en 8 archivos, 11 más que la línea base P018.
- `npm.cmd test -- --run tests/pedidos.servicio.test.ts`: 31 pruebas aprobadas.

Se incorporaron pruebas unitarias identificadas para stock cero/exacto/excedido, insuficiencia en carritos de una y varias cooperativas, respuesta parcial, producto inactivo, precio cero, duplicados, consumo parcial y cantidades negativas/decimales. Se reforzaron las comprobaciones del pedido exacto y del carrito multicooperativa. Estas pruebas observan llamadas a dobles y secuencia transaccional; no demuestran rollback ni persistencia en PostgreSQL. No se ejecutó la suite de integración ni se conectó a PostgreSQL durante P020.

Durante M4.3, las migraciones 001 y 002 fueron aplicadas y el esquema se verificó estructuralmente en desarrollo y pruebas. Esto no significa que se ejecutaran las comprobaciones manuales originalmente documentadas. En M4.8, seis pruebas automatizadas de integración verificaron restricciones seleccionadas de pedido, detalle y stock; no se presentan como ejecución de aquellas comprobaciones manuales.

## Alcance

El servicio transaccional implementado en P017 prepara la confirmación atómica de un carrito. En esa etapa no se crearon rutas HTTP, controladores ni autenticación completa. El servicio recibe una identidad que debe provenir del contexto autenticado confiable; no la obtiene del body, query ni de cabeceras HTTP arbitrarias, y no incorpora autenticación ficticia. P018 agrega únicamente la capa HTTP descrita arriba, sin modificar este servicio, el frontend, las migraciones ni los seeds.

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

## P021 — integración PostgreSQL implementada

Se creó `api/tests/integracion/pedidos.integration.ts` para comprobar pedidos reales, persistencia, rollback, restricciones y concurrencia. La configuración usa exclusivamente `api/.env.test`, valida identidad efectiva y tablas, crea fixtures únicas y limpia solo IDs registrados. Vitest incluye catálogo y pedidos secuencialmente en `api/vitest.integracion.config.ts`.

La suite implementa I01–I16 y las garantías SQL requeridas. P021.2 añade señales explícitas para los PID, aislamiento por transacción, espera del fin real de `confirmarCarrito`, pool propio con límites declarativos, limpieza por IDs y transacciones de restricciones con liberación segura. I13 exige exclusivamente HTTP 500 `ERROR_INTERNO`; I14-I16 decoran repositorios reales y usan `pg_blocking_pids`.

## Verificación M4.8 — 9 de diciembre de 2026

La evidencia `docs/evidencias/m4/resultado-integracion.txt` registra TypeScript y compilación correctos; `npm.cmd test` aprobó **138 pruebas en 8 archivos**. La integración PostgreSQL terminó con código 0: **22 pruebas de pedidos y 10 de catálogo, 32 en 2 archivos**, en 2,36 segundos. Se verificaron I01–I16 y seis pruebas automatizadas de restricciones, con la base `feria_andina_test` y el usuario `feria_test`. Los conteos antes y después no cambiaron: 3 usuarios, 31 productos, 0 pedidos y 0 filas en `detalle_pedido`. Esta actualización documental se basa en esa evidencia y no vuelve a ejecutar la integración.

La autenticación real sigue pendiente; los éxitos de pedidos se prueban con identidades inyectadas por fixtures. No existe idempotencia persistente. CB19 conserva su posposición: no se simuló pérdida real de comunicación durante `COMMIT`. Supertest gestiona un servidor HTTP temporal; no es necesario iniciar manualmente el servidor de Feria Andina. La arquitectura y el procedimiento están documentados en [integración de pedidos](integracion-pedidos.md).

## Verificación final posterior — 9 de diciembre de 2026

La evidencia [verificacion-final.txt](evidencias/m4/verificacion-final.txt) registra el estado consolidado posterior a SEC03: backend ordinario con **142 pruebas en 9 archivos**, integración PostgreSQL con **32 pruebas en 2 archivos** (22 de pedidos y 10 de catálogo), y frontend con **100 pruebas en 8 archivos**. TypeScript y compilación de ambas aplicaciones finalizaron correctamente; todos los comandos terminaron con código 0. Las 138 pruebas ordinarias indicadas en M4.8 son el resultado histórico de esa etapa, antes de añadir las pruebas de seguridad. Las pruebas ordinarias y su repetición bajo cobertura no se suman dos veces.

## Limitaciones

- P017 no incluía endpoints HTTP; P018 incorpora únicamente `POST /api/pedidos`.
- La autenticación real permanece pendiente; mientras tanto, el servidor resuelve identidad ausente y responde `401`.
- No existe idempotencia persistente para el futuro `POST`.
- Las pruebas de esta actividad usan dobles tipados; no demuestran rollback real, bloqueo concurrente ni el resultado de una conexión perdida durante `COMMIT` en PostgreSQL.
- Las pruebas ordinarias de esta actividad usan dobles tipados; la suite de integración M4.8 verificó rollback y bloqueos concurrentes contra la base de pruebas, pero no el resultado de una conexión perdida durante `COMMIT`.
- La prueba de bloqueos, la recuperación ante carreras reales y el comportamiento del commit incierto requieren pruebas de integración posteriores contra PostgreSQL. No se conectó a una base real en P017.1.
- La ejecución M4.8 valida el dataset y la versión de PostgreSQL disponibles en esa ocasión; no prueba migraciones desde cero ni otros motores/versiones.
- No se modificaron las migraciones ni se crearon datos adicionales.
