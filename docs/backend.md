# Backend inicial — Feria Andina

## Objetivo

Esta etapa establece la infraestructura HTTP y PostgreSQL del backend: configuración validada, creación explícita del pool, aplicación Express comprobable, entry point del servidor y verificaciones automatizadas. Implementa la consulta paginada del catálogo mediante `GET /api/productos`; la creación, edición y eliminación de productos aún no están implementadas.

## Arquitectura inicial

- `api/src/config/entorno.ts` valida y transforma la configuración sin leer el entorno durante la importación.
- `api/src/config/baseDatos.ts` crea el pool PostgreSQL, comprueba la conexión mediante `SELECT 1` y permite cerrarlo ordenadamente.
- `api/src/app.ts` construye Express sin abrir el puerto ni crear conexiones; recibe explícitamente el repositorio de productos.
- `api/src/server.ts` coordina configuración, verificación de PostgreSQL, construcción de dependencias con el pool compartido, escucha HTTP y cierre ante señales del sistema.
- `api/src/rutas/`, `api/src/controladores/`, `api/src/servicios/` y `api/src/repositorios/` separan el endpoint de catálogo por responsabilidad.
- `api/tests/` contiene pruebas de configuración y HTTP que no necesitan PostgreSQL.

Las importaciones de la aplicación y los módulos de configuración no inician procesos ni conexiones. El servidor solo inicia cuando `server.js` se ejecuta directamente.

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

La suite `tests/integracion/productos.integration.ts` es distinta: usa PostgreSQL real, el repositorio real y Supertest sobre Express en memoria. Comprueba el endpoint de catálogo; no inicia un servidor ni requiere un puerto HTTP. `npm test` y `npm run test:watch` ejecutan únicamente pruebas ordinarias. `npm run test:integration` usa `vitest.integracion.config.ts`, que incluye explícitamente la suite.

### Configuración segura de integración

La integración lee `api/.env.test` como única fuente de configuración mediante `parseEnv` de `node:util`. No carga `.env` ni consulta valores heredados de `process.env`. El archivo debe mantenerse local y fuera del control de versiones; no copiar la configuración de desarrollo. Debe contener `NODE_ENV=test`, `DB_HOST=127.0.0.1`, `DB_PORT=5432`, `DB_NAME=feria_andina_test`, `DB_USER=feria_test` y las demás variables obligatorias para `cargarEntorno` (`PORT`, `HOST` y `DB_PASSWORD`). La suite valida los valores de aislamiento antes de crear el pool y verifica por SQL la base y el usuario efectivos. Los mensajes de configuración o conexión fallida no exponen credenciales. La ausencia del archivo, PostgreSQL no disponible, identidad incorrecta o seed incompleto provocan fallo explícito.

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

Las respuestas de error mantienen el formato `{ "error": "..." }` y no exponen detalles internos:

- `400`: JSON malformado.
- `413`: cuerpo de solicitud que supera 32 KiB.
- `500`: error inesperado.

## Catálogo de productos

`GET /api/productos` valida `cooperativaId` y `pagina`, confirma que la cuenta tenga rol cooperativa y devuelve hasta 20 productos activos en orden ascendente de ID. Incluye productos con stock cero y responde con `[]` cuando no hay resultados. El contrato completo está en [API de productos](api-productos.md).

## Resultados de verificación y limitaciones

Verificación ejecutada desde `api/`: `npm.cmd run typecheck` y `npm.cmd run build` finalizaron correctamente; `npm.cmd test` aprobó **59 pruebas en 3 archivos**. `npm.cmd run test:integration` aprobó **10 pruebas en 1 archivo** contra PostgreSQL real. Las pruebas ordinarias permanecen independientes de PostgreSQL.

- No se implementan creación, edición ni eliminación de productos, autenticación ni pedidos.
- No se ejecutan migraciones ni seeds automáticamente.
- El health check informa únicamente el estado de la aplicación HTTP.
- El listado de productos tiene errores específicos documentados; otros endpoints pendientes deberán definir sus contratos de error.
- La integración cubre el dataset local actual y requiere PostgreSQL, `.env.test` y la base previamente sembrada; no valida migraciones desde cero ni otros motores/versiones.
- La política de reintentos, observabilidad y despliegue queda pendiente.