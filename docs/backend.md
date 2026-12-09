# Backend inicial — Feria Andina

## Objetivo

Esta etapa establece la infraestructura HTTP y PostgreSQL del backend: configuración validada, creación explícita del pool, aplicación Express comprobable, entry point del servidor y verificaciones automatizadas. Incluye la consulta paginada del catálogo mediante `GET /api/productos` y, desde P018, la confirmación HTTP de pedidos mediante `POST /api/pedidos`. No implementa otros endpoints de pedidos ni autenticación real.

## Arquitectura inicial

- `api/src/config/entorno.ts` valida y transforma la configuración sin leer el entorno durante la importación.
- `api/src/config/baseDatos.ts` crea el pool PostgreSQL, comprueba la conexión mediante `SELECT 1` y permite cerrarlo ordenadamente.
- `api/src/app.ts` construye Express sin abrir el puerto ni crear conexiones; recibe el repositorio de productos y, para pedidos, el servicio y el resolvedor de identidad como dependencias explícitas.
- `api/src/server.ts` coordina configuración, verificación de PostgreSQL, construcción de dependencias con un pool compartido, escucha HTTP y cierre ante señales del sistema. El repositorio/servicio de pedidos reutiliza el pool del catálogo.
- `api/src/rutas/`, `api/src/controladores/`, `api/src/servicios/` y `api/src/repositorios/` separan el endpoint de catálogo por responsabilidad.
- `api/tests/` contiene pruebas de configuración y HTTP que no necesitan PostgreSQL.

Las importaciones de la aplicación y los módulos de configuración no inician procesos ni conexiones. El servidor solo inicia cuando `server.js` se ejecuta directamente.

## Confirmación de pedidos

### `POST /api/pedidos`

Recibe un carrito JSON y delega toda validación de negocio, cálculo monetario y transacción a `ServicioPedidos.confirmarCarrito`. Devuelve `201` solo tras finalizar correctamente el servicio.

```json
{
  "productos": [
    { "productoId": 18, "cantidad": 2 },
    { "productoId": 27, "cantidad": 1 }
  ]
}
```

La respuesta se envuelve bajo `data.pedidos`; los importes siguen siendo cadenas decimales:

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

La llamada a `crearApp(repositorioProductos)` sigue siendo válida para las pruebas existentes del catálogo. La configuración opcional de pedidos agrega `ServicioPedidos` y `ResolverIdentidadAutenticada`, una función confiable inyectada desde el servidor. La identidad no se deriva de datos del cliente. El orden es: resolver identidad, validar ID y rol, autorizar comprador, validar Content-Type, parser JSON de 32 KiB, rechazo de body vacío, controlador y manejador de errores de pedidos. El router se monta antes del parser global para que una petición no autenticada reciba `401` incluso si el JSON está malformado.

El servidor real usa por ahora un resolvedor que devuelve identidad ausente. Por tanto, todos los `POST /api/pedidos` al servidor responden `401 NO_AUTENTICADO` hasta que se incorpore autenticación real. No se aceptan `compradorId` en body/query ni cabeceras arbitrarias; no hay login, JWT, sesión ni usuario demo autenticado. Los éxitos HTTP se verifican solo en las pruebas mediante identidades inyectadas. Esto no significa que los compradores puedan hacer pedidos desde el frontend.

Errores del endpoint según [API de pedidos](api-pedidos.md): `400 SOLICITUD_INVALIDA` y `PRODUCTO_DUPLICADO`; `401 NO_AUTENTICADO`; `403 ROL_NO_AUTORIZADO`; `404 PRODUCTO_NO_ENCONTRADO`; `409 PRODUCTO_NO_DISPONIBLE`, `STOCK_INSUFICIENTE` y `CONFLICTO_CONCURRENTE`; `413 CUERPO_DEMASIADO_GRANDE`; `415 TIPO_CONTENIDO_NO_ADMITIDO`; `500 ERROR_INTERNO`. La forma de error es `{ "error": { "code": "...", "message": "...", "details": [] } }`. Los errores de catálogo conservan su formato anterior `{ "error": "..." }`.

Las pruebas nuevas de `tests/pedidos.http.test.ts` son ordinarias, usan Supertest/Vitest y dobles tipados, y no se conectan a PostgreSQL. Resultados históricos de P018 desde `api/`: `npm.cmd run typecheck` aprobado, `npm.cmd run build` aprobado y `npm.cmd test` con 127 pruebas aprobadas en 8 archivos (24 HTTP nuevas). No se ejecutó `npm.cmd run test:integration` en P018. La integración transaccional con PostgreSQL, autenticación real, GET/PATCH de pedidos e idempotencia quedan pendientes.

