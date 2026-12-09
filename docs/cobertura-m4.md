# Cobertura inicial M4

## Ejecución y alcance

- Fecha: 2026-12-09.
- Vitest: 5.1.2.
- Proveedor: `@vitest/coverage-v8` 5.1.2, instalado como dependencia de desarrollo y compatible con Vitest 5.1.2.
- Comando de medición: `npm.cmd run test:coverage` desde `api/` (`vitest run --coverage`).
- Resultado de la suite ordinaria: 138 pruebas aprobadas en 8 archivos.
- Inclusión: todos los archivos `api/src/**/*.ts`, incluso los no importados por pruebas. No se configuraron exclusiones.
- Reportes: `text`, `html`, `json-summary` y `lcov`, en `api/coverage/`.

La medición corresponde exclusivamente a las pruebas ordinarias. No ejecuta `tests/integracion/`, no se conectó a PostgreSQL y no se usaron credenciales. Por tanto, no incorpora las 22 pruebas de integración de pedidos ni las 10 del catálogo registradas previamente en M4.8, ni las 100 pruebas anteriores del frontend.

La configuración ordinaria de Vitest conserva su descubrimiento por defecto: la verificación ejecutó 8 archivos y 138 pruebas. El `.gitignore` excluye `coverage/`; se comprobó que tanto `api/coverage/coverage-summary.json` como `api/coverage/lcov.info` quedan ignorados por Git. No se fijaron umbrales.

## Verificaciones

Ejecutadas desde `api/`, en este orden:

```text
npm.cmd run typecheck  -> aprobado
npm.cmd run build      -> aprobado
npm.cmd test           -> 138 aprobadas en 8 archivos
npm.cmd run test:coverage -> 138 aprobadas en 8 archivos
```

La evidencia íntegra del reporte `json-summary` se conserva en `docs/evidencias/m4/cobertura-inicial.json`; se copió sin editar desde `api/coverage/coverage-summary.json`.

## Cobertura global

| Métrica | Cubierto | Total | Cobertura |
|---|---:|---:|---:|
| Statements | 352 | 429 | 82.05% |
| Branches | 210 | 241 | 87.13% |
| Functions | 65 | 83 | 78.31% |
| Lines | 347 | 419 | 82.81% |

## Cobertura por archivo

Los valores se presentan como porcentaje (cubiertos/total), en el orden statements, branches, functions y lines. Se incluyen archivos al 100% que el reporte de texto puede ocultar por defecto.

| Archivo | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| `src/app.ts` | 92.00% (23/25) | 92.30% (12/13) | 100% (5/5) | 92.00% (23/25) |
| `src/server.ts` | 0% (0/52) | 0% (0/12) | 0% (0/13) | 0% (0/47) |
| `src/config/baseDatos.ts` | 0% (0/6) | 100% (0/0) | 0% (0/4) | 0% (0/6) |
| `src/config/entorno.ts` | 97.22% (35/36) | 92.85% (26/28) | 100% (3/3) | 97.22% (35/36) |
| `src/controladores/pedidos.controlador.ts` | 100% (5/5) | 100% (0/0) | 100% (2/2) | 100% (5/5) |
| `src/controladores/productos.controlador.ts` | 100% (28/28) | 100% (19/19) | 100% (4/4) | 100% (28/28) |
| `src/errores/pedidos.errores.ts` | 100% (5/5) | 100% (0/0) | 100% (2/2) | 100% (5/5) |
| `src/middleware/pedidos.middleware.ts` | 95.45% (63/66) | 96.00% (48/50) | 91.66% (11/12) | 95.45% (63/66) |
| `src/repositorios/pedidos.repositorio.ts` | 75.00% (21/28) | 33.33% (4/12) | 100% (10/10) | 73.07% (19/26) |
| `src/repositorios/productos.repositorio.ts` | 100% (7/7) | 100% (0/0) | 100% (3/3) | 100% (7/7) |
| `src/rutas/pedidos.rutas.ts` | 100% (4/4) | 100% (2/2) | 100% (1/1) | 100% (4/4) |
| `src/rutas/productos.rutas.ts` | 100% (3/3) | 100% (0/0) | 100% (1/1) | 100% (3/3) |
| `src/servicios/pedidos.servicio.ts` | 98.03% (100/102) | 95.74% (45/47) | 100% (12/12) | 98.01% (99/101) |
| `src/servicios/productos.servicio.ts` | 100% (7/7) | 100% (2/2) | 100% (3/3) | 100% (6/6) |
| `src/tipos/pedidos.ts` | 0% (0/0) | 0% (0/0) | 0% (0/0) | 0% (0/0) |
| `src/tipos/productos.ts` | 0% (0/0) | 0% (0/0) | 0% (0/0) | 0% (0/0) |
| `src/utilidades/importes.ts` | 85.18% (23/27) | 80.95% (17/21) | 100% (4/4) | 85.18% (23/27) |
| `src/validaciones/pedidos.validacion.ts` | 100% (28/28) | 100% (35/35) | 100% (4/4) | 100% (27/27) |

