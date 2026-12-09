# Diseño de la API de pedidos · Feria Andina

- Módulo 2 — Prompt Engineering para Desarrollo.
- Curso: AI Developer Accelerator & Professional Skills — Alkemy.
- Estado: diseño consolidado, revisado técnicamente y sujeto a aprobación del desarrollador.
- Fecha de consolidación: 09/12/2026.

Este documento integra los cuatro pasos de diseño y dos refinamientos realizados con GitHub Copilot Chat y revisados con asistencia de ChatGPT. No representa una implementación ni resultados de pruebas ejecutadas.

## 1. Alcance y decisiones de diseño

Feria Andina es una aplicación para cooperativas de productores y artesanos de la Quebrada y la Puna jujeña. El diseño de pedidos se integra con login de compradores y cooperativas, catálogo, ABM de productos con stock y estadísticas de ventas por producto y mes. Los endpoints de esos otros recursos no se detallan aquí.

**Stack previsto:** React, TypeScript, Vite, Redux Toolkit y CSS Modules; Node.js, Express y TypeScript estricto; PostgreSQL; Vitest; Git, GitHub y GitHub Actions.

| Decisión | Diseño consolidado |
|---|---|
| Cuentas | Una cuenta por cooperativa; roles comprador y cooperativa |
| Identificadores | INTEGER IDENTITY |
| Carrito | Estado Redux, no persistido antes de confirmar |
| Confirmación | Un pedido por cooperativa; transacción atómica para el carrito completo |
| Stock | Descuento al confirmar; cantidades enteras |
| Precios | ARS; NUMERIC(12,2) para precios unitarios; derivados exactos |
| Productos | Baja lógica; conservación de relaciones históricas |
| Estados | recibido, preparado, entregado; sin saltos ni retrocesos |
| Historial | Estado y fechas; líneas confirmadas inmutables |
| Reportes | Pedidos entregados; mes según America/Argentina/Jujuy |
| Límite de carrito | 100 productos distintos |
| Límite de body | 32 KiB |
| Fuera de alcance | Descuentos comerciales, cancelaciones, pagos y envíos |
| Riesgo aceptado para el diseño | No existe idempotencia persistente de POST |

Las decisiones anteriores son criterios de diseño del proyecto, no todas exigencias explícitas del curso.

## 2. Modelo de datos

### 2.1 Diccionario de datos

El diseño comprende cuatro entidades: `usuarios`, `productos`, `pedidos` y `detalle_pedido`. Los identificadores son `INTEGER GENERATED ALWAYS AS IDENTITY`.

#### `usuarios`

| Campo | Tipo PostgreSQL | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INTEGER GENERATED ALWAYS AS IDENTITY` | PK | Identificador de la cuenta. |
| `nombre` | `VARCHAR(150)` | `NOT NULL`; no vacío tras quitar espacios | Nombre de la persona o cooperativa. |
| `email` | `VARCHAR(254)` | `NOT NULL`; almacenado normalizado; único sin distinguir mayúsculas | Correo utilizado para el login. |
| `contrasena_hash` | `TEXT` | `NOT NULL` | Hash de la contraseña, nunca la contraseña en texto plano. |
| `rol` | `VARCHAR(20)` | `NOT NULL`; valor `cooperativa` o `comprador` | Rol de la cuenta. |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL`, predeterminado `CURRENT_TIMESTAMP` | Fecha de creación de la cuenta. |

**Correo:** se propone almacenar el correo en minúsculas y sin espacios externos. PostgreSQL garantiza la unicidad mediante un índice único sobre `lower(btrim(email))` y una restricción que exige que el valor almacenado esté normalizado y no vacío. La validación de formato del correo corresponde al backend.

#### `productos`

| Campo | Tipo PostgreSQL | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INTEGER GENERATED ALWAYS AS IDENTITY` | PK | Identificador del producto. |
| `cooperativa_id` | `INTEGER` | `NOT NULL`, FK a `usuarios(id)` | Cuenta propietaria del producto. |
| `nombre` | `VARCHAR(150)` | `NOT NULL`; no vacío tras quitar espacios | Nombre visible en el catálogo. |
| `descripcion` | `TEXT` | Opcional | Descripción del producto. |
| `precio` | `NUMERIC(12,2)` | `NOT NULL`; finito y mayor o igual a cero | Precio vigente en ARS. |
| `stock` | `INTEGER` | `NOT NULL`; mayor o igual a cero | Unidades disponibles. |
| `activo` | `BOOLEAN` | `NOT NULL`, predeterminado `TRUE` | Visibilidad del producto; permite baja lógica. |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL`, predeterminado `CURRENT_TIMESTAMP` | Fecha de creación. |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL`, predeterminado `CURRENT_TIMESTAMP` | Fecha de última modificación. |

#### `pedidos`

| Campo | Tipo PostgreSQL | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INTEGER GENERATED ALWAYS AS IDENTITY` | PK | Identificador del pedido. |
| `comprador_id` | `INTEGER` | `NOT NULL`, FK a `usuarios(id)` | Comprador del pedido. |
| `cooperativa_id` | `INTEGER` | `NOT NULL`, FK a `usuarios(id)` | Cooperativa responsable del pedido. |
| `estado` | `VARCHAR(20)` | `NOT NULL`; `recibido`, `preparado` o `entregado` | Estado del pedido. |
| `confirmado_en` | `TIMESTAMPTZ` | `NOT NULL` | Momento de confirmación. También representa la fecha de creación persistida, dado que no se guardan carritos pendientes. |
| `preparado_en` | `TIMESTAMPTZ` | Opcional | Momento del cambio a preparado. |
| `entregado_en` | `TIMESTAMPTZ` | Opcional | Momento de entrega; base temporal para el reporte de ventas. |

Se establece `UNIQUE (id, cooperativa_id)` tanto en `pedidos` como en `productos` para las referencias compuestas del detalle.

#### `detalle_pedido`

| Campo | Tipo PostgreSQL | Restricciones | Descripción |
|---|---|---|---|
| `pedido_id` | `INTEGER` | Parte de la PK; FK compuesta a `pedidos` | Pedido al que pertenece la línea. |
| `producto_id` | `INTEGER` | Parte de la PK; FK compuesta a `productos` | Producto vendido. |
| `cooperativa_id` | `INTEGER` | `NOT NULL`; participa en ambas FK compuestas | Discriminador para garantizar que pedido y producto pertenecen a la misma cooperativa. |
| `cantidad` | `INTEGER` | `NOT NULL`; mayor que cero | Cantidad confirmada. |
| `precio_unitario` | `NUMERIC(12,2)` | `NOT NULL`; finito y mayor o igual a cero | Precio histórico tomado de la base de datos al confirmar. |

La PK compuesta `(pedido_id, producto_id)` impide repetir el mismo producto en distintas líneas del mismo pedido. `cooperativa_id` se repite intencionalmente en el detalle para permitir que PostgreSQL garantice la correspondencia entre producto y pedido mediante claves foráneas compuestas.

### 2.2 Claves y relaciones

#### Claves

- PK: `usuarios(id)`.
- PK: `productos(id)`.
- PK: `pedidos(id)`.
- PK: `detalle_pedido(pedido_id, producto_id)`.
- FK: `productos.cooperativa_id` → `usuarios.id`.
- FK: `pedidos.comprador_id` → `usuarios.id`.
- FK: `pedidos.cooperativa_id` → `usuarios.id`.
- FK compuesta: `detalle_pedido(pedido_id, cooperativa_id)` → `pedidos(id, cooperativa_id)`.
- FK compuesta: `detalle_pedido(producto_id, cooperativa_id)` → `productos(id, cooperativa_id)`.

Las restricciones únicas sobre `(id, cooperativa_id)` en `pedidos` y `productos` permiten esas referencias compuestas. Así, la base de datos garantiza que cada producto del detalle pertenece a la misma cooperativa que el pedido.

Se impide la eliminación física de usuarios, productos y pedidos con historial asociado. Los productos se retiran del catálogo mediante `activo = FALSE`.

#### Relaciones

- Una cooperativa ofrece muchos productos; cada producto tiene una cooperativa propietaria.
- Un comprador realiza muchos pedidos; cada pedido tiene un comprador.
- Una cooperativa gestiona muchos pedidos; cada pedido corresponde a una cooperativa.
- Un pedido contiene una o más líneas; cada línea corresponde a un producto.
- Un producto puede aparecer en muchas líneas de distintos pedidos.

### 2.3 Diagrama entidad-relación