En M4.3, las migraciones 001 y 002 fueron aplicadas y el esquema se verificó estructuralmente en desarrollo y pruebas. Esta verificación no fue la ejecución de las comprobaciones manuales originalmente documentadas. En M4.8 se ejecutaron seis pruebas automatizadas de integración de restricciones seleccionadas; no se afirma que se hayan realizado aquellas comprobaciones manuales.

Resultados reales de P020 desde `api/`: `npm.cmd run typecheck` y `npm.cmd run build` aprobados; `npm.cmd test` aprobó 138 pruebas en 8 archivos. La suite enfocada `npm.cmd test -- --run tests/pedidos.servicio.test.ts` aprobó 31 pruebas. No se ejecutó integración PostgreSQL ni se accedió a una base real durante P020.

P021.1 corrigió estáticamente aislamiento, conteo aislado por escenario, solicitudes concurrentes activas, PIDs/bloqueos específicos, limpieza garantizada y persistencia reforzada. En M4.8 se verificaron estas pruebas contra PostgreSQL real; CB19 permanece pospuesto.

## Variables de entorno

Completar `api/.env` a partir de `api/.env.example`. No guardar credenciales reales en el repositorio.

| Variable | Descripción |
|---|---|
| `NODE_ENV` | `development`, `test` o `production`. |
| `PORT` | Puerto HTTP entero entre 1 y 65535. |
| `HOST` | Interfaz o nombre de host para escuchar. |
| `DB_HOST` | Host de PostgreSQL. |
| `DB_PORT` | Puerto PostgreSQL entero entre 1 y 65535. |
| `DB_NAME` | Nombre de la base de datos. |
| `DB_USER` | Usuario de conexión; se rechaza el administrador `postgres`. |
| `DB_PASSWORD` | Contraseña de conexión, fuera del control de versiones. |

Con `NODE_ENV=test`, la configuración solo acepta `DB_NAME=feria_andina_test` y `DB_USER=feria_test`.

## Compilación y ejecución

Desde `api/`:

```sh
npm run typecheck
npm run build
npm start
```

El script `start` usa el soporte nativo `--env-file` de Node.js para cargar `.env`; no se utiliza `dotenv`. La compilación genera JavaScript en `api/dist/`. Antes de escuchar HTTP, el servidor valida la configuración y ejecuta `SELECT 1`; si PostgreSQL no está disponible, no inicia. El pool tiene `connectionTimeoutMillis=5000`: limita la espera para obtener/establecer una conexión y no fija un límite general para la duración de todas las consultas.

## Pruebas

Desde `api/`:

```sh
npm test
npm run test:watch
npm run test:integration
```

Las pruebas unitarias reciben objetos de entorno explícitos y las pruebas HTTP usan Supertest sobre una aplicación Express en memoria con repositorios dobles explícitos. Las pruebas unitarias del repositorio también usan un doble del pool; ninguna de estas pruebas constituye integración con PostgreSQL ni requiere credenciales o conexión a la base.

Las suites `tests/integracion/productos.integration.ts` y `tests/integracion/pedidos.integration.ts` son distintas: usan PostgreSQL real, repositorios reales y Supertest sobre Express en memoria. Comprueban catálogo y confirmación de pedidos; no inician un servidor ni requieren puerto HTTP. `npm test` y `npm run test:watch` ejecutan únicamente pruebas ordinarias. `npm run test:integration` usa `vitest.integracion.config.ts`, incluye explícitamente ambas suites y las ejecuta secuencialmente.
Las suites `tests/integracion/productos.integration.ts` y `tests/integracion/pedidos.integration.ts` son distintas: usan PostgreSQL real, repositorios reales y Supertest sobre Express en memoria. Supertest gestiona un servidor HTTP temporal; no hace falta iniciar manualmente Feria Andina ni reservar un puerto fijo. `npm test` y `npm run test:watch` ejecutan únicamente pruebas ordinarias. `npm run test:integration` usa `vitest.integracion.config.ts`, incluye explícitamente ambas suites y las ejecuta secuencialmente.

### Configuración segura de integración

La integración lee `api/.env.test` como única fuente de configuración mediante `parseEnv` de `node:util`. No carga `.env` ni consulta valores heredados de `process.env`. El archivo debe mantenerse local y fuera del control de versiones; no copiar la configuración de desarrollo. Debe contener `NODE_ENV=test`, `DB_HOST=127.0.0.1`, `DB_PORT=5432`, `DB_NAME=feria_andina_test`, `DB_USER=feria_test` y las demás variables obligatorias para `cargarEntorno` (`PORT`, `HOST` y `DB_PASSWORD`). La suite valida los valores de aislamiento antes de crear el pool y verifica por SQL la base y el usuario efectivos. Los mensajes de configuración o conexión fallida no exponen credenciales. La ausencia del archivo, PostgreSQL no disponible, identidad incorrecta o seed incompleto provocan fallo explícito. P021 implementó fixtures propias y limpieza por IDs para pedidos, detalles, productos y usuarios. P021.1 añadió conteos por comprador del escenario, límites del pool de integración y barreras con PIDs reales. La ejecución M4.8 se realizó contra PostgreSQL real usando esta configuración. Ver [Integración de pedidos](integracion-pedidos.md).