En `tipos/*.ts` no hay sentencias ejecutables: los 0/0 no representan lógica que se haya dejado sin probar. `baseDatos.ts` tampoco contiene ramas contabilizables (0/0); su código ejecutable sí está al 0%. Los porcentajes de branches 100% en esos archivos no deben leerse como evidencia de pruebas.

## Hallazgos prioritarios

| Prioridad / archivo | Fragmento y condición no ejecutada | Riesgo y por qué no se cubre | Prueba adicional propuesta |
|---|---|---|---|
| Alta — `api/src/config/baseDatos.ts:6-16, 19, 24, 29` | `crearPool`, listener `error`, `verificarConexion` y `cerrarPool`: 0 de 6 sentencias y 0 de 4 funciones ejecutadas. | No hay pruebas unitarias del ciclo de vida del pool. Una regresión en parámetros, error de conexión inactiva, consulta de comprobación o cierre podría pasar inadvertida. La suite ordinaria usa dobles de `Pool` en el servicio; no llama estas funciones. | Mock tipado de `pg.Pool` para comprobar opciones, registro y manejo del evento `error`, `SELECT 1` y `end()`, sin abrir conexiones ni requerir PostgreSQL. |
| Alta — `api/src/server.ts:13, 16-21, 23, 29, 37-41, 43-44, 48, 52-57, 61, 63-69, 71-72, 76-81, 84, 87-90, 96, 100-101` | Todo el módulo (0/52 sentencias, 0/12 ramas y 0/13 funciones). No se recorren inicio, fallos de bind/conexión, cierre ordenado, señales, error HTTP ni guard de entrada del proceso. | La suite importa la app en memoria y evita iniciar el servidor; por eso no verifica que los recursos se cierren ante fallos o señales. Un error aquí puede dejar conexiones abiertas o hacer fallar el arranque/cierre. | Aislar el ciclo de vida con dependencias sustituibles o probarlo en un proceso hijo controlado: inicio correcto, error antes/después de crear pool, servidor no escuchando, cierre doble, error de `server.close` y señales. |
| Alta — `api/src/repositorios/pedidos.repositorio.ts:13-19, 33-36, 99-102` | Timestamp de PostgreSQL como string válido/inválido o tipo inesperado; comprador sin fila (`inexistente`) o con rol distinto (`otro`); `INSERT ... RETURNING` sin fila. | Son respuestas excepcionales del repositorio relevantes para autenticación/autorización y mapeo de resultados. Los tests del repositorio comprueban comprador válido y timestamp `Date`; el servicio simula sus respuestas y no ejecuta estas ramas internas. | Añadir tests unitarios con `PoolClient.query` simulado para cada forma de fila: sin comprador, rol no comprador, timestamp string válido, timestamp inválido/no compatible y `rows: []` al insertar. Afirmar el resultado o error esperado sin DB. |
| Media — `api/src/middleware/pedidos.middleware.ts:208-209, 217-219, 288` y `api/src/app.ts:42-44` | En el middleware, `error.type` existente pero no string; delegación con `headersSent`; `enviarErrorServicioAusente`. En Express global, reenvío del error cuando los headers ya se enviaron. | Las pruebas HTTP cubren los errores de negocio, parseo, tamaño, charset/codificación y error inesperado normal. No fuerzan un error posterior a headers enviados; la rama del servicio ausente queda detrás de autenticación y no se prueba con una identidad válida. Una delegación incorrecta puede intentar escribir dos veces o filtrar un error. | Probar el handler con `type: 42` y con `headersSent: true` verificando `next(error)`; solicitar `/api/pedidos` con identidad válida pero sin servicio; cubrir el middleware global con respuesta ya iniciada. |
| Media — `api/src/utilidades/importes.ts:33-34, 41-44, 50-53` | Rechazo de centavos negativos al multiplicar, subtotal negativo al sumar y centavos negativos al formatear. | Los tests existentes cubren cantidades inválidas y formatos/precios fuera de rango, pero no estas tres guardas defensivas. Si una futura llamada evita las validaciones actuales, importes negativos podrían propagarse. | Añadir pruebas directas de cada utilidad con valor negativo y verificar que lanza el error; mantener también las pruebas de límites válidos existentes. |
| Baja — `api/src/utilidades/importes.ts:17-19` | Rama `centavos > MAXIMO_CENTAVOS_NUMERIC_12_2`. | No hay entrada que alcance esta guarda después de validar el formato y limitar a 10 dígitos enteros: el mayor valor posible ya es `9999999999.99`. La prueba de `10000000000.00` se detiene antes, por longitud. Es una rama defensiva estructuralmente inalcanzable bajo el contrato actual, no un caso omitido de compra normal. | No fabricar una entrada mediante mocks internos. Conservar como defensa; si se cambia la representación o el límite, revisar su alcanzabilidad y añadir entonces un caso válido que la ejercite. |
| Baja — `api/src/servicios/pedidos.servicio.ts:153-155` | Segunda comprobación de que el producto siga en `bloquesPorId` durante la construcción de líneas. | Los IDs ya fueron comprobados antes de formar grupos y el mapa local no se modifica; la rama es inalcanzable por la ruta pública normal. Ninguna prueba existente puede provocarla sin introducir una mutación o una costura artificial. | No priorizar una prueba artificial. Reconsiderar solo si el flujo empieza a mutar el mapa o aparece una fuente concurrente de datos entre ambas fases. |
| Media — `api/src/servicios/pedidos.servicio.ts:231-233` | `ROLLBACK` resuelve, pero devuelve un `command` distinto de `ROLLBACK`; el cliente debe destruirse. | Las pruebas ejercitan rollback normal y rechazo de `ROLLBACK`, pero no una respuesta resuelta con comando inesperado. Se podría reutilizar un cliente en estado incierto si esta defensa se rompe. Es una rama de doble/driver anómalo, no requiere PostgreSQL real. | Configurar el doble de `query("ROLLBACK")` para resolver con otro comando; provocar un error de negocio previo y verificar que se conserva el error primario y `release(true)`. |
| Baja — `api/src/config/entorno.ts:52, 67-72` | Uso de `process.env` cuando no se pasa argumento y rechazo de un `NODE_ENV` no permitido (línea 71). | Todos los tests pasan un objeto explícito y prueban valores permitidos o ausentes, pero no el entorno real ni un nombre desconocido. Una regresión podría aceptar una configuración no soportada o ignorar el entorno del proceso. | Añadir un caso de `NODE_ENV=staging` y un caso aislado que compruebe el fallback a `process.env`, restaurando las variables al terminar. |