```mermaid
erDiagram
    USUARIOS ||--o{ PRODUCTOS : ofrece
    USUARIOS ||--o{ PEDIDOS : compra
    USUARIOS ||--o{ PEDIDOS : gestiona
    PEDIDOS ||--|{ DETALLE_PEDIDO : contiene
    PRODUCTOS ||--o{ DETALLE_PEDIDO : incluye

    USUARIOS {
        integer id PK
        varchar nombre
        varchar email
        text contrasena_hash
        varchar rol
    }

    PRODUCTOS {
        integer id PK
        integer cooperativa_id FK
        varchar nombre
        text descripcion
        numeric precio
        integer stock
        boolean activo
        timestamptz actualizado_en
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

### 2.4 Integridad y responsabilidades

#### Garantizable directamente en PostgreSQL

- Identificadores, claves primarias y foráneas.
- Unicidad del correo normalizado mediante índice único sobre `lower(btrim(email))`.
- Almacenamiento normalizado del correo mediante una restricción de igualdad con su versión recortada y en minúsculas.
- Valores válidos de rol y estado mediante `CHECK`.
- Nombres no vacíos tras quitar espacios, mediante `CHECK`.
- Precio finito y no negativo (excluir explícitamente `NaN` y otros valores no finitos), stock no negativo y cantidad mayor que cero.
- Correspondencia de cada línea con la cooperativa del pedido y del producto, mediante las FK compuestas.
- Coherencia entre estado y marcas de tiempo:
  - `recibido`: `preparado_en` y `entregado_en` nulos.
  - `preparado`: `preparado_en` informado y `entregado_en` nulo.
  - `entregado`: ambos informados.
  - Las marcas deben respetar el orden cronológico desde `confirmado_en`.

#### A cargo del backend

- Comprobar que `comprador_id` tenga rol `comprador` y que la cooperativa asociada tenga rol `cooperativa`.
- Autorizar al comprador a confirmar pedidos propios y a la cooperativa propietaria a consultar o modificar sus recursos.
- Aplicar las transiciones solo en secuencia: `recibido` → `preparado` → `entregado`; sin retrocesos.
- Evitar cambios de estado por usuarios que no sean la cooperativa propietaria.
- Verificar que un pedido tenga al menos una línea. Las restricciones ordinarias de fila de PostgreSQL no garantizan por sí solas esa condición entre tablas.
- Mantener inmutables `cantidad` y `precio_unitario` luego de confirmar el pedido. Puede reforzarse con permisos o un trigger, pero requiere una decisión de implementación.
- Validar formato y reglas de negocio del correo más allá de la normalización.

El backend actualiza `actualizado_en` en cada modificación del producto, incluidos los descuentos de stock. No se incorporan triggers inicialmente.

### 2.5 Índices y reportes

Las ventas se calculan sobre líneas de pedidos cuyo estado sea `entregado`, agrupadas por producto y mes. Para determinar el mes se convierte `entregado_en` a la zona `America/Argentina/Jujuy`; la columna se conserva como `TIMESTAMPTZ` para guardar instantes inequívocos.

Índices recomendados:

- Índice único sobre `lower(btrim(usuarios.email))`: garantiza unicidad sin distinguir mayúsculas.
- Índice en `productos(cooperativa_id, activo)`: facilita la gestión de productos de una cooperativa y la consulta de catálogo activo.
- Índice en `pedidos(comprador_id, confirmado_en)`: facilita consultar el historial del comprador.
- Índice parcial en `pedidos(entregado_en)` para pedidos entregados: ayuda a filtrar el conjunto usado por reportes.
- Índice en `detalle_pedido(producto_id, pedido_id)`: facilita agrupar las líneas por producto.

PostgreSQL crea índices para PK y restricciones únicas, pero no crea automáticamente índices para todas las columnas que referencian las FK. Los índices adicionales deben validarse contra las consultas reales y el volumen de datos.

Añadir un índice sobre `pedidos(cooperativa_id, confirmado_en, id)` para el listado de cooperativas. Ajustar los índices al patrón real de consultas; el orden estable del listado utiliza fecha e ID.

## 3. Contrato REST

### 3.1 Convenciones

- **URL base:** `/api`.
- **Formato:** JSON; solicitudes con body requieren `Content-Type: application/json`.
- **Campos JSON:** `camelCase`.
- **Respuestas exitosas:** objeto bajo `data`.
- **Errores:** objeto bajo `error`.
- **Identificadores y cantidades:** enteros positivos dentro del rango de PostgreSQL `INTEGER`, de `1` a `2147483647`.
- **Fechas:** ISO 8601 con zona horaria, devueltas en UTC; por ejemplo, `2026-12-08T15:30:00Z`.
- **Importes:** cadenas decimales con dos dígitos y moneda `ARS`. Los cálculos monetarios definitivos no usan coma flotante.
- **Autenticación:** se presupone que existe un contexto de usuario autenticado, sin seleccionar aquí el mecanismo. El backend obtiene de ese contexto el ID y rol; no acepta esos valores del cliente.
- **Cuerpos estrictos:** se rechazan JSON malformado, campos desconocidos y valores no permitidos.

### 3.2 Estructuras de datos reutilizables

Estas son formas conceptuales del contrato, no declaraciones TypeScript.

#### `PedidoResumen`

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | integer | Identificador del pedido. |
| `compradorId` | integer | Comprador propietario. |
| `cooperativaId` | integer | Cooperativa responsable. |
| `estado` | string | `recibido`, `preparado` o `entregado`. |
| `confirmadoEn` | string ISO 8601 | Confirmación del pedido. |
| `preparadoEn` | string ISO 8601 o `null` | Fecha de preparación. |
| `entregadoEn` | string ISO 8601 o `null` | Fecha de entrega. |
| `moneda` | string | Siempre `ARS`. |
| `total` | string decimal | Total derivado de sus líneas. |

Las respuestas de POST, GET de listado, GET individual y PATCH mantienen estos campos generales.

#### `LineaPedido`

| Campo | Tipo | Descripción |
|---|---|---|
| `productoId` | integer | Identificador del producto. |
| `cantidad` | integer | Cantidad confirmada. |
| `precioUnitario` | string decimal | Precio histórico obtenido de PostgreSQL. |
| `subtotal` | string decimal | `cantidad × precioUnitario`, calculado con aritmética decimal. |

No se garantiza un nombre histórico del producto: el modelo aprobado no lo almacena.

#### `PedidoDetalle`

Contiene todos los campos de `PedidoResumen` y además:

| Campo | Tipo | Descripción |
|---|---|---|
| `lineas` | array de `LineaPedido` | Líneas inmutables del pedido confirmado. |

#### `Paginacion`

| Campo | Tipo | Descripción |
|---|---|---|
| `pagina` | integer | Página solicitada, desde 1. |
| `limite` | integer | Registros por página, entre 1 y 100. |
| `totalRegistros` | integer | Cantidad total tras autorización y filtros. |
| `totalPaginas` | integer | Total de páginas; `0` cuando no hay registros. |

#### `RespuestaError`

| Campo | Tipo | Descripción |
|---|---|---|
| `error.code` | string | Código estable para el frontend. |
| `error.message` | string | Mensaje comprensible. |
| `error.details` | array | Detalles de validación o conflicto; puede estar vacío. |

Los detalles no deben exponer información sensible ni errores internos.

### 3.3 Endpoints

| Método | Ruta | Objetivo | Roles autorizados |
|---|---|---|---|
| `POST` | `/api/pedidos` | Confirmar un carrito y crear uno o varios pedidos | Comprador |
| `GET` | `/api/pedidos` | Listar pedidos accesibles al usuario | Comprador, cooperativa |
| `GET` | `/api/pedidos/:id` | Consultar un pedido y sus líneas | Comprador propietario o cooperativa propietaria |
| `PATCH` | `/api/pedidos/:id/estado` | Avanzar el estado de un pedido | Cooperativa propietaria |

### 3.4 Contratos detallados

#### 3.4.1 `POST /api/pedidos`

**Objetivo:** confirmar el carrito. Se genera un pedido por cooperativa representada. La operación completa es atómica.

**Autorización:** comprador. El comprador se obtiene del contexto autenticado.

**Body permitido:**

| Campo | Tipo | Restricciones |
|---|---|---|
| `productos` | array de objetos | Obligatorio, no vacío, máximo 100 productos distintos. |
| `productos[].productoId` | integer | Entero positivo dentro del rango `INTEGER`. |
| `productos[].cantidad` | integer | Entero positivo dentro del rango `INTEGER`. |

Se rechazan productos repetidos. No se admiten campos adicionales como `compradorId`, `cooperativaId`, `precio`, `subtotal` o `total`.

**Ejemplo: carrito con productos de una cooperativa**

Solicitud:

```json
{
  "productos": [
    { "productoId": 18, "cantidad": 2 },
    { "productoId": 21, "cantidad": 1 }
  ]
}
```

Respuesta `201 Created` — todos los productos de la solicitud están incluidos:

```json
{
  "data": {
    "pedidos": [
      {
        "id": 501,
        "compradorId": 42,
        "cooperativaId": 8,
        "estado": "recibido",
        "confirmadoEn": "2026-12-08T15:30:00Z",
        "preparadoEn": null,
        "entregadoEn": null,
        "moneda": "ARS",
        "lineas": [
          {
            "productoId": 18,
            "cantidad": 2,
            "precioUnitario": "1250.50",
            "subtotal": "2501.00"
          },
          {
            "productoId": 21,
            "cantidad": 1,
            "precioUnitario": "800.00",
            "subtotal": "800.00"
          }
        ],
        "total": "3301.00"
      }
    ]
  }
}
```

Cálculo: `2 × 1250.50 = 2501.00`; `1 × 800.00 = 800.00`; total `2501.00 + 800.00 = 3301.00`.

**Ejemplo: carrito con productos de varias cooperativas**

Solicitud:

```json
{
  "productos": [
    { "productoId": 18, "cantidad": 2 },
    { "productoId": 21, "cantidad": 1 },
    { "productoId": 37, "cantidad": 3 }
  ]
}
```

Respuesta `201 Created`:

```json
{
  "data": {
    "pedidos": [
      {
        "id": 502,
        "compradorId": 42,
        "cooperativaId": 8,
        "estado": "recibido",
        "confirmadoEn": "2026-12-08T15:35:00Z",
        "preparadoEn": null,
        "entregadoEn": null,
        "moneda": "ARS",
        "lineas": [
          {
            "productoId": 18,
            "cantidad": 2,
            "precioUnitario": "1250.50",
            "subtotal": "2501.00"
          },
          {
            "productoId": 21,
            "cantidad": 1,
            "precioUnitario": "800.00",
            "subtotal": "800.00"
          }
        ],
        "total": "3301.00"
      },
      {
        "id": 503,
        "compradorId": 42,
        "cooperativaId": 12,
        "estado": "recibido",
        "confirmadoEn": "2026-12-08T15:35:00Z",
        "preparadoEn": null,
        "entregadoEn": null,
        "moneda": "ARS",
        "lineas": [
          {
            "productoId": 37,
            "cantidad": 3,
            "precioUnitario": "420.25",
            "subtotal": "1260.75"
          }
        ],
        "total": "1260.75"
      }
    ]
  }
}
```

Cálculos: para el pedido `502`, `2501.00 + 800.00 = 3301.00`; para el pedido `503`, `3 × 420.25 = 1260.75`. Son precios ilustrativos: en producción los determina PostgreSQL.

**Errores:** `400`, `401`, `403`, `404`, `409`, `413`, `415`, `500`.

- `400`: JSON malformado, campos desconocidos, lista vacía, más de 100 productos, producto duplicado o ID/cantidad inválidos.
- `401`: usuario no autenticado.
- `403`: rol distinto de comprador.
- `404`: algún producto no existe.
- `409`: producto inactivo, stock insuficiente o conflicto de disponibilidad concurrente.
- `413`: cuerpo superior al límite de 32 KiB.
- `415`: tipo de contenido no admitido.
- `500`: error interno genérico.

#### 3.4.2 `GET /api/pedidos`

**Objetivo:** listar pedidos del usuario autenticado.

**Autorización:** comprador ve solo sus pedidos; cooperativa ve solo los pedidos que gestiona.

**Parámetros de consulta:**

| Parámetro | Tipo | Restricciones |
|---|---|---|
| `estado` | string | Opcional: `recibido`, `preparado` o `entregado`. |
| `pagina` | integer | Opcional; entero positivo, predeterminado `1`. |
| `limite` | integer | Opcional; de `1` a `100`, predeterminado `20`. |

Se rechazan parámetros desconocidos, repetidos o valores inválidos. `pagina` se limita al rango positivo de INTEGER; `limite` a 1–100. Orden estable: `confirmadoEn` descendente y, en caso de empate, `id` descendente. Los totales de paginación corresponden al conjunto autorizado y filtrado.

**Respuesta `200 OK`:**

```json
{
  "data": {
    "pedidos": [
      {
        "id": 501,
        "compradorId": 42,
        "cooperativaId": 8,
        "estado": "recibido",
        "confirmadoEn": "2026-12-08T15:30:00Z",
        "preparadoEn": null,
        "entregadoEn": null,
        "moneda": "ARS",
        "total": "3301.00"
      }
    ],
    "paginacion": {
      "pagina": 1,
      "limite": 20,
      "totalRegistros": 1,
      "totalPaginas": 1
    }
  }
}
```

Sin resultados también responde `200 OK`, con `pedidos: []`, `totalRegistros: 0` y `totalPaginas: 0`. Si la página solicitada excede la última, devuelve un arreglo vacío con los totales reales del conjunto filtrado.

**Errores:** `400` por parámetros inválidos; `401` sin autenticación; `403` por rol no admitido; `500` ante error interno.

#### 3.4.3 `GET /api/pedidos/:id`

**Objetivo:** consultar un pedido y sus líneas.

**Autorización:** comprador asociado al pedido o cooperativa propietaria.

**Parámetro de ruta:** `id`, entero positivo dentro del rango `INTEGER`.

**Respuesta `200 OK`:**

```json
{
  "data": {
    "id": 501,
    "compradorId": 42,
    "cooperativaId": 8,
    "estado": "recibido",
    "confirmadoEn": "2026-12-08T15:30:00Z",
    "preparadoEn": null,
    "entregadoEn": null,
    "moneda": "ARS",
    "lineas": [
      {
        "productoId": 18,
        "cantidad": 2,
        "precioUnitario": "1250.50",
        "subtotal": "2501.00"
      },
      {
        "productoId": 21,
        "cantidad": 1,
        "precioUnitario": "800.00",
        "subtotal": "800.00"
      }
    ],
    "total": "3301.00"
  }
}
```

**Errores:** `400` por ID inválido; `401` sin autenticación; `403` por rol no admitido; `404` si el pedido no existe o no pertenece al usuario autenticado; `500` ante error interno. Devolver `404` en ambos casos evita revelar pedidos ajenos.

#### 3.4.4 `PATCH /api/pedidos/:id/estado`

**Objetivo:** avanzar el estado de un pedido.

**Autorización:** exclusivamente la cooperativa propietaria.

**Parámetro de ruta:** `id`, entero positivo dentro del rango `INTEGER`.

**Body permitido:** solo `estado`, con valor `recibido`, `preparado` o `entregado`. El cliente no envía marcas de tiempo ni campos del pedido.

Solicitud:

```json
{
  "estado": "preparado"
}
```

Respuesta `200 OK`:

```json
{
  "data": {
    "id": 501,
    "compradorId": 42,
    "cooperativaId": 8,
    "estado": "preparado",
    "confirmadoEn": "2026-12-08T15:30:00Z",
    "preparadoEn": "2026-12-08T16:10:00Z",
    "entregadoEn": null,
    "moneda": "ARS",
    "total": "3301.00"
  }
}
```

Si se solicita el estado que el pedido ya tiene, responde `200 OK` sin modificar ninguna marca de tiempo. Un salto de estado o retroceso responde `409 Conflict`.

**Errores:** `400`, `401`, `403`, `404`, `409`, `413`, `415`, `500`.

- `400`: JSON malformado, campos desconocidos o estado no permitido.
- `401`: usuario no autenticado.
- `403`: rol distinto de cooperativa.
- `404`: pedido inexistente o perteneciente a otra cooperativa.
- `409`: transición no permitida o conflicto concurrente.
- `413`: cuerpo superior al límite de 32 KiB.
- `415`: tipo de contenido no admitido.
- `500`: error interno inesperado.


### 3.5 Matriz de permisos

| Operación | Comprador | Cooperativa |
|---|---|---|
| Confirmar carrito | Sí, con identidad autenticada | No |
| Listar pedidos | Solo pedidos propios | Solo pedidos gestionados por esa cooperativa |
| Consultar pedido | Solo si es comprador del pedido | Solo si es cooperativa propietaria |
| Cambiar estado | No | Solo si es cooperativa propietaria |

La autorización debe verificarse en cada solicitud. La identidad nunca se toma de campos enviados por el cliente.

## 4. Arquitectura Express

### 4.1 Enfoque

Se propone una arquitectura por capas sencilla:

**HTTP y rutas → middleware → controladores → servicios → repositorios → PostgreSQL**

- **Rutas** conectan métodos y paths con middleware y controladores.
- **Controladores** traducen entre HTTP y llamadas a servicios.
- **Servicios** contienen reglas de negocio y coordinan transacciones.
- **Repositorios** encapsulan consultas parametrizadas y persistencia.
- **Middleware** gestiona autenticación, permisos, validación y errores transversales.

La separación facilita probar las reglas de pedidos sin depender de Express y mantiene las transacciones fuera de los controladores.

Para el MVP, no se propone una capa adicional de casos de uso genérica, ni una abstracción de repositorios sofisticada. La limitación es que los servicios y repositorios deben mantener interfaces claras para evitar acoplamiento al crecer el backend.

### 4.2 Estructura propuesta

Los archivos son una guía para la implementación posterior, no archivos creados en este módulo.

```text
api/
├── src/
│   ├── app.ts                         # MVP: configura Express y middleware
│   ├── server.ts                      # MVP: inicia el servidor
│   ├── config/
│   │   ├── entorno.ts                 # MVP: carga y valida configuración
│   │   └── baseDatos.ts               # MVP: pool de conexiones PostgreSQL
│   ├── rutas/
│   │   └── pedidos.rutas.ts           # MVP: rutas /pedidos
│   ├── controladores/
│   │   └── pedidos.controlador.ts     # MVP: adaptador HTTP para pedidos
│   ├── servicios/
│   │   └── pedidos.servicio.ts        # MVP: reglas y transacciones de pedidos
│   ├── repositorios/
│   │   ├── pedidos.repositorio.ts     # MVP: persistencia de pedidos y detalles
│   │   └── productos.repositorio.ts   # MVP: lectura y actualización de productos
│   ├── middleware/
│   │   ├── autenticacion.middleware.ts # MVP: identidad autenticada
│   │   ├── rol.middleware.ts          # MVP: autorización por rol
│   │   ├── validacion.middleware.ts   # MVP: validación estructural de entrada
│   │   ├── contenido.middleware.ts    # tipo de contenido y límite JSON
│   │   └── errores.middleware.ts      # MVP: traducción centralizada de errores
│   ├── tipos/
│   │   ├── autenticacion.ts           # MVP: usuario autenticado
│   │   ├── pedidos.ts                 # MVP: DTO y contratos internos
│   │   └── errores.ts                 # MVP: errores de aplicación
│   └── utilidades/
│       └── importes.ts                # MVP: conversión y cálculo decimal seguro
└── tests/
    ├── unitarios/
    │   ├── pedidos.servicio.test.ts   # MVP
    │   ├── importes.test.ts           # MVP
    │   └── validacion.middleware.test.ts
    └── integracion/
        ├── pedidos.api.test.ts        # MVP
        └── pedidos.repositorio.test.ts
