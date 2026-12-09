# Auditoría de seguridad M4 — Feria Andina

- Fecha de ejecución: 2026-12-09.
- Rama inspeccionada: `m4/calidad` (seguimiento de `origin/m4/calidad`).
- Alcance: diagnóstico estático y auditoría de dependencias; no se corrigió ni se declaró corregida ninguna vulnerabilidad.
- Referencia: [OWASP Top 10:2025 en español](https://top10.owasp.org/2025/es/).

## Resumen ejecutivo

Las cuatro ejecuciones de `npm audit` terminaron con código 0 y reportaron cero vulnerabilidades. No se identificaron credenciales reales en los archivos revisables ni en los 27 commits alcanzables desde las 11 referencias locales examinadas. Los patrones que sí coincidieron corresponden a referencias de configuración y datos sintéticos de prueba.

El endpoint público del catálogo es una decisión deliberada y no se reporta como una falla de control de acceso. `POST /api/pedidos` no confía en identidades del cliente y, en la configuración actual del servidor, falla cerrado con `401`: la autenticación real sigue pendiente. La inspección no encontró una vulnerabilidad suficientemente demostrada para seleccionar como candidata de corrección con una prueba que falle en el estado actual. No se introduce un defecto artificial.

Se registran riesgos potenciales y mejoras operativas, claramente separados de vulnerabilidades confirmadas. Esta actividad modificó únicamente este documento; no cambió código de producción, pruebas, dependencias, lockfiles, migraciones ni seeds.

## Alcance y metodología

Se consultaron `AGENTS.md`, `.github/copilot-instructions.md`, `README.md`, la arquitectura, los contratos de productos y pedidos, la documentación del backend, la implementación de pedidos y la cobertura M4. Se revisaron las rutas, controladores, middleware, servicios, repositorios, configuración, frontend, pruebas, migraciones, seed, archivos de dependencias, documentación y evidencias académicas.

La revisión incluyó:

- Inspección de las rutas Express, autorización, validación, consultas SQL, transacciones, errores HTTP y renderizado React.
- `npm.cmd audit` y `npm.cmd audit --omit=dev` por separado desde `api/` y `web/`; no se ejecutó `npm audit fix` ni se actualizaron paquetes.
- Búsqueda redactada de patrones de secretos en archivos del árbol de trabajo y en el historial accesible de todas las referencias locales. La salida del escáner se limitó a ubicaciones, categorías, hashes abreviados y cantidades.
- Verificación de exclusión Git de los archivos locales `api/.env` y `api/.env.test`, sin leerlos.
- Contraste con la línea base verificada del proyecto: 138 pruebas ordinarias de backend, 32 de integración PostgreSQL, 100 pruebas anteriores de frontend y TypeScript/compilación correctos. Esta auditoría no volvió a ejecutar esas pruebas ni accedió a PostgreSQL.

El árbol de trabajo estaba limpio al comenzar la inspección. Las pruebas HTTP existentes usan dobles; las 32 pruebas de integración PostgreSQL son evidencia anterior documentada, no una ejecución de esta auditoría.

## Auditoría de dependencias

Fecha de las cuatro ejecuciones: 2026-12-09. El registro npm respondió; cada comando terminó con código de salida `0` y el resumen `found 0 vulnerabilities`.

| Componente | Comando | Código | Críticas | Altas | Moderadas | Bajas | Total |
|---|---|---:|---:|---:|---:|---:|---:|
| Backend | `npm.cmd audit` | 0 | 0 | 0 | 0 | 0 | 0 |
| Backend | `npm.cmd audit --omit=dev` | 0 | 0 | 0 | 0 | 0 | 0 |
| Frontend | `npm.cmd audit` | 0 | 0 | 0 | 0 | 0 | 0 |
| Frontend | `npm.cmd audit --omit=dev` | 0 | 0 | 0 | 0 | 0 | 0 |

No se reportaron paquetes afectados, avisos/advisory IDs, rangos vulnerables ni versiones corregidas disponibles. Por lo tanto, no hay advisories que clasificar como directos o transitivos, ni como dependencias de producción o desarrollo. `--omit=dev` también reportó cero para las dependencias de producción.

Ambos proyectos mantienen `package-lock.json` con formato lockfile v3. Las dependencias directas declaradas son Express y `pg` en backend; React, React DOM, Redux Toolkit y React Redux en frontend. El resto de los paquetes declarados son de desarrollo y las dependencias transitivas están registradas en sus lockfiles. Los manifiestos y lockfiles no se modificaron.

Impacto observado: ninguno según el resultado de npm audit en esta fecha. Esto no sustituye la revisión de configuración, código, licencias, comportamiento de dependencias ni futuras actualizaciones del registro.

## Auditoría de secretos

### Alcance

Se inspeccionaron los archivos versionados y disponibles en el árbol, incluidos archivos pendientes si los hubiera; documentación y evidencias; fuentes; migraciones; seeds; ejemplos; configuración y reglas de ignore. El historial cubrió 27 commits accesibles desde 11 referencias locales: ramas locales y remotas presentes durante la ejecución. No se usó `git log -p` ni se imprimieron líneas coincidentes.

Se excluyeron expresamente del escaneo de contenido los archivos locales de entorno y rutas habituales de claves privadas/credenciales. No se leyeron `.env` locales ni otros archivos privados. `git check-ignore -v` confirmó:

| Ruta | Regla efectiva |
|---|---|
| `api/.env` | `.gitignore:9` — `.env` |
| `api/.env.test` | `.gitignore:10` — `.env.*` |

No aparecen archivos `.env`, `.env.test` ni extensiones comunes de claves privadas en el índice Git. El archivo versionado `api/.env.example` contiene configuración de ejemplo, no una contraseña real.

### Resultados

No se detectaron patrones de credenciales reales, tokens de proveedores, JWT, claves privadas ni URLs de conexión con usuario y contraseña. El escáner basado en patrones no demuestra ausencia absoluta de secretos.

Hubo tres coincidencias actuales de asignación sensible, todas clasificadas como falsos positivos:

| Ubicación | Categoría | Clasificación |
|---|---|---|
| `api/src/config/baseDatos.ts:11` | Campo de contraseña de conexión | Reenvía la propiedad `dbPassword` de la configuración validada; no contiene un valor literal. |
| `api/tests/entorno.test.ts:91` | Contraseña de fixture | Valor sintético local a una prueba que verifica que los errores no filtren secretos; no es una credencial de servicio. |
| `api/tests/integracion/poolIntegracion.ts:10` | Campo de contraseña de conexión | Reenvía la propiedad de configuración recibida; no contiene un valor literal. |

Los mismos patrones benignos aparecieron en 37 registros de coincidencia histórica, distribuidos en 16 commits. Hashes abreviados de esos commits: `4c19ded7670e`, `32db286f33a7`, `cec8a1fec945`, `9d5a28562698`, `50ab4645448a`, `68c0d3205ae5`, `dae8b2952a87`, `1c9af1ecb349`, `65dff85ea8e1`, `034952164e4a`, `e7e2224e3d89`, `06a8fd2c484b`, `a0ece4374798`, `c0a6f3d90700`, `51697487067b` y `59e9c89f747f`. La inspección de contexto confirmó referencias de configuración y datos de prueba, no secretos filtrados.

El seed contiene correos del dominio reservado `.test` y un marcador deliberadamente no autenticable, documentado como dato ficticio. Se clasifican como datos de prueba, no credenciales. No se encontró un `.env` versionado accidentalmente.

### Limitaciones del escaneo

El escaneo usa patrones y no un motor de detección de entropía completo; puede omitir formatos desconocidos, secretos cifrados u ofuscados, contenido binario, archivos excluidos o referencias no disponibles localmente. Las referencias Git remotas no descargadas no forman parte del historial accesible. La comprobación de `.gitignore` confirma la protección de las dos rutas solicitadas, no la de todos los archivos posibles de credenciales. No se detectó una credencial real que requiera rotación.

## Inventario de endpoints

La implementación contiene tres endpoints funcionales. Las demás rutas responden `404` JSON.

| Método y ruta | Controlador / middleware | Identidad y roles | Validación | Datos y consultas | Riesgos y pruebas |
|---|---|---|---|---|---|
| `GET /api/health` | Handler inline en `api/src/app.ts:26-28`; sin middleware de identidad | Público | Ninguna | Devuelve únicamente `{ status: "ok" }`; no consulta PostgreSQL. | Revelación mínima de disponibilidad, esperada para health check. Cubierto en `api/tests/app.test.ts` y `api/tests/pedidos.http.test.ts`. |
| `GET /api/productos` | `crearControladorProductos`; sin middleware de autenticación. Ruta en `api/src/rutas/productos.rutas.ts:8`. | Público por diseño; `cooperativaId` identifica el catálogo solicitado, no autentica al usuario. El servicio verifica que la cuenta tenga rol `cooperativa`. | Solo `cooperativaId` y `pagina`; enteros positivos en rango `INTEGER`, parámetros desconocidos/repetidos/anidados rechazados. El límite es 20 productos. | Responde ID, nombre, precio y stock de productos activos. Ejecuta `SELECT EXISTS` por ID/rol y luego `SELECT` parametrizado por cooperativa, con orden, `LIMIT` y `OFFSET`. | Catálogo público no es una falla de acceso. Riesgo potencial de consumo repetido/de paginación profunda; detalle SEC02. Pruebas HTTP, servicio, repositorio e integración histórica en `api/tests/productos.test.ts` y `api/tests/integracion/productos.integration.ts`. |
| `POST /api/pedidos` | Controlador `crearControladorPedidos`; middleware en este orden: resolver identidad, validar identidad, autorizar comprador, validar Content-Type, parser JSON, validar body y manejador de errores. Declaración en `api/src/rutas/pedidos.rutas.ts:18-31`. | Requiere identidad confiable; solo rol `comprador`. El servidor actual inyecta un resolvedor que devuelve ausencia de identidad, por lo que responde `401` antes de procesar el body. No acepta identidad de cabeceras, query ni body. | Body estricto, único campo `productos`, entre 1 y 100 elementos, IDs/cantidades enteros positivos en rango PostgreSQL, propiedades desconocidas y duplicados rechazados; body JSON limitado a 32 KiB. | Confirma carrito y devuelve pedidos agrupados por cooperativa. Dentro de transacción comprueba comprador y rol, bloquea productos y cooperativas, toma precios desde PostgreSQL, valida stock, inserta pedidos/líneas y descuenta stock. Consultas parametrizadas. | La autenticación real está pendiente; la ruta falla cerrado en la configuración efectiva. No existen GET/PATCH de pedidos. Pruebas HTTP en `api/tests/pedidos.http.test.ts`; servicio/repositorio en sus suites; 22 pruebas de integración constan en la evidencia histórica M4.8. |

`GET /api/productos` es deliberadamente público y devuelve solo el DTO documentado; no expone hash de contraseña, descripción ni datos de pedidos. El endpoint de salud no comprueba PostgreSQL. No hay endpoints implementados para login, administración de productos, listar/consultar pedidos o cambiar estados.

## Revisión OWASP Top 10:2025

| Categoría | Evaluación en el alcance actual |
|---|---|
| **A01 — Pérdida de control de acceso** | No se confirma acceso horizontal/vertical indebido. `GET /api/productos` es público por decisión funcional. En pedidos, la identidad procede de un resolvedor inyectado; rol y rango se validan y PostgreSQL vuelve a comprobar al comprador y las cooperativas. El servidor actual no autentica y rechaza el POST. No hay rutas de lectura/modificación de pedidos que permitan evaluar autorización por propietario; esas funcionalidades no están implementadas. |
| **A02 — Configuración de seguridad incorrecta** | `X-Powered-By` deshabilitado, parser JSON limitado a 32 KiB, errores genéricos y timeout de conexión al pool de 5 s. No se encontró limitación de frecuencia ni middleware de cabeceras de seguridad; TLS, proxy, límites de consultas, cabeceras de despliegue y protección perimetral no pueden verificarse porque no hay configuración de despliegue en el alcance. Riesgo de endurecimiento, no explotación demostrada; ver SEC02. |
| **A03 — Fallas en la cadena de suministro de software** | Cuatro auditorías npm reportaron cero advisories. Lockfiles v3 presentes. No se observó proceso CI/CD de auditoría automatizada en el alcance; es una mejora de mantenimiento, no una vulnerabilidad de dependencia actual. |
| **A04 — Fallas criptográficas** | No se implementa login, emisión/verificación de tokens ni manejo real de contraseñas. El schema reserva `contrasena_hash`; el seed usa un marcador ficticio no autenticable. No se puede afirmar uso correcto de criptografía futura ni hay una falla criptográfica explotable en endpoints actuales. |
| **A05 — Inyección** | Las consultas PostgreSQL usan parámetros; la construcción SQL es estática. Los IDs y la paginación se validan antes de consultar. React representa `producto.nombre` como texto y no se encontró `dangerouslySetInnerHTML` ni uso de `innerHTML`. No se confirma SQLi ni XSS almacenado/reflejado. |
| **A06 — Diseño inseguro** | La confirmación agrupa carritos multicooperativa con transacción y precios/stock autoritativos de PostgreSQL. La idempotencia persistente está pospuesta; podría duplicar pedidos ante reintentos una vez que exista una identidad habilitada, pero hoy el servidor rechaza la operación. Se trata como limitación de diseño pendiente, no vulnerabilidad actual. |
| **A07 — Fallas de autenticación** | Autenticación real pendiente. La configuración actual falla cerrado con `401`; suplantación por cabeceras arbitrarias no habilita pedidos. Los éxitos HTTP de pruebas usan identidad inyectada y no acreditan un proveedor de identidad desplegado. Ver SEC01. |
| **A08 — Fallas en la integridad de software o datos** | Lockfiles versionados; SQL de migraciones y seed revisado; restricciones relacionales, validaciones de rol y transacciones reducen inconsistencias. No existe CI/CD implementado y no se evaluó un proceso de publicación o firma de artefactos. No se confirma manipulación de software/datos. |
| **A09 — Fallas en registro, alerta y monitoreo de seguridad** | Hay mensajes operativos genéricos de arranque/cierre y errores; no se observó un registro estructurado de eventos de seguridad ni alertas. Las respuestas HTTP no filtran detalles. Es una mejora de detección/operación, no una vía directa de acceso; ver SEC03. |
| **A10 — Manejo inadecuado de condiciones excepcionales** | `BEGIN` fallido descarta el cliente; errores dentro de transacción intentan `ROLLBACK`; resultado incierto/no confirmado de `COMMIT` fuerza destrucción del cliente; `release` ocurre en `finally`. Errores SQL/desconocidos se normalizan a HTTP 500 sin detalles. Hay pruebas unitarias de flujo transaccional y evidencia histórica de 32 integraciones PostgreSQL. No se accedió a DB ni se reejecutaron pruebas en esta auditoría; la pérdida real de comunicación durante `COMMIT` sigue sin demostración. |

## Hallazgos

No se confirma una vulnerabilidad explotable en el código revisado. Los siguientes registros son limitaciones o riesgos potenciales y no deben interpretarse como defectos confirmados.

### SEC01 — Autenticación real de pedidos pendiente

- **Archivo y líneas:** `api/src/server.ts:13,50`; `api/src/middleware/pedidos.middleware.ts:93-151`; ruta y orden de middleware en `api/src/rutas/pedidos.rutas.ts:18-31`.
- **OWASP:** A01 y A07. **CWE:** no asignado; no se confirma vulnerabilidad.
- **Severidad:** Informativa como limitación funcional; no severidad de vulnerabilidad.
- **Evidencia:** el servidor inyecta un resolvedor que siempre devuelve identidad ausente. El middleware devuelve `401` si falta o no es válida; rol distinto de comprador recibe `403`. Las pruebas de `api/tests/pedidos.http.test.ts:110-183` cubren el fallo cerrado y cabeceras de suplantación.
- **Condiciones necesarias:** no hay condición de explotación en la configuración actual. El riesgo de acceso aparecería únicamente si en el futuro se reemplaza el resolvedor por una fuente que acepte identidad controlada por el cliente o se omiten las comprobaciones.
- **Impacto:** compradores reales no pueden confirmar pedidos desde el servidor actual. No hay impacto de lectura/modificación no autorizada demostrado.
- **Protecciones existentes:** identidad no derivada de body/query/cabeceras, validación de ID/rol, autorización comprador, comprobación de rol persistido y respuesta genérica.
- **Clasificación:** limitación conocida, no vulnerabilidad confirmada.
- **Corrección propuesta:** antes de habilitar pedidos, integrar una fuente de identidad autenticada y confiable, vincular el ID/rol a esa identidad y conservar la autorización del servidor. No aceptar IDs proporcionados por el cliente.
- **Prueba de regresión propuesta:** conservar el caso de cabeceras arbitrarias que debe continuar en `401`; añadir casos con principal autenticado comprador (permitido) y cooperativa (403), asegurando que cambiar IDs del body/query no cambie el propietario.
- **Confianza:** alta respecto del comportamiento de la configuración inspeccionada.

### SEC02 — Falta de limitación de frecuencia en el catálogo público

- **Archivo y líneas:** `api/src/app.ts:22-30`; validación de paginación en `api/src/controladores/productos.controlador.ts:4-44`; consultas en `api/src/repositorios/productos.repositorio.ts:13-35`.
- **OWASP:** A02. **CWE:** no asignado; la ausencia de rate limiting por sí sola no demuestra CWE-770 ni explotación.
- **Severidad:** Baja, riesgo potencial condicionado.
- **Evidencia:** el catálogo es público y la aplicación no instala middleware de limitación de frecuencia. Cada solicitud válida hace comprobación de cooperativa y listado; la página puede llegar al entero máximo y produce un `OFFSET` profundo. El resultado sí queda limitado a 20 filas.
- **Condiciones necesarias:** despliegue accesible desde una red no confiable, volumen suficiente de solicitudes concurrentes y un catálogo lo bastante grande para que los offsets profundos consuman recursos. No se midió carga ni existe evidencia de abuso.
- **Impacto potencial:** presión sobre conexiones/CPU/IO de PostgreSQL y degradación de disponibilidad. No se observó agotamiento ni se accedió a servicios externos.
- **Protecciones existentes:** query estrictamente validada, rango entero acotado, columnas explícitas, filtro por cooperativa/activo, índice de catálogo y máximo de 20 filas. `connectionTimeoutMillis=5000` limita espera de conexión, no duración total de cada consulta.
- **Clasificación:** riesgo potencial y mejora de seguridad; no vulnerabilidad confirmada ni candidata seleccionada.
- **Corrección propuesta:** definir límites de solicitudes en gateway/servidor y una política de paginación profunda (límite operativo o cursor) según el despliegue y volumen reales; valorar timeout de consultas separado del de conexión.
- **Prueba de regresión propuesta:** prueba del limitador que compruebe `429` al superar el umbral y que no invoque el repositorio; prueba de paginación que verifique el límite/cursor decidido. No crear esas pruebas en esta etapa.
- **Confianza:** media; la ausencia de limitador es visible, pero el impacto depende de despliegue y escala no observados.

### SEC03 — Falta de eventos de seguridad estructurados y alertas

- **Archivo y líneas:** `api/src/middleware/pedidos.middleware.ts:111-120`; manejo operacional en `api/src/server.ts:57-83`.
- **OWASP:** A09. **CWE:** no asignado; brecha de monitoreo, no vulnerabilidad de ejecución.
- **Severidad:** Informativa.
- **Evidencia:** un error del resolvedor de identidad se transforma en identidad ausente y respuesta `401` sin registrar un evento de seguridad; no se observó logger de auditoría ni configuración de alertas en el alcance.
- **Condiciones necesarias:** actividad maliciosa o fallos de identidad repetidos que deban investigarse operacionalmente.
- **Impacto potencial:** menor capacidad para detectar y correlacionar abuso o investigar incidentes; no habilita acceso por sí mismo.
- **Protecciones existentes:** fallo cerrado y respuestas sin detalles internos; los logs operativos del servidor evitan exponer errores de configuración.
- **Clasificación:** mejora de monitoreo, no vulnerabilidad confirmada.
- **Corrección propuesta:** definir eventos estructurados y alertas para fallos de autenticación/autorización y errores críticos, sin registrar tokens, contraseñas, body ni datos personales innecesarios.
- **Prueba de regresión propuesta:** verificar que un fallo de identidad emite un evento con categoría/resultado y que la salida no contiene secretos ni identificadores sensibles no requeridos.
- **Confianza:** media-alta para el código revisado; el logging externo del entorno de despliegue no se inspeccionó.

## Vulnerabilidades candidatas a corrección

**No se selecciona una vulnerabilidad real para corregir en esta etapa.** No se encontró un comportamiento explotable cuya existencia pueda demostrarse mediante una prueba que falle con el código actual. SEC02 necesita evidencia de despliegue/carga y SEC01 está bloqueado deliberadamente; convertir cualquiera en una vulnerabilidad confirmada sería especulativo. Por tanto, no se propone una prueba de regresión que afirme fallar actualmente.

## Falsos positivos descartados

- Los tres patrones actuales listados en “Auditoría de secretos” son referencias de configuración o un fixture sintético de prueba; no son credenciales reales.
- Los correos `example.test` y el marcador del seed son datos ficticios reservados/documentados, no credenciales autenticables.
- `GET /api/productos` sin autenticación no es un fallo de A01: el contrato define el catálogo como público.
- Las identidades válidas inyectadas por pruebas HTTP no representan autenticación activa en producción; el resolvedor actual del servidor devuelve ausencia de identidad.
- La ausencia de endpoints de login, gestión de productos, consultas de pedidos y cambio de estado es funcionalidad pendiente, no una ruta explotable.

## Limitaciones

- Auditoría de secretos por patrones; no demuestra ausencia absoluta y no inspeccionó archivos privados locales.
- Historial limitado a referencias locales accesibles al momento de la ejecución; no se modificó ni descargó historial.
- `npm audit` refleja el estado de los lockfiles y advisories del registro el 2026-12-09; no predice avisos futuros ni sustituye análisis de código/dependencias.
- Sin entorno de despliegue, proxy, TLS, firewall, configuración de PostgreSQL productivo, telemetría ni volúmenes de producción, no se pueden verificar esas defensas.
- No se hicieron pruebas de carga, fuzzing, pruebas de penetración, llamadas de ataque a servicios externos ni consultas a bases de datos.
- La integración PostgreSQL y las líneas base citadas son evidencia previa documentada; no se reejecutaron durante esta auditoría.
- No se evaluaron login, sesiones/tokens, roles cooperativa para ABM, consultas de pedidos por propietario ni transición de estados porque no están implementados.

## Plan de corrección y seguimiento

1. No aplicar cambios de código a partir de este informe sin revisión y aprobación del desarrollador.
2. Antes de habilitar pedidos en un despliegue, integrar autenticación real confiable y conservar pruebas de suplantación, rol y propiedad.
3. Definir seguridad perimetral para el despliegue real: TLS, cabeceras, límites de frecuencia, timeouts de consultas y política de paginación profunda.
4. Diseñar registro/alertas de seguridad con minimización de datos y redacción de secretos.
5. Resolver idempotencia de confirmación y sus pruebas antes de habilitar reintentos de pedidos autenticados.
6. Incorporar `npm audit` a CI cuando se implemente el pipeline, sin reemplazar la revisión periódica de lockfiles.

Este informe es exclusivamente diagnóstico. No declara hallazgos corregidos.

## Seguimiento P031 — SEC03

Este seguimiento complementa el diagnóstico histórico de P028 sin modificarlo. La categoría asociada es **OWASP A09:2025 — Fallas en el registro y monitoreo de seguridad**. La deficiencia concreta corregida fue la falta de emisión de eventos de rechazo en los middleware de identidad y autorización de pedidos (`validarIdentidadAutenticada` y `autorizarComprador`). No se afirma que se haya corregido toda la categoría OWASP A09.

### Resultados RED/GREEN

- **RED de P029:** tres pruebas fallaron por ausencia de eventos y una aprobó; código de salida 1. La [evidencia RED original](evidencias/m4/seguridad-red.txt) se conserva intacta.
- **GREEN de P030:** las cuatro pruebas de seguridad aprobaron; también aprobaron 142 pruebas ordinarias en nueve archivos. TypeScript y compilación fueron correctos. Cobertura: statements 82.21%, branches 87.13%, functions 78.57% y lines 82.97%. La [evidencia GREEN original](evidencias/m4/seguridad-green.txt) se conserva intacta.
- `api/tests/pedidos.seguridad.test.ts` mantiene el SHA256 esperado `450B449670FB555057A393A4068009BEAF6E73D4B54D759E37AF22DFC145F883`.

La revisión del diff local confirmó que los cambios de producción corresponden exclusivamente a SEC03: emisión de eventos para los rechazos 401 y 403 en el middleware de pedidos. Los controles, el orden y las respuestas de autenticación y autorización no cambiaron; no hubo modificaciones del control de acceso.

### Protección de datos y limitaciones

Los eventos usan valores canónicos definidos por el servidor: tipo de rechazo, método, ruta, estado y fecha. No incorporan credenciales, cookies, cabeceras, identidad, body, query, mensajes internos de excepciones ni contenido arbitrario del cliente. El caso SEG03 comprueba que marcadores sintéticos enviados en autorización, cookie y body no aparezcan en el registro.

La emisión mediante `console.warn` no implica almacenamiento persistente, monitoreo centralizado ni alertas automáticas. La corrección cubre únicamente los rechazos de identidad y autorización de `POST /api/pedidos`; la autenticación real sigue pendiente y la ruta mantiene el comportamiento fail-closed. La telemetría del despliegue no fue evaluada.

Como comprobación adicional queda pendiente una prueba específica para el comportamiento cuando `console.warn` lanza una excepción síncrona. La verificación final posterior de PostgreSQL y frontend está registrada en [verificacion-final.txt](evidencias/m4/verificacion-final.txt); sus resultados se resumen en [Bitácora M4](bitacora-m4.md). Esta actualización no altera el diagnóstico histórico de P028 ni sus conclusiones sobre el alcance de la auditoría.