### Líneas y ramas sin ejecución

Las ubicaciones se extrajeron de `lcov.info`; se expresan como líneas fuente no cubiertas, y las líneas de condición indican el branch que quedó sin tomar.

| Archivo | Líneas no cubiertas | Condición/branch no tomado |
|---|---|---|
| `src/app.ts` | 43-44 | 42: `respuesta.headersSent` verdadero; reenviar a `siguiente(error)`. |
| `src/server.ts` | 13, 16-21, 23, 29, 37-41, 43-44, 48, 52-57, 61, 63-69, 71-72, 76-81, 84, 87-90, 96, 100-101 | 17: servidor escuchando; 20: error de cierre; 65: cierre ya en curso; 88: pool creado al fallar el inicio; 96 y 100: guard de ejecución directa. |
| `src/config/baseDatos.ts` | 6, 15-16, 19, 24, 29 | Sin branches contabilizados; todas las funciones están sin ejecución. |
| `src/config/entorno.ts` | 71 | 52: no se ejercitó el fallback a `process.env`; 67-71: nombre de entorno no permitido. |
| `src/middleware/pedidos.middleware.ts` | 208-209, 218-219, 288 | 208: propiedad `type` no string; 217: headers ya enviados; ruta sin servicio. |
| `src/repositorios/pedidos.repositorio.ts` | 13-16, 19, 34, 101 | `convertirTimestamp` sin entrada string ni inválida; `rows.length === 0`; rol distinto de comprador; `RETURNING` sin fila. |
| `src/servicios/pedidos.servicio.ts` | 154, 232 | 153: bloque de producto ausente en segunda pasada; 231: respuesta resuelta de `ROLLBACK` con comando inesperado. |
| `src/utilidades/importes.ts` | 18, 34, 43, 52 | 17: centavos fuera de NUMERIC tras validación previa (inalcanzable con el contrato actual); 33, 42 y 51: valores negativos. |

