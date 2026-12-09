# API de productos

## Objetivo

Permitir consultar el catálogo activo de una cooperativa para su visualización en Feria Andina. La respuesta contiene solamente los campos que necesita el cliente y no incluye envoltorio `data`.

## Método y ruta

`GET /api/productos`

La ruta interna del router es `GET /productos`.

## Parámetros

| Parámetro | Requerido | Descripción |
|---|---|---|
| `cooperativaId` | Sí | Identificador de la cuenta con rol cooperativa. |
| `pagina` | No | Página solicitada; su valor predeterminado es `1`. Se muestran 20 productos por página. |

Ambos parámetros, cuando están presentes, deben ser valores individuales formados exclusivamente por dígitos decimales y representar un entero entre `1` y `2147483647`. Se rechazan valores vacíos, negativos, decimales, exponenciales, no numéricos, fuera de rango, repetidos o anidados. No se aceptan parámetros desconocidos. La ausencia de `pagina` selecciona la primera página; una página vacía es inválida.

## Respuesta exitosa

HTTP `200` devuelve directamente un arreglo ordenado por `id` ascendente:

```json
[
  {
    "id": 12,
    "nombre": "Manta de lana de llama",
    "precio": 62000,
    "stock": 0
  }
]
```

Una cooperativa sin productos activos o una página sin resultados devuelve `200` con `[]`. Los productos activos con stock cero se incluyen. Los productos con `activo = FALSE` se excluyen.

## Ejemplos

Primera página:

```sh
curl "http://127.0.0.1:3001/api/productos?cooperativaId=1"
```

Página dos:

```sh
curl "http://127.0.0.1:3001/api/productos?cooperativaId=1&pagina=2"
```

Ejemplo de error de validación:

```json
{ "error": "pagina inválida" }
```

## Códigos HTTP

| Estado | Respuesta / condición |
|---|---|
| `200` | Arreglo de productos; puede ser `[]`. |
| `400` | `{ "error": "cooperativaId inválido" }`, `{ "error": "pagina inválida" }` o `{ "error": "Parámetros de consulta inválidos" }`. |
| `404` | `{ "error": "Cooperativa no encontrada" }` si el ID no corresponde a una cuenta con rol cooperativa. |
| `500` | `{ "error": "Error interno del servidor" }` ante errores inesperados, sin detalles internos. |

## Paginación y consulta de datos

El límite es fijo en 20 resultados. La consulta ordena por ID ascendente para mantener páginas estables y aplica `LIMIT` y `OFFSET` parametrizados. La validación ocurre antes de cualquier consulta a PostgreSQL. Primero se comprueba, con una consulta `EXISTS`, que el ID pertenezca a una cuenta con rol cooperativa; luego se consultan únicamente los campos necesarios:

```sql
SELECT id, nombre, precio, stock
FROM productos
WHERE cooperativa_id = $1
AND activo = TRUE
ORDER BY id ASC
LIMIT $2 OFFSET $3
```

Los valores enviados son `cooperativaId`, `20` y `(pagina - 1) * 20`. La consulta de existencia también parametriza el ID y no recupera datos de cuenta innecesarios. No se excluyen registros por su stock.

PostgreSQL devuelve `NUMERIC` como texto mediante `node-postgres`. El servicio lo convierte explícitamente a `number` para este DTO de visualización. Esa aproximación no se debe reutilizar para cálculos financieros definitivos de pedidos, que requieren aritmética decimal exacta.

## Arquitectura

- `api/src/rutas/productos.rutas.ts` declara `GET /productos`.
- `api/src/controladores/productos.controlador.ts` valida la query y adapta el resultado a HTTP.
- `api/src/servicios/productos.servicio.ts` verifica la cooperativa, coordina el listado y prepara el DTO.
- `api/src/repositorios/productos.repositorio.ts` ejecuta consultas parametrizadas usando el pool compartido.
- `api/src/tipos/productos.ts` distingue la fila `NUMERIC` de PostgreSQL del producto enviado al cliente y define el contrato de repositorio/servicio.

El repositorio se inyecta al crear la aplicación. Las pruebas HTTP utilizan dobles explícitos y no abren conexiones ni se consideran pruebas de integración con PostgreSQL.

## Pruebas y verificaciones

### Pruebas HTTP con Supertest

