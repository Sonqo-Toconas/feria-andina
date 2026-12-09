# Integración de pedidos con PostgreSQL real

## Alcance P021

P021 agrega pruebas de integración para `POST /api/pedidos` con Vitest, Supertest, Express, el servicio y repositorio reales de pedidos y PostgreSQL mediante `node-postgres`. Las identidades HTTP son exclusivamente fixtures inyectadas por las pruebas.

Esta implementación no habilita autenticación real, no modifica reglas de negocio ni ejecuta migraciones o seeds.

## Configuración segura

La suite carga únicamente `api/.env.test` mediante `readFileSync` y `parseEnv`. Antes de crear el pool exige:

- `NODE_ENV=test`
- `DB_HOST=127.0.0.1`
- `DB_PORT=5432`
- `DB_NAME=feria_andina_test`
- `DB_USER=feria_test`

No carga `api/.env` ni usa `process.env` como fuente alternativa de credenciales. Tras conectar verifica `current_database()`, `current_user`, las cuatro tablas y el nivel de aislamiento efectivo. Una falla aborta la suite. No se muestran contraseñas ni contenidos del entorno.

## Arquitectura de pruebas

La aplicación Express se construye en memoria. Cada app recibe el servicio real, el repositorio real de pedidos y un resolvedor de identidad tipado. Cada suite dispone de su propio pool de integración. Supertest gestiona un servidor HTTP temporal para la solicitud; no hace falta iniciar manualmente el servidor de Feria Andina ni reservar un puerto fijo.

El pool exclusivo se construye con los parámetros ya validados y opciones soportadas por la versión instalada de `node-postgres`: máximo de 10 conexiones, timeout de conexión de 2 segundos, `lock_timeout` de 8 segundos y `statement_timeout` de 15 segundos. Las esperas internas están acotadas a 5 segundos, las solicitudes HTTP a 20 segundos y Vitest a 40 segundos. Estos límites dejan margen para liberar bloqueos, esperar el fin efectivo del servicio y limpiar. No se modifica la configuración global de PostgreSQL ni `crearPool` de producción.

La suite conserva la integración existente de catálogo. Vitest ejecuta ambos archivos de forma secuencial mediante `fileParallelism: false`.

## Fixtures y limpieza

Cada ejecución crea cuentas y productos con UUID en sus identificadores semánticos y usa `INSERT RETURNING` para registrar IDs reales. No se reutilizan ni modifican usuarios o productos del seed.

Antes de borrar, la limpieza registra los IDs de los pedidos cuyos compradores son fixtures propias. Elimina únicamente:

1. Detalles asociados a los IDs de pedidos registrados.
2. Pedidos de compradores fixtures propios.
3. Productos registrados por las fixtures.
4. Usuarios registrados por las fixtures.

Todas las consultas usan parámetros. No se usa `TRUNCATE`, `DROP`, borrado global, reinicio de secuencias ni modificación de restricciones. El bloqueo exterior de transacciones no se usa para revertir operaciones independientes del servicio. La limpieza confirma por SQL que las filas propias desaparecieron y verifica que no queden detalles asociados a los IDs de pedidos registrados. `afterAll` espera primero las solicitudes y las operaciones pendientes de `confirmarCarrito`; si no se completa esa espera, no empieza a limpiar. Las secuencias de identidad pueden avanzar aunque una fixture sea eliminada o una transacción sea revertida.

## Persistencia comprobada

Las pruebas exitosas consultan pedidos, detalle, comprador, cooperativa, precio histórico, cantidad, total y stock desde PostgreSQL. Los casos rechazados comparan pedidos, detalles y stock antes y después de la solicitud. Los importes se reciben y verifican como cadenas decimales; no se convierten a `Number`.

## Sincronización concurrente — correcciones P021.2