No hay líneas o ramas no cubiertas en `src/validaciones/pedidos.validacion.ts`; registra 100% de statements, branches, functions y lines. Esto acredita ejecución de sus ramas bajo los casos existentes, pero por sí solo no prueba que cada regla sea suficiente frente a todos los cambios futuros.

## Límites de la evidencia

- Los dobles de los tests ordinarios permiten observar llamadas y secuencia `BEGIN`/`COMMIT`/`ROLLBACK`, no persistencia, atomicidad real, aislamiento ni bloqueos de PostgreSQL.
- Los escenarios PostgreSQL de M4.8 (22 de pedidos y 10 de catálogo) constan en la evidencia previa de integración, pero no forman parte de estas métricas y no se volvieron a ejecutar.
- El descuento defensivo `rowCount === 1` tiene tests unitarios para éxito y resultados distintos de uno (0 y 2); no es un branch descubierto en esta medición. Esos dobles no demuestran el efecto de la actualización sobre stock persistido.
- Autenticación y autorización HTTP ordinarias se probaron con identidades inyectadas. Esta medición no certifica un proveedor de identidad real.
- Los archivos de tipos se incluyeron deliberadamente, aunque el compilador los borra y no contienen instrucciones ejecutables. No se excluyeron módulos de producción para elevar porcentajes.
- El directorio de reportes permanece local e ignorado; solo el `coverage-summary.json` solicitado se versiona como evidencia puntual.

## Medición final — 9 de diciembre de 2026

La verificación consolidada posterior a la corrección SEC03 volvió a ejecutar cobertura sobre la suite ordinaria final: 142 pruebas aprobadas en 9 archivos. La evidencia [verificacion-final.txt](evidencias/m4/verificacion-final.txt) registra:

| Métrica | Cobertura final |
|---|---:|
| Statements | 82,21% |
| Branches | 87,13% |
| Functions | 78,57% |
| Lines | 82,97% |

Esta medición final describe el estado actual; los valores anteriores (82,05%, 87,13%, 78,31% y 82,81%) se conservan como línea base histórica. La ejecución de cobertura repite la suite ordinaria y no añade otras 142 pruebas al total independiente de M4. Las 32 pruebas de integración PostgreSQL y las 100 pruebas de frontend no forman parte de estas métricas de backend.