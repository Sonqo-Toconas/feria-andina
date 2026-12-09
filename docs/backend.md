# Backend inicial — Feria Andina

## Objetivo

Esta etapa establece la infraestructura HTTP y PostgreSQL del backend: configuración validada, creación explícita del pool, aplicación Express comprobable, entry point del servidor y verificaciones automatizadas. No implementa operaciones del catálogo.

## Arquitectura inicial

- `api/src/config/entorno.ts` valida y transforma la configuración sin leer el entorno durante la importación.
- `api/src/config/baseDatos.ts` crea el pool PostgreSQL, comprueba la conexión mediante `SELECT 1` y permite cerrarlo ordenadamente.
- `api/src/app.ts` construye Express sin abrir el puerto ni conectarse a la base.
- `api/src/server.ts` coordina configuración, verificación de PostgreSQL, escucha HTTP y cierre ante señales del sistema.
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
```

Las pruebas unitarias reciben objetos de entorno explícitos y las pruebas HTTP usan Supertest sobre una aplicación Express en memoria. Ninguna prueba de esta etapa necesita credenciales ni una conexión a PostgreSQL.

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

## Limitaciones y pendientes

- No se implementan endpoints de productos, autenticación ni pedidos.
- No se ejecutan migraciones ni seeds automáticamente.
- El health check informa únicamente el estado de la aplicación HTTP.
- No se definen todavía contratos específicos de error para futuros endpoints.
- La política de reintentos, observabilidad y despliegue queda pendiente.