La evidencia M4.8 del 9 de diciembre de 2026 registra TypeScript y compilación correctos, 138 pruebas ordinarias aprobadas en 8 archivos y 32 pruebas de integración aprobadas en 2 archivos (22 de pedidos y 10 de catálogo), en 2,36 segundos y con código de salida 0. Se usaron `feria_andina_test` y `feria_test`; los conteos de usuarios (3), productos (31), pedidos (0) y `detalle_pedido` (0) fueron idénticos antes y después. Esta cifra de 138 es histórica y corresponde a M4.8, antes de incorporar las pruebas SEG01–SEG04; la verificación final aprobó 142 pruebas ordinarias en 9 archivos. No se repitió la integración para esta actualización documental.

La suite obtiene las cuentas por los correos ficticios del seed, verifica sus roles/nombres y los conteos de productos esperados, y solo ejecuta consultas de lectura. Cubre paginación de Puna Clara y Quebrada Viva, contenido conocido del seed, orden por ID, duplicados, separación entre cooperativas, productos inactivos y sin stock, contrato del DTO, precios y respuestas HTTP para cuentas/parámetros inválidos. Requiere que `feria_andina_test` ya esté inicializada con la migración y el seed; no crea ni limpia datos y puede fallar si otro proceso los modifica concurrentemente.

Las pruebas cubren JSON malformado (`400`), cuerpos JSON mayores a 32 KiB (`413`), usuario administrador rechazado y protección de la base y el usuario de pruebas, incluidos casos con solo uno de ambos valores incorrecto.

## Health check

### `GET /api/health`

Comprueba que Express responde por HTTP. Respuesta `200`:

```sh
curl http://127.0.0.1:3001/api/health
```

```json
{
  "status": "ok"
}
```

Este endpoint no consulta PostgreSQL y no representa una comprobación de disponibilidad de la base de datos. La conectividad se verifica durante el inicio del servidor mediante `SELECT 1`.

## Manejo de errores HTTP

Los endpoints existentes del catálogo conservan el formato `{ "error": "..." }`; pedidos usa el contrato independiente `{ "error": { "code": "...", "message": "...", "details": [] }`. Ninguno expone detalles internos:

- `400`: JSON malformado.
- `413`: cuerpo de solicitud que supera 32 KiB.
- `500`: error inesperado.

## Catálogo de productos

`GET /api/productos` valida `cooperativaId` y `pagina`, confirma que la cuenta tenga rol cooperativa y devuelve hasta 20 productos activos en orden ascendente de ID. Incluye productos con stock cero y responde con `[]` cuando no hay resultados. El contrato completo está en [API de productos](api-productos.md).

## Resultados de verificación y limitaciones

Resultados históricos de la etapa inicial del backend (M3), ejecutados desde `api/`: `npm.cmd run typecheck` y `npm.cmd run build` finalizaron correctamente; `npm.cmd test` aprobó **59 pruebas en 3 archivos**. `npm.cmd run test:integration` aprobó **10 pruebas en 1 archivo** contra PostgreSQL real. No son resultados de P020; las pruebas ordinarias actuales permanecen independientes de PostgreSQL.

- No se implementan creación, edición ni eliminación de productos, autenticación real ni otros endpoints de pedidos.
- No se ejecutan migraciones ni seeds automáticamente.
- El health check informa únicamente el estado de la aplicación HTTP.
- El listado de productos tiene errores específicos documentados; otros endpoints pendientes deberán definir sus contratos de error.
- La integración cubre el dataset local actual y requiere PostgreSQL, `.env.test` y la base previamente sembrada; no valida migraciones desde cero ni otros motores/versiones.
- La integración M4.8 cubrió el dataset local de pruebas y requiere PostgreSQL, `.env.test` y la base previamente sembrada; no valida migraciones desde cero ni otros motores/versiones.
- La política de reintentos, observabilidad y despliegue queda pendiente.

## Verificación final M4 — 9 de diciembre de 2026

La [evidencia final](../docs/evidencias/m4/verificacion-final.txt) registra desde `api/` typecheck y build aprobados, 142 pruebas ordinarias en 9 archivos y cobertura de 82,21% statements, 87,13% branches, 78,57% functions y 82,97% lines. La integración PostgreSQL aprobó 32 pruebas en 2 archivos (22 de pedidos y 10 de catálogo). Desde `web/`, typecheck, build y 100 pruebas en 8 archivos aprobaron. Todos los comandos terminaron con código 0. El total consolidado es 274 pruebas independientes; la ejecución de cobertura repite la suite ordinaria y no se vuelve a contar. Los detalles y limitaciones están en [Bitácora M4](../docs/bitacora-m4.md).