I14 inicia efectivamente ambas solicitudes. La primera adquiere `SELECT ... FOR UPDATE`, registra su PID y mantiene una barrera controlada; una promesa explícita señaliza cuándo la segunda conexión obtiene su PID. `pg_blocking_pids` debe mostrar específicamente la espera antes de liberar la barrera. I15 mantiene la desactivación en una conexión y observa los bloqueos desde otra conexión independiente. I16 permite una inserción y descuento real; una señal explícita indica cuándo la segunda conexión obtuvo su PID, y `pg_blocking_pids` verifica el bloqueo antes del fallo controlado. Las tres pruebas consultan `current_setting('transaction_isolation')` dentro de cada transacción participante.

Las promesas HTTP se registran y sus rechazos se gestionan inmediatamente. Las barreras se liberan en `finally`; después, `Promise.allSettled` espera todas las solicitudes iniciadas y la instrumentación de prueba espera la finalización efectiva de cada llamada a `confirmarCarrito`. Un timeout HTTP por sí solo no se toma como prueba de que el servicio dejó de ejecutar consultas. La limpieza no comienza hasta completar ese drenaje.

I13 usa un decorador tipado sobre el repositorio real con dos productos. Inserta y descuenta realmente dentro de la transacción, verifica las escrituras previas y el primer descuento desde el cliente transaccional, y provoca el segundo descuento antes de COMMIT. Desde otra conexión se comprueba rollback y restauración de ambos stocks.

## Casos implementados

| Identificador | Cobertura | Resultado requerido |
|---|---|---|
| I01 / CB02 | Stock exacto | 201, DTO completo, 1 pedido y 1 línea, stock cero |
| I02 / CB20 | Consumo parcial | 201 y stock final uno |
| I03 / CB10 | Dos cooperativas | un pedido por cooperativa, asociaciones e importes exactos |
| I04 / CB11 | Precio cero | 201, total y precio histórico `0.00`, stock descontado |
| I05 / CB14, CB21 | Entradas inválidas | 400 y cero escrituras/cambios |
| I06 / CB12 | Producto duplicado | 400 `PRODUCTO_DUPLICADO` |
| I07 / CB01, CB03 | Stock cero/exceso | 409 `STOCK_INSUFICIENTE`, stock intacto |
| I08 / CB04, CB05 | Insuficiencia posterior | 409 y atomicidad entre una o varias cooperativas |
| I09 / CB06 | Producto inexistente | 404 y ausencia de escrituras parciales |
| I10 / CB07 | Producto inactivo | 409 y stock/pedidos intactos |
| I11 / CB14 | Cantidad/precio máximos | 201 y total decimal exacto sin `Number` |
| I12 / CB15 | Propietario comprador | 403 y ausencia de escrituras |
| I13 / CB09, CB18 | Rollback real controlado | exclusivamente 500 `ERROR_INTERNO` y estado original después del rollback |
| I14 / CB16 | Última unidad concurrente | 201 + 409, un pedido y stock cero |
| I15 / CB17 | Desactivación concurrente | 409 `PRODUCTO_NO_DISPONIBLE` después de confirmar la desactivación bajo READ COMMITTED |
| I16 / CB22 | Primera compra revertida | primera rechazada, segunda confirmada, un pedido final |

La suite también incluye transacciones independientes para las restricciones de pedido válido, cantidad cero, precio cero, FK compuesta de cooperativa, fechas coherentes y stock negativo. Un helper adquiere el cliente, comprueba `BEGIN` y ejecuta un único `ROLLBACK` en `finally`; descarta el cliente si falla el inicio o rollback, preserva el error primario y registra el secundario. En los casos válidos, se verifican las filas antes de revertir.

## Comandos

Desde `api/`:

```sh
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
npm.cmd run test:integration
```

`npm test` no incluye `tests/integracion/`; `npm run test:integration` usa `vitest.integracion.config.ts`.

## Estado P021.2

P021.2 incorpora señales deterministas de PID en I14/I16, observación independiente en I15, aislamiento por transacción, drenaje de solicitudes y operaciones, transacciones de restricción seguras, pool propio con límites declarativos y limpieza limitada a IDs propios. También refuerza las aserciones de I01, I03, I10 e I16. Son correcciones implementadas en los tests; no equivalen a una ejecución ni a una verificación real de persistencia, limpieza o concurrencia en PostgreSQL.

## Verificación M4.8 — 9 de diciembre de 2026

La evidencia de `docs/evidencias/m4/resultado-integracion.txt` registra una ejecución real de `npm.cmd run test:integration` contra `feria_andina_test`, con el usuario `feria_test`. El comando terminó con código de salida 0: **22 pruebas de pedidos y 10 de catálogo aprobadas, 32 en total en 2 archivos**, en 2,36 segundos. Quedaron verificadas en PostgreSQL real las pruebas I01–I16 de la tabla anterior, incluidas persistencia, rollback y sincronización concurrente, además de seis pruebas automatizadas independientes de restricciones.

Las seis pruebas de restricciones verificaron: inserción válida de pedido y detalle con rollback de limpieza; rechazo de cantidad cero por `detalle_pedido_cantidad_positiva_ck`; aceptación de precio cero; rechazo de cooperativa incorrecta por `detalle_pedido_producto_cooperativa_fk`; rechazo de estado/fechas incoherentes por `pedidos_fechas_estado_coherentes_ck`; y rechazo de stock negativo por `productos_stock_no_negativo`. Las pruebas ejecutan transacciones propias y revierten sus fixtures; no equivalen a las comprobaciones manuales originalmente descritas para M4.3.

TypeScript (`npm.cmd run typecheck`) y compilación (`npm.cmd run build`) finalizaron correctamente. Las pruebas ordinarias (`npm.cmd test`) aprobaron **138 pruebas en 8 archivos**. La base y el usuario efectivos fueron `feria_andina_test` y `feria_test`. Los conteos antes y después fueron idénticos: usuarios 3, productos 31, pedidos 0 y `detalle_pedido` 0. Esta documentación registra la ejecución conservada en la evidencia; no se volvió a ejecutar la integración para actualizarla.

CB19 continúa pospuesto: no se simula ni se presenta como verificada una pérdida real de comunicación durante `COMMIT`. Esta ejecución tampoco incorpora autenticación real ni idempotencia persistente.

## Cierre de verificación M4 — 9 de diciembre de 2026

La [evidencia final](evidencias/m4/verificacion-final.txt) confirma typecheck y compilación de backend y frontend, 142 pruebas ordinarias de backend en 9 archivos, 32 pruebas PostgreSQL en 2 archivos (22 de pedidos y 10 de catálogo) y 100 pruebas frontend en 8 archivos; todos los comandos finalizaron con código 0. Las 138 pruebas ordinarias citadas en la sección M4.8 son históricas, previas a SEG01–SEG04. La verificación final no cambia el alcance de integración descrito aquí ni convierte la suite en prueba de autenticación real, despliegue o migración desde cero.

## Limitaciones

- Las pruebas requieren `.env.test`, PostgreSQL y la base de pruebas inicializada previamente con migraciones y seed; la ejecución M4.8 se realizó contra esa base existente y no prueba migraciones desde cero.
- No se validan credenciales reales ni se accede al entorno de desarrollo.
- Los resultados esperados I13-I16 no son alternativa flexible: I13 exige únicamente HTTP 500 `ERROR_INTERNO`; I14 exige 201/409; I15 exige 409 `PRODUCTO_NO_DISPONIBLE`; I16 exige 500/201 con un único detalle asociado al pedido del segundo comprador.
- Los resultados esperados I13-I16 pasaron en la ejecución M4.8 registrada.
- La verificación corresponde al dataset y la versión de PostgreSQL disponibles en esa ejecución; no prueba otros motores/versiones.