```

Los archivos de configuración de npm y TypeScript del backend, el controlador de PostgreSQL y los módulos de autenticación y catálogo se incorporarán cuando corresponda. No se seleccionan dependencias adicionales aquí.

### 4.3 Responsabilidades

#### `app.ts` y `server.ts`

- Configurar Express, registro de rutas bajo `/api` y middleware de errores.
- Mantener la creación de la aplicación separada del inicio del servidor, facilitando pruebas.
- No incluir reglas de negocio ni consultas a PostgreSQL.

#### Rutas

- Declarar método, path, middleware y controlador.
- Aplicar autenticación, roles y validación estructural en el orden establecido.
- No calcular totales, acceder a la base ni decidir transiciones de estado.

#### Controladores

- Leer parámetros, query, body y usuario autenticado.
- Llamar al servicio correspondiente y construir la respuesta HTTP.
- Transformar DTOs de salida al contrato JSON.
- No contener SQL ni coordinar transacciones.

#### Servicios

- Aplicar reglas de negocio: ownership, agrupación por cooperativa, secuencia de estados y tratamiento de conflictos.
- Coordinar la transacción completa del POST.
- Definir límites de la operación: inicio, commit y rollback.
- No depender de objetos de Express ni generar respuestas HTTP.

#### Repositorios

- Ejecutar consultas parametrizadas mediante una conexión o cliente recibido explícitamente.
- Mapear filas PostgreSQL a modelos de persistencia.
- Proporcionar operaciones que permitan bloquear, verificar y actualizar de forma segura.
- No decidir permisos HTTP ni construir respuestas JSON.

#### Middleware

- Asegurar la identidad autenticada y el rol requerido.
- Validar forma y valores básicos de la entrada.
- Convertir errores conocidos al formato común y evitar exponer detalles internos.

### 4.4 Mapeo de endpoints

| Método y ruta | Ruta Express | Controlador | Servicio | Repositorios principales |
|---|---|---|---|---|
| `POST /api/pedidos` | `POST /pedidos` | Crear/confirmar carrito | Confirmar carrito transaccionalmente | Productos, pedidos |
| `GET /api/pedidos` | `GET /pedidos` | Listar pedidos | Listar según identidad, rol y filtros | Pedidos |
| `GET /api/pedidos/:id` | `GET /pedidos/:id` | Obtener detalle | Consultar con alcance autorizado | Pedidos |
| `PATCH /api/pedidos/:id/estado` | `PATCH /pedidos/:id/estado` | Actualizar estado | Validar transición y propiedad | Pedidos |

La aplicación monta el router de pedidos una sola vez bajo `/api`; el router declara paths relativos como `/pedidos`. Así se evita repetir `/api` en las rutas internas.

### 4.5 Flujo de middleware

1. Identificar la ruta protegida.
2. Autenticar y autorizar por rol.
3. Para POST y PATCH, verificar Content-Type, limitar el body a 32 KiB y parsear JSON.
4. Validar parámetros, consulta y cuerpo; rechazar campos no admitidos.
5. Controlador: invocar el servicio con DTO e identidad autenticada.
6. Servicio: comprobar propiedad y reglas de negocio; usar repositorios.
7. Mapear resultado al contrato HTTP.

El manejador central de errores se registra al final. La autorización por propiedad no se sustituye por el middleware de rol. Un límite del transporte puede actuar antes de la autenticación; no se procesa el JSON antes de autenticar en el router.

### 4.6 Tipos y contratos internos

Se deben distinguir estos grupos, sin equipararlos automáticamente:

- **Identidad autenticada:** ID de usuario y rol, obtenidos del contexto de autenticación.
- **DTO de entrada:** elementos del carrito; filtros y paginación; estado solicitado.
- **Modelos de persistencia:** representaciones de `usuarios`, `productos`, `pedidos` y `detalle_pedido` según columnas PostgreSQL y sus claves.
- **Objetos de servicio:** resultado de confirmación multicooperativa, pedido consultado, conjunto paginado y resultado de transición.
- **DTO de salida:** `PedidoResumen`, `PedidoDetalle`, `LineaPedido`, `Paginacion` y `RespuestaError`, conforme al contrato aprobado.
- **Errores de aplicación:** validación, autenticación/autorización, no encontrado, conflicto de negocio y error inesperado.

La salida HTTP debe ser un mapeo explícito, no la serialización directa de filas o modelos de persistencia. No deben incluirse hashes, datos internos ni propiedades no aprobadas.

Los importes deben conservarse como cadenas decimales en el límite HTTP y procesarse con aritmética decimal exacta. No usar `number` para cálculos monetarios definitivos. Aunque el precio unitario use `NUMERIC(12,2)`, la suma de muchas líneas puede superar su precisión; los derivados se calculan con NUMERIC sin precisión fija y se serializan con dos decimales. Los valores no finitos, como `NaN`, deben rechazarse en cualquier frontera que acepte números monetarios, aunque el POST no acepte importes del cliente.

## 5. Flujos de negocio y transacciones

### 5.1 Confirmación de pedidos

1. Obtener la identidad del comprador desde el contexto autenticado.
2. Validar body estricto: JSON válido, campos permitidos, carrito no vacío, máximo de 100 productos distintos e IDs y cantidades enteros positivos dentro del rango `INTEGER`.
3. Rechazar productos repetidos.
4. Dentro de una transacción, leer y bloquear las filas de productos en orden estable por ID, validar existencia, disponibilidad y stock; obtener de allí la cooperativa y el precio vigente.
5. Agrupar líneas por cooperativa y crear un pedido `recibido` por cada grupo.
6. Insertar detalles con precios históricos leídos de PostgreSQL y cantidades solicitadas.
7. Descontar el stock dentro de la misma transacción, protegiendo la operación ante confirmaciones concurrentes.
8. Confirmar todo junto. Si falla cualquier grupo o línea, revertir toda la solicitud: no quedan pedidos parciales ni descuentos parciales.

Los subtotales y totales se calculan con aritmética decimal a partir de las líneas; nunca se toman como valores definitivos del cliente.

```mermaid
flowchart TD
    A[POST /api/pedidos] --> B[Autenticar y validar entrada]
    B --> C[Adquirir conexión e iniciar transacción]
    C --> D[Leer y bloquear productos en orden estable]
    D --> E{Existentes, activos y stock suficiente}
    E -- No --> R[Rollback]
    E -- Sí --> F[Agrupar por cooperativa]
    F --> G[Crear pedidos y líneas con precio histórico]
    G --> H[Descontar stock condicionalmente]
    H --> I{Todas las operaciones exitosas}
    I -- No --> R
    I -- Sí --> J[Commit]
    R --> K[Liberar conexión]
    J --> L[Liberar conexión]
    K --> M[Respuesta de error]
    L --> N[201 con pedidos]
```

Toda operación transaccional utiliza una única conexión del pool, suministrada a los repositorios. El servicio controla inicio, commit y rollback. La conexión se libera siempre, incluso si falla una operación o el rollback; si queda inutilizable se descarta según el driver. Ante un fallo de commit con resultado incierto, no se promete que el pedido no exista ni se reintenta automáticamente.

El precio vigente se toma de las filas bloqueadas. Los importes proporcionados por el cliente se rechazan. El subtotal y el total se derivan mediante aritmética decimal exacta en PostgreSQL. No reutilizar la función de punto flotante de M1 como cálculo monetario definitivo del backend.

### 5.2 Consulta de pedidos

- Listado: acotar por identidad y rol, filtrar por estado, ordenar por fecha e ID descendentes y obtener metadatos del mismo conjunto autorizado.
- Detalle: consultar por ID y propiedad en el mismo alcance; inexistente o ajeno devuelve el mismo 404.
- Los datos históricos se toman de las líneas confirmadas, sin consultar el precio vigente para recalcular importes.

### 5.3 Cambios de estado

La cooperativa propietaria solicita uno de los tres estados. Leer y bloquear el pedido autorizado dentro de una transacción, evaluar la transición sobre el estado vigente, escribir únicamente el estado y fecha correspondiente, confirmar y liberar la conexión. Las solicitudes repetidas válidas no cambian fechas.

| Estado actual \ solicitado | `recibido` | `preparado` | `entregado` |
|---|---|---|---|
| `recibido` | `200`, sin cambios en las marcas de tiempo | `200`, avanza; establece `preparadoEn` | `409 TRANSICION_ESTADO_NO_PERMITIDA` |
| `preparado` | `409 TRANSICION_ESTADO_NO_PERMITIDA` | `200`, sin cambios en las marcas de tiempo | `200`, avanza; establece `entregadoEn` |
| `entregado` | `409 TRANSICION_ESTADO_NO_PERMITIDA` | `409 TRANSICION_ESTADO_NO_PERMITIDA` | `200`, sin cambios en las marcas de tiempo |

Un estado desconocido no entra en la matriz: responde `400 ESTADO_INVALIDO`.

Ante dos PATCH concurrentes, la primera transición válida que se confirme define el estado vigente. La otra operación vuelve a comprobar el estado dentro de la escritura atómica: si su transición es ahora salto o retroceso, responde `409 TRANSICION_ESTADO_NO_PERMITIDA`; si la petición coincide con el estado que ya quedó vigente, responde `200` sin tocar fechas.

Un conflicto transaccional que no pueda resolverse mediante la reevaluación se traduce al error concurrente acordado cuando corresponda. El stock insuficiente detectado tras bloquear conserva su código específico.

## 6. Validaciones y errores

### 6.1 Validaciones comunes y prioridad

#### Autenticación y roles

- Sin identidad autenticada: `401 NO_AUTENTICADO`.
- Rol no autorizado para el endpoint: `403 ROL_NO_AUTORIZADO`.
- La identidad, el rol y la propiedad nunca se aceptan como valores del cliente.
- Un pedido existente pero ajeno al usuario se trata como inexistente: `404 RECURSO_NO_ENCONTRADO`.

#### Identificadores y parámetros

- IDs de ruta y parámetros numéricos de consulta deben usar dígitos decimales, sin signo, espacios, fracciones ni exponentes. Para números JSON se valida el valor entero parseado, no su notación léxica.
- El rango permitido es `1..2147483647`, correspondiente a PostgreSQL `INTEGER`.
- La representación JSON de IDs y cantidades debe ser numérica entera; no se aceptan cadenas ni valores fraccionarios.
- `pagina`: entero positivo dentro del rango INTEGER; `limite`: entero entre 1 y 100. Predeterminados: página 1 y límite 20.
- `estado` de filtro debe ser uno de `recibido`, `preparado`, `entregado`.
- Se rechazan parámetros de consulta desconocidos, repetidos o no escalares.
- Una página fuera del rango que contiene datos devuelve `200` con arreglo vacío y metadatos de paginación del conjunto filtrado.

#### Content-Type y JSON

- POST y PATCH requieren `application/json`, admitiendo parámetros estándar del tipo, como `charset`.
- Otro tipo de contenido: `415 TIPO_CONTENIDO_NO_ADMITIDO`.
- JSON malformado: `400 SOLICITUD_INVALIDA`.
- Se rechazan propiedades desconocidas, propiedades incompatibles con el endpoint y valores fuera de los enumerados.
- GET no exige Content-Type, pues no lleva body en este contrato.

#### Tamaño de solicitudes

Límite del body JSON: 32 KiB (32768 bytes), además de 100 productos distintos. Si se supera, responder `413 CUERPO_DEMASIADO_GRANDE` y detener la acumulación/decodificación. Un límite del transporte o proxy puede rechazar antes de autenticar; la prioridad siguiente describe las solicitudes que llegan al router.

#### Valores monetarios

- POST y PATCH no aceptan precios, subtotales ni totales del cliente.
- Los precios unitarios se leen de PostgreSQL como `NUMERIC(12,2)`.
- Los importes derivados deben calcularse con aritmética decimal exacta; no se usa `number` de punto flotante para importes definitivos.
- Rechazar `NaN`, `Infinity`, `-Infinity`, valores decimales inválidos y resultados fuera del rango representable acordado.
- Un total derivado puede superar el rango de `NUMERIC(12,2)`; no se almacena ni se limita a la precisión del precio unitario. El formato de salida sigue siendo cadena decimal. Con los límites del modelo, el máximo teórico de un carrito es `2147483646997852516353.00` ARS (100 líneas al precio y cantidad máximos); usar `NUMERIC` sin precisión fija para los derivados y serializar con dos decimales. No es un objetivo comercial de volumen.

#### Prioridad de errores

Para rutas protegidas:

1. Ruta inexistente o método no registrado: `404 RECURSO_NO_ENCONTRADO`.
2. Autenticación: `401`.
3. Rol: `403`.
4. Content-Type en POST/PATCH: `415`.
5. Límite del body: `413`.
6. JSON malformado: `400`.
7. Campos y parámetros: `400`.
8. Existencia y propiedad; para POST comprobar primero productos inexistentes, luego inactivos y luego stock insuficiente, sobre filas bloqueadas.
9. Integridad/concurrencia de base de datos.
10. Error inesperado: `500`.

Así, un usuario sin el rol adecuado recibe `403` antes de que el servidor procese su body. Un usuario con rol adecuado pero body inválido recibe el error estructural correspondiente.

### 6.2 Validaciones específicas

#### `POST /api/pedidos`

| Campo o condición | Regla | Capa | HTTP / código | Comportamiento |
|---|---|---|---|---|
| Usuario | Debe estar autenticado | Middleware de autenticación | `401 NO_AUTENTICADO` | No procesar body |
| Rol | Debe ser comprador | Middleware de rol | `403 ROL_NO_AUTORIZADO` | No procesar body |
| Content-Type | JSON admitido | Middleware de contenido | `415 TIPO_CONTENIDO_NO_ADMITIDO` | No parsear body |
| Tamaño | Dentro del límite configurado | Transporte | `413 CUERPO_DEMASIADO_GRANDE` | Rechazar antes de acumular body |
| JSON | Sintaxis válida | Parser | `400 SOLICITUD_INVALIDA` | Rechazar body |
| Campos | Solo `productos` y campos definidos para sus elementos | Validador de entrada | `400 SOLICITUD_INVALIDA` | Rechazar campos desconocidos |
| `productos` | Array no vacío, máximo 100 elementos | Validador de entrada | `400 SOLICITUD_INVALIDA` | No iniciar operación |
| `productoId` | Entero positivo dentro de `INTEGER` | Validador de entrada | `400 SOLICITUD_INVALIDA` | Rechazar |
| `cantidad` | Entero positivo dentro de `INTEGER` | Validador de entrada | `400 SOLICITUD_INVALIDA` | Rechazar |
| Duplicados | Un ID de producto por solicitud | Validador de entrada | `400 PRODUCTO_DUPLICADO` | Rechazar carrito |
| Identidad/precios | No se aceptan IDs de usuario, cooperativa ni importes | Validador de entrada | `400 SOLICITUD_INVALIDA` | Rechazar campos |
| Existencia | Cada producto existe | Servicio/repositorio | `404 PRODUCTO_NO_ENCONTRADO` | No confirmar |
| Disponibilidad | Cada producto está activo | Servicio/repositorio | `409 PRODUCTO_NO_DISPONIBLE` | Rollback |
| Stock | Suficiente para cada cantidad | Servicio/transacción | `409 STOCK_INSUFICIENTE` | Rollback completo |
| Cooperativa | Derivada de cada producto en PostgreSQL | Servicio/repositorio | — | Agrupar desde datos confiables |
| Concurrencia | Revalidar stock luego del bloqueo | Servicio/repositorio | `409 CONFLICTO_CONCURRENTE` o `STOCK_INSUFICIENTE` según la causa | Rollback completo |

#### `GET /api/pedidos`

| Campo o condición | Regla | Capa | HTTP / código | Comportamiento |
|---|---|---|---|---|
| Usuario | Debe estar autenticado | Middleware de autenticación | `401 NO_AUTENTICADO` | No listar |
| Rol | Comprador o cooperativa | Middleware de rol | `403 ROL_NO_AUTORIZADO` | No listar |
| Query | Solo `estado`, `pagina`, `limite` | Validador de query | `400 SOLICITUD_INVALIDA` | Rechazar parámetros desconocidos |
| `estado` | Uno de los tres estados conocidos | Validador de query | `400 ESTADO_INVALIDO` | Rechazar filtro |
| `pagina` | Entero positivo | Validador de query | `400 SOLICITUD_INVALIDA` | Rechazar |
| `limite` | Entero de 1 a 100 | Validador de query | `400 SOLICITUD_INVALIDA` | Rechazar |
| Alcance | Filtrar por comprador autenticado o cooperativa autenticada | Servicio/repositorio | — | No aceptar IDs de alcance del cliente |
| Sin resultados | Lista vacía válida | Servicio/controlador | `200` | Incluir metadatos con `totalRegistros: 0`, `totalPaginas: 0` |

Orden: `confirmadoEn` descendente y, luego, `id` descendente. Totales de paginación calculados después de autorización y filtros.

#### `GET /api/pedidos/:id`

| Campo o condición | Regla | Capa | HTTP / código | Comportamiento |
|---|---|---|---|---|
| Usuario | Debe estar autenticado | Middleware de autenticación | `401 NO_AUTENTICADO` | No consultar como usuario anónimo |
| Rol | Comprador o cooperativa | Middleware de rol | `403 ROL_NO_AUTORIZADO` | Rechazar |
| `id` | Entero positivo dentro de `INTEGER` | Validador de ruta | `400 SOLICITUD_INVALIDA` | Rechazar formato inválido |
| Existencia y propiedad | Pedido visible solo para comprador propietario o cooperativa propietaria | Servicio/repositorio | `404 RECURSO_NO_ENCONTRADO` | Misma respuesta para inexistente y ajeno |
| Líneas | Precios y cantidades históricos no alterables | Servicio/repositorio | — | Devolver valores históricos |

#### `PATCH /api/pedidos/:id/estado`

| Campo o condición | Regla | Capa | HTTP / código | Comportamiento |
|---|---|---|---|---|
| Usuario | Debe estar autenticado | Middleware de autenticación | `401 NO_AUTENTICADO` | No procesar body |
| Rol | Debe ser cooperativa | Middleware de rol | `403 ROL_NO_AUTORIZADO` | No procesar body |
| Content-Type | JSON admitido | Middleware de contenido | `415 TIPO_CONTENIDO_NO_ADMITIDO` | No parsear body |
| Tamaño/JSON | Dentro del límite y sintaxis válida | Transporte/parser | `413 CUERPO_DEMASIADO_GRANDE` / `400 SOLICITUD_INVALIDA` | Rechazar |
| Body | Solo propiedad `estado` | Validador de entrada | `400 SOLICITUD_INVALIDA` | Rechazar campos adicionales |
| Estado | Uno de los tres estados conocidos | Validador de entrada | `400 ESTADO_INVALIDO` | Rechazar desconocido |
| `id` | Entero positivo dentro de `INTEGER` | Validador de ruta | `400 SOLICITUD_INVALIDA` | Rechazar formato inválido |
| Existencia y propiedad | Cooperativa debe ser propietaria | Servicio/repositorio | `404 RECURSO_NO_ENCONTRADO` | Ocultar existencia ajena |
| Repetición | Estado solicitado igual al actual | Servicio | `200` | No modificar marcas de tiempo |
| Transición | Avance de un paso | Servicio/operación atómica | `200` | Actualizar estado y fecha correspondiente |
| Salto/retroceso | No permitido | Servicio | `409 TRANSICION_ESTADO_NO_PERMITIDA` | No cambiar datos |
| Carrera concurrente | Conflicto transaccional no resoluble mediante la reevaluación del estado | Servicio/repositorio | `409 CONFLICTO_CONCURRENTE` | No sobrescribir cambio |

### 6.3 Catálogo de errores

| HTTP | Código | Mensaje | Condición | `details` permitido | Endpoints |
|---|---|---|---|---|---|
| 400 | `SOLICITUD_INVALIDA` | La solicitud no tiene un formato válido. | JSON malformado, campo desconocido, tipo/rango/parámetro inválido. | Nombres de campos y motivo genérico; sin valores sensibles. | Todos |
| 400 | `PRODUCTO_DUPLICADO` | Cada producto debe aparecer una sola vez en el carrito. | ID repetido en POST. | `productoId` repetido. | POST |
| 400 | `ESTADO_INVALIDO` | El estado solicitado no es válido. | Estado desconocido o filtro de estado inválido. | Campo y lista de estados permitidos. | GET listado, PATCH |
| 401 | `NO_AUTENTICADO` | Se requiere autenticación. | No hay identidad autenticada. | Vacío. | Todos |
| 403 | `ROL_NO_AUTORIZADO` | No tienes permiso para realizar esta operación. | Rol no habilitado para la operación. | Vacío. | Todos |
| 404 | `RECURSO_NO_ENCONTRADO` | No se encontró el recurso solicitado. | Pedido inexistente o no visible para el usuario. | Vacío. | GET individual, PATCH; rutas no registradas |
| 404 | `PRODUCTO_NO_ENCONTRADO` | No se encontró uno o más productos. | Producto inexistente al confirmar. | Solo IDs inexistentes de la solicitud. | POST |
| 409 | `PRODUCTO_NO_DISPONIBLE` | Uno o más productos no están disponibles. | Producto inactivo. | `productoId`, sin datos de propietario. | POST |
| 409 | `STOCK_INSUFICIENTE` | No hay stock suficiente para confirmar el carrito. | Stock menor que la cantidad solicitada. | `productoId`; evitar revelar stock interno si no se aprueba. | POST |
| 409 | `TRANSICION_ESTADO_NO_PERMITIDA` | El pedido no puede pasar al estado solicitado. | Salto o retroceso. | Estado actual y solicitado solo si el usuario está autorizado a ver el pedido. | PATCH |
| 409 | `CONFLICTO_CONCURRENTE` | El recurso cambió durante la operación; vuelve a consultar su estado. | Conflicto concurrente no resoluble como transición ordinaria o condición de stock. | Tipo general de conflicto; sin SQL ni detalles internos. | POST, PATCH |
| 413 | `CUERPO_DEMASIADO_GRANDE` | El contenido de la solicitud supera el límite permitido. | Body excede el límite de bytes. | `limiteBytes: 32768`. | POST, PATCH |
| 415 | `TIPO_CONTENIDO_NO_ADMITIDO` | Se requiere una solicitud JSON. | Content-Type no admitido. | Tipo esperado. | POST, PATCH |
| 500 | `ERROR_INTERNO` | Ocurrió un error interno. | Error inesperado. | Vacío. | Todos |

`CONFLICTO_CONCURRENTE` debe reservarse para una carrera real o conflicto transaccional. Stock insuficiente conocido tras la revalidación debe comunicarse como `STOCK_INSUFICIENTE`. Errores PostgreSQL de integridad inesperados no deben convertirse automáticamente en errores de negocio.

#### Códigos PostgreSQL

El repositorio o servicio puede clasificar errores conocidos por SQLSTATE, pero nunca devolver el SQLSTATE, consulta, constraint o mensaje del driver directamente. Por ejemplo, una restricción incumplida inesperadamente puede registrarse y responder `500 ERROR_INTERNO`; una colisión concurrente reconocida y recuperable puede responder `409 CONFLICTO_CONCURRENTE`.

### 6.4 Ejemplos JSON

#### Solicitud inválida

```json
{
  "error": {
    "code": "SOLICITUD_INVALIDA",
    "message": "La solicitud no tiene un formato válido.",
    "details": [
      { "field": "productos[0].cantidad", "reason": "Debe ser un entero positivo." }
    ]
  }
}
```

#### Producto duplicado

```json
{
  "error": {
    "code": "PRODUCTO_DUPLICADO",
    "message": "Cada producto debe aparecer una sola vez en el carrito.",
    "details": [{ "productoId": 18 }]
  }
}
```

#### Usuario no autenticado

```json
{
  "error": {
    "code": "NO_AUTENTICADO",
    "message": "Se requiere autenticación.",
    "details": []
  }
}
```

#### Rol no autorizado

```json
{
  "error": {
    "code": "ROL_NO_AUTORIZADO",
    "message": "No tienes permiso para realizar esta operación.",
    "details": []
  }
}
```

#### Pedido inexistente o ajeno

```json
{
  "error": {
    "code": "RECURSO_NO_ENCONTRADO",
    "message": "No se encontró el recurso solicitado.",
    "details": []
  }
}
```

#### Producto inexistente

```json
{
  "error": {
    "code": "PRODUCTO_NO_ENCONTRADO",
    "message": "No se encontró uno o más productos.",
    "details": [{ "productoId": 999 }]
  }
}
```

#### Producto inactivo

```json
{
  "error": {
    "code": "PRODUCTO_NO_DISPONIBLE",
    "message": "Uno o más productos no están disponibles.",
    "details": [{ "productoId": 18 }]
  }
}
```

#### Stock insuficiente

```json
{
  "error": {
    "code": "STOCK_INSUFICIENTE",
    "message": "No hay stock suficiente para confirmar el carrito.",
    "details": [{ "productoId": 18 }]
  }
}
```

#### Transición prohibida

```json
{
  "error": {
    "code": "TRANSICION_ESTADO_NO_PERMITIDA",
    "message": "El pedido no puede pasar al estado solicitado.",
    "details": [
      { "estadoActual": "recibido", "estadoSolicitado": "entregado" }
    ]
  }
}
```

#### Conflicto concurrente

```json
{
  "error": {
    "code": "CONFLICTO_CONCURRENTE",
    "message": "El recurso cambió durante la operación; vuelve a consultar su estado.",
    "details": []
  }
}
```

#### Tipo de contenido no admitido

```json
{
  "error": {
    "code": "TIPO_CONTENIDO_NO_ADMITIDO",
    "message": "Se requiere una solicitud JSON.",
    "details": [{ "expected": "application/json" }]
  }
}
```

#### Error interno

```json
{
  "error": {
    "code": "ERROR_INTERNO",
    "message": "Ocurrió un error interno.",
    "details": []
  }
}
```

#### Estado inválido

```json
{"error":{"code":"ESTADO_INVALIDO","message":"El estado solicitado no es válido.","details":[{"field":"estado","permitidos":["recibido","preparado","entregado"]}]}}
```

#### Cuerpo demasiado grande

```json
{"error":{"code":"CUERPO_DEMASIADO_GRANDE","message":"El contenido de la solicitud supera el límite permitido.","details":[{"limiteBytes":32768}]}}
```


### 6.5 Manejo centralizado, privacidad y configuración

- **Errores conocidos de entrada y negocio:** conservar su código HTTP, código interno y `message`; limitar `details` a datos útiles y autorizados.
- **Errores de autenticación/autorización:** usar respuestas uniformes; no exponer credenciales ni datos de sesión.
- **Errores de PostgreSQL:** clasificar solo los casos conocidos necesarios. No reenviar mensajes del driver, SQLSTATE, nombres de tablas, constraints ni consultas.
- **Errores inesperados:** registrar internamente con un identificador de correlación y devolver `500 ERROR_INTERNO`.
- **Rollback:** cualquier error durante una transacción activa antes del commit debe intentar revertirla; la conexión debe liberarse tanto después del commit como del rollback.
- **Nunca enviar al cliente:** hashes, credenciales, tokens, SQL, stack traces, cadena de conexión, datos de otros usuarios o detalles internos de infraestructura.
- **Registro interno:** tipo de error, endpoint, identificador de correlación y contexto mínimo necesario. Evitar body completo, credenciales y datos personales innecesarios.

- Leer configuración de variables de entorno y validar al iniciar; no almacenar secretos en el repositorio.
- Configurar un pool de PostgreSQL en un único módulo de infraestructura, con límites y cierre ordenado.
- Mantener credenciales y cadenas de conexión fuera de logs y respuestas HTTP.
- Usar consultas parametrizadas desde los repositorios.
- No confiar en IDs de usuario, cooperativa ni precios suministrados por el cliente.
- Comprobar roles y propiedad del recurso por separado.
- No exponer hashes, stack traces, SQL ni detalles de conexión.
- Ante errores no previstos, responder con un código genérico y conservar detalles solo en logs protegidos.
- En cálculos, validar valores decimales y evitar conversión a coma flotante. Los totales derivados se calculan con NUMERIC sin precisión fija.

## 7. Estrategia de pruebas

Las pruebas unitarias verifican lógica aislada; las pruebas de integración que comprueban concurrencia, transacciones y restricciones deben ejecutarse contra PostgreSQL real. No se reportan resultados: son casos propuestos.

| ID | Endpoint/componente | Entrada | Condición inicial | Resultado esperado | Tipo |
|---|---|---|---|---|---|
| V01 | Middleware autenticación | POST sin identidad | Sin usuario autenticado | `401 NO_AUTENTICADO`; body no procesado | Unitaria/integración HTTP |
| V02 | Middleware rol | POST con rol cooperativa | Usuario autenticado | `403 ROL_NO_AUTORIZADO`; body no procesado | Unitaria/integración HTTP |
| V03 | Middleware Content-Type | POST o PATCH como texto | Rol correcto | `415 TIPO_CONTENIDO_NO_ADMITIDO` | Integración HTTP |
| V04 | Parser JSON | Body JSON malformado | Content-Type correcto | `400 SOLICITUD_INVALIDA` | Integración HTTP |
| V05 | Límite de body | Body supera límite | Usuario y rol válidos | `413 CUERPO_DEMASIADO_GRANDE` | Integración HTTP |
| P01 | POST | Carrito válido, una cooperativa | Productos activos y con stock | `201`; un pedido y todas sus líneas | Integración PostgreSQL |
| P02 | POST | Carrito válido, dos cooperativas | Productos disponibles en ambas | `201`; un pedido por cooperativa | Integración PostgreSQL |
| P03 | POST | Producto duplicado | Cualquier catálogo | `400 PRODUCTO_DUPLICADO`; sin escrituras | Unitaria y HTTP |
| P04 | POST | 101 productos distintos | Productos disponibles | `400 SOLICITUD_INVALIDA`; sin transacción de escritura | Unitaria y HTTP |
| P05 | POST | ID 0, fraccionario o mayor que `INTEGER` | — | `400 SOLICITUD_INVALIDA` | Unitaria y HTTP |
| P06 | POST | Cantidad 0, fraccionaria o fuera de rango | — | `400 SOLICITUD_INVALIDA` | Unitaria y HTTP |
| P07 | POST | Producto inexistente | — | `404 PRODUCTO_NO_ENCONTRADO` | Integración PostgreSQL |
| P08 | POST | Producto inactivo | Producto existe y está inactivo | `409 PRODUCTO_NO_DISPONIBLE`; sin cambios | Integración PostgreSQL |
| P09 | POST | Cantidad mayor que stock | Stock conocido menor que solicitud | `409 STOCK_INSUFICIENTE`; sin pedidos | Integración PostgreSQL |
| P10 | POST | Enviar precio, total o compradorId | Body incluye campo adicional | `400 SOLICITUD_INVALIDA` | Unitaria y HTTP |
| P11 | POST | Falla al insertar segundo grupo cooperativo | Transacción con más de un grupo | Rollback de pedidos, líneas y stock | Integración PostgreSQL real |
| P12 | Repositorios/POST | Confirmaciones simultáneas que compiten por stock | Stock no alcanza para ambas | Como máximo una confirma; stock nunca negativo | Integración PostgreSQL real |
| P13 | Repositorios/POST | Precios cambian después de confirmar | Pedido ya persistido | Precio histórico permanece igual | Integración PostgreSQL real |
| L01 | GET listado | Parámetros válidos y resultados | Pedidos de varios usuarios | Solo conjunto autorizado, orden estable y metadatos correctos | Integración PostgreSQL |
| L02 | GET listado | Sin resultados | Usuario válido sin pedidos | `200`, arreglo vacío, totales cero | Integración |
| L03 | GET listado | `limite=101`, página inválida o query desconocida | Usuario válido | `400 SOLICITUD_INVALIDA` | Unitaria y HTTP |
| D01 | GET individual | Pedido propio | Comprador propietario | `200` con detalle histórico | Integración PostgreSQL |
| D02 | GET individual | Pedido ajeno o inexistente | Usuario autenticado | Misma respuesta `404 RECURSO_NO_ENCONTRADO` | Integración |
| E01 | PATCH | `recibido` → `preparado` | Cooperativa propietaria | `200`; se establece solo fecha de preparación | Integración PostgreSQL |
| E02 | PATCH | `preparado` → `entregado` | Cooperativa propietaria | `200`; se establece fecha de entrega | Integración PostgreSQL |
| E03 | PATCH | Estado actual repetido | Pedido válido | `200`; timestamps idénticos | Integración PostgreSQL |
| E04 | PATCH | Estado desconocido | Cooperativa propietaria | `400 ESTADO_INVALIDO` | Unitaria y HTTP |
| E05 | PATCH | Salto o retroceso | Cooperativa propietaria | `409 TRANSICION_ESTADO_NO_PERMITIDA` | Unitaria e integración |
| E06 | PATCH | Pedido de otra cooperativa | Cooperativa distinta | `404 RECURSO_NO_ENCONTRADO` | Integración |
| E07 | PATCH | Dos avances concurrentes | Misma cooperativa | Reevaluar estado bloqueado: 200 sin cambio, avance válido o 409 según matriz | Integración PostgreSQL real |
| R01 | Manejo errores | Error inesperado simulado | — | `500 ERROR_INTERNO`; sin stack trace ni SQL en body | Unitaria/integración HTTP |
| R02 | Importes | Decimal no finito o inválido interno | Datos preparados para cálculo | 500 ERROR_INTERNO; rollback si existe transacción | Unitaria |
| R03 | Importes | Total derivado mayor que `NUMERIC(12,2)` | Varias líneas válidas | Cálculo exacto con NUMERIC sin precisión fija; nunca overflow silencioso | Unitaria y PostgreSQL real |
| V06 | Middleware | Usuario no autenticado con JSON malformado | Solicitud llega al router | `401`; no parsear JSON | HTTP |
| V07 | Query | `pagina=1&pagina=2` | Usuario válido | `400 SOLICITUD_INVALIDA` | Unitaria y HTTP |
| P14 | POST | 100 productos distintos | Stock suficiente | `201`; todas las líneas persistidas | PostgreSQL real |
| P15 | POST | Carrito vacío o body de tipo array/null | Rol comprador | `400 SOLICITUD_INVALIDA` | Unitaria y HTTP |
| P16 | Repositorio | Línea con cooperativa distinta | Pedido y producto de diferentes cooperativas | FK compuesta rechaza la escritura | PostgreSQL real |
| P17 | Repositorio | Precio unitario NaN | Escritura de prueba | Restricción rechaza el valor | PostgreSQL real |
| P18 | POST | Dos grupos, uno sin stock | Productos existentes | `409 STOCK_INSUFICIENTE`; sin cambios en ningún grupo | PostgreSQL real |
| L04 | GET listado | Página posterior a la última | Existen pedidos autorizados | `200`; lista vacía, totales reales | Integración |
| L05 | GET listado | Filtro de estado desconocido | Usuario válido | `400 ESTADO_INVALIDO` | Unitaria y HTTP |
| E08 | PATCH | Dos solicitudes simultáneas a preparado | Estado recibido | Ambas 200; una transición y fecha idéntica | PostgreSQL real |
| E09 | Servicio | Nueve pares de estados | Cada estado inicial | Resultado conforme a la matriz completa | Unitaria |
| E10 | PATCH | Usuario comprador | Pedido propio | `403 ROL_NO_AUTORIZADO` | HTTP |
| R04 | Transacción | Error intermedio o rollback fallido | Conexión adquirida | Liberar o descartar conexión dañada; no ocultar el error original | Unitaria e integración |
| R05 | Importes | Precio 0.10, cantidad 3 | Producto válido | Subtotal exacto "0.30" | PostgreSQL real |


Las pruebas son planificadas, no ejecutadas. Las garantías de aislamiento, concurrencia, claves foráneas y rollback deben probarse con una base PostgreSQL de pruebas separada y sin credenciales de producción.

## 8. Trazabilidad

| Validación o error | Modelo/restricción relacionada | Endpoint | Componente |
|---|---|---|---|
| Rol comprador/cooperativa | `usuarios.rol` | Todos | Autenticación, middleware de rol y servicio |
| IDs y rangos | IDs `INTEGER IDENTITY` y FKs | Todos | Validador de parámetros/body |
| Producto activo y stock | `productos.activo`, `productos.stock >= 0` | POST | Servicio, repositorios y transacción |
| Precio histórico | `productos.precio`, `detalle_pedido.precio_unitario` | POST/GET | Repositorio y mapeo DTO |
| Producto del pedido pertenece a su cooperativa | FK compuestas de detalle | POST | Modelo PostgreSQL y repositorio |
| Atomicidad multicooperativa | `pedidos`, `detalle_pedido`, `productos.stock` | POST | Servicio y repositorios transaccionales |
| Propiedad del pedido | `pedidos.comprador_id`, `pedidos.cooperativa_id` | GET individual, PATCH, listado | Servicio y consultas acotadas |
| Estados y fechas coherentes | `pedidos.estado`, `preparado_en`, `entregado_en` | PATCH | Servicio, operación atómica y BD |
| Inmutabilidad de líneas | `detalle_pedido.cantidad`, `precio_unitario` | PATCH y persistencia | Servicio/repositorio y controles de BD |
| Error con body inválido | Contrato REST `RespuestaError` | POST/PATCH | Parser, validador y errores centralizados |
| Paginación y autorización | Pedidos filtrados por propietario | GET listado | Servicio/repositorio |

## 9. Limitaciones y decisiones pendientes

- Elegir el controlador de PostgreSQL, mecanismo de autenticación, validadores y logging durante la implementación, sin incorporar dependencias sin autorización.
- No se implementa idempotencia persistente de POST. Deshabilitar el botón de confirmación durante el envío y evitar reintentos automáticos; una respuesta perdida puede conducir a duplicaciones. Evaluar claves de idempotencia en una etapa posterior.
- El modelo no guarda nombres históricos de productos. Solo se garantizan cantidades y precios históricos.
- Confirmar con los requisitos completos del proyecto integrador si se exige persistir pedidos pendientes de confirmación; este diseño los mantiene en Redux.
- Inmutabilidad de líneas y roles de las FK se controlan inicialmente desde el backend; evaluar refuerzos en la base si se requieren otros escritores.
- Verificar la serialización decimal exacta con el controlador elegido y el comportamiento de errores de PostgreSQL sin exponer detalles internos.
- Los resultados y decisiones del diseño no demuestran que existan endpoints funcionales.

## 10. Referencias del proyecto

- [Instrucciones generales](../AGENTS.md)
- [Instrucciones de Copilot](../.github/copilot-instructions.md)
- [Arquitectura general](architecture.md)
- [Bitácora M2](bitacora-m2.md)
- [Biblioteca de prompts](prompts.md)
- [Comparativa M1](comparativa-m1.md)
- [Skill nuevo-endpoint](../.agents/skills/nuevo-endpoint/SKILL.md)
- [Skill debug-error](../.agents/skills/debug-error/SKILL.md)
- [Skill refactor-seguro](../.agents/skills/refactor-seguro/SKILL.md)

Las propuestas de Copilot se generaron mediante P002, P002.1, P003, P003.1, P004 y P005. El registro de los prompts y las revisiones se conserva por separado en la bitácora M2. Copilot contó con contexto de la conversación y, en las últimas respuestas, los archivos de instrucciones adjuntos; no pudo inspeccionar todos los archivos del repositorio.