Los 37 casos HTTP usan un repositorio simulado inyectado en Express; no se conectan a PostgreSQL ni prueban la ejecución de SQL. Cubren respuestas, paginación, valores inválidos (incluidos intentos de inyección SQL, espacios y saltos de línea codificados), parámetros repetidos/anidados/desconocidos, límite superior de `INTEGER`, roles, resultados vacíos, stock cero, errores genéricos y ausencia de llamadas al repositorio cuando la query es inválida.

### Pruebas unitarias del repositorio y servicio

Los cuatro casos del repositorio usan un doble del pool: comprueban el texto SQL y sus parámetros separados, predicados de ID/rol/estado, columnas explícitas, orden, límite, offsets de las páginas uno y dos y el desplazamiento del máximo `INTEGER` (`42949672920`) como entero seguro. Estas aserciones no ejecutan SQL ni verifican el comportamiento real de PostgreSQL.

Los tres casos del servicio usan un repositorio simulado y verifican el orden existencia/listado, que no se liste si la cooperativa no existe, la conversión de precio decimal y la conservación de precio/stock cero.

### Integración real con PostgreSQL

Las pruebas unitarias validan lógica aislada; las pruebas HTTP ordinarias ejercitan Express y Supertest con dobles del repositorio; las pruebas de integración ejercitan el endpoint, el repositorio y PostgreSQL real. La integración usa un pool `pg` real y no utiliza mocks.

Desde `api/`, ejecutar:

```sh
npm.cmd run test:integration
```

La suite carga exclusivamente `api/.env.test` mediante `parseEnv` de `node:util`; no carga `.env` ni usa variables heredadas de `process.env`. Crear `.env.test` localmente, fuera del control de versiones, con `NODE_ENV=test`, `DB_HOST=127.0.0.1`, `DB_PORT=5432`, `DB_NAME=feria_andina_test`, `DB_USER=feria_test` y los valores requeridos por `cargarEntorno` (`PORT`, `HOST` y `DB_PASSWORD`). No reutilizar la configuración de desarrollo. Antes de crear el pool, se validan explícitamente entorno, host, puerto, base y usuario; después, la suite comprueba `current_database()` y `current_user`. La configuración incorrecta y los errores de preparación se comunican sin credenciales. Si falta el archivo o PostgreSQL no está disponible, la suite falla; nunca omite los casos.

La preparación obtiene los IDs por los correos ficticios del seed y verifica nombres, roles y cantidades de productos activos, inactivos y activos sin stock. Las consultas de preparación son de lectura. Los casos comprueban las páginas uno a tres de Puna Clara, el valor predeterminado de `pagina`, las páginas uno y dos de Quebrada Viva, los conjuntos de productos conocidos, orden ascendente de ID, ausencia de duplicados, separación por cooperativa, exclusión de productos inactivos, productos activos sin stock, forma exacta del DTO y precios numéricos válidos. También cubren comprador, cooperativa inexistente, parámetros ausentes/negativos y la página máxima de `INTEGER`. Supertest gestiona un servidor HTTP temporal para invocar Express; no hace falta iniciar manualmente Feria Andina ni reservar un puerto fijo.

La evidencia de M4.8 registra `npm.cmd run test:integration` aprobado contra PostgreSQL: **10 pruebas de catálogo y 22 de pedidos**, 32 pruebas en 2 archivos, en 2,36 segundos y con código de salida 0. TypeScript y compilación finalizaron correctamente; `npm.cmd test` aprobó **138 pruebas en 8 archivos**. La ejecución comprobó el usuario y la base de pruebas, y los conteos de usuarios, productos, pedidos y detalles se mantuvieron idénticos antes y después. Esta página documenta las 10 pruebas del catálogo dentro de esa ejecución conjunta; no se volvió a ejecutar la integración durante la actualización documental.

El primer intento histórico encontró que el orden en que el seed declara filas no debe tratarse como orden contractual de IDs; la expectativa se corrigió para comparar los productos conocidos como conjunto, y la suite conserva la comprobación independiente de orden ascendente por ID.

La integración requiere PostgreSQL local disponible, `api/.env.test` válido y la base de pruebas ya inicializada con migración y seed. No crea ni limpia datos; no ejecutar mientras otro proceso modifica el seed. Sus resultados verifican el dataset presente, no sustituyen pruebas con otras versiones de PostgreSQL ni validan migraciones desde cero.