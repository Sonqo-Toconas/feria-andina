# Corrección RED/GREEN de seguridad M4 — SEC03

- Fecha: 2026-12-09.
- Rama verificada: `m4/calidad`.
- Categoría: OWASP A09:2025 — Fallas en el registro y monitoreo de seguridad.
- Severidad propuesta: baja.
- Estado: evidencia RED de P029 preservada; corrección GREEN de P030 implementada y verificada.

## Hallazgo

La revisión complementaria de SEC03 confirmó que `validarIdentidadAutenticada` y `autorizarComprador`, en `api/src/middleware/pedidos.middleware.ts`, responden respectivamente HTTP 401 y 403 sin emitir un evento de seguridad. La inspección de la ruta y de `app.ts` no encontró otro mecanismo de registro para esos rechazos. La configuración actual del servidor no habilita autenticación real y falla cerrado ante solicitudes sin identidad.

El hallazgo es registro insuficiente de eventos de seguridad. No se afirma un bypass de autenticación, acceso no autorizado ni exposición de datos. El impacto observado es una menor capacidad para detectar y analizar intentos de acceso rechazados; la prioridad es baja y el riesgo depende también de la telemetría externa, que no se inspeccionó.

Referencia: [OWASP Top 10:2025 — A09 en español](https://top10.owasp.org/2025/es/A09_2025-Security_Logging_and_Alerting_Failures/).

## Contrato propuesto

Cada rechazo debe llamar `console.warn` una sola vez, con un único argumento JSON serializado. Método y ruta son valores canónicos definidos por el servidor, no derivados de cadenas arbitrarias del cliente.

| Rechazo | `evento` | `metodo` | `ruta` | `estado` |
|---|---|---|---|---:|
| Identidad ausente o inválida | `ACCESO_NO_AUTENTICADO` | `POST` | `/api/pedidos` | 401 |
| Rol no autorizado | `ACCESO_NO_AUTORIZADO` | `POST` | `/api/pedidos` | 403 |

Ambos eventos incluyen `fecha` como timestamp ISO válido. No deben registrar contraseñas, tokens, cookies, cabeceras de autenticación, body, query string, mensajes internos de excepciones ni datos personales innecesarios. No se requieren dependencias adicionales.

## Pruebas creadas

`api/tests/pedidos.seguridad.test.ts` usa Vitest, Supertest, `crearApp`, un repositorio de productos simulado y un servicio de pedidos simulado. Intercepta `console.warn` y restaura los mocks después de cada prueba.

- **SEG01:** falta identidad; verifica 401, contrato de error, que el servicio no se invoque y exige exactamente un evento 401 con esquema y fecha válidos.
- **SEG02:** rol cooperativa; verifica 403, contrato de error, que el servicio no se invoque y exige exactamente un evento 403 con esquema y fecha válidos.
- **SEG03:** usa marcadores sintéticos en autorización, cookie y body; conserva el rechazo 401, exige el evento y comprueba que los marcadores no aparezcan en los argumentos registrados.
- **SEG04:** identidad compradora; verifica respuesta 201 conforme al DTO, invocación del servicio y ausencia de eventos de rechazo.

## Evidencia de ejecución

Antes de editar, Git indicó rama `m4/calidad` y árbol limpio. SHA256 previo de `api/src/middleware/pedidos.middleware.ts`:

`449ea560bfe6d20f9269d7e4a1bbb28aed9b30f4412b8e08f70b5657de89c07c`

Línea base ejecutada desde `api/`:

| Comando | Resultado |
|---|---|
| `npm.cmd run typecheck` | Aprobado. |
| `npm.cmd test` | Aprobado: 8 archivos y 138 pruebas. |

Prueba RED ejecutada desde `api/`:

| Comando | Resultado |
|---|---|
| `npm.cmd run typecheck` | Aprobado; no hubo errores de tipado. |
| `npm.cmd test -- --run tests/pedidos.seguridad.test.ts` | 4 pruebas: SEG01, SEG02 y SEG03 fallaron; SEG04 aprobó. El comando terminó con código 1 por las tres fallas esperadas. |

Las tres fallas informaron que `console.warn` recibió cero llamadas. Las comprobaciones de rechazo y preparación HTTP llegaron a sus aserciones; no se observaron fallas de configuración, tipado ni DTO. SEG04 confirmó el flujo autorizado esperado.

## Alcance histórico de P029

La evidencia anterior de esta sección registra el estado RED al cierre de P029: la implementación todavía estaba pendiente y SEG01–SEG03 fallaban porque `console.warn` no recibía llamadas. Esa evidencia se conserva como comparación y no se modifica la prueba ni el archivo original `docs/evidencias/m4/seguridad-red.txt`.

## Implementación GREEN de P030

En `api/src/middleware/pedidos.middleware.ts` se añadió un registrador interno tipado con dos variantes cerradas: `ACCESO_NO_AUTENTICADO`/401 y `ACCESO_NO_AUTORIZADO`/403. El método `POST` y la ruta `/api/pedidos` son constantes del servidor; la fecha se genera con `new Date().toISOString()`. Cada rechazo emite una sola llamada a `console.warn` con un único argumento JSON serializado.

El helper recibe únicamente el discriminante del evento y el estado tipados. No recibe ni inspecciona `Request`, `Response`, identidad, body, headers, query ni errores. Las invocaciones están exclusivamente en las ramas de rechazo de `validarIdentidadAutenticada` y `autorizarComprador`; no se añadieron registros al resolvedor de identidad ni al manejador general de errores. Las comprobaciones de autorización, las respuestas HTTP y el orden previo al parser y al servicio permanecen intactos.

Referencias de líneas modificadas en el middleware: constantes canónicas (16), tipo del evento (20), helper (99), llamada del rechazo 401 (151) y llamada del rechazo 403 (172). También se actualiza este documento.

Si `console.warn` o la serialización producen una excepción síncrona, el helper la captura y no la propaga; el middleware continúa con el rechazo HTTP original. No se reintenta la emisión ni se cambia el estado de autorización.

### Justificación de seguridad

El registro aporta visibilidad mínima sobre rechazos de acceso, con valores de ruta y método fijados por el servidor y sin incorporar datos proporcionados por el cliente. Esto limita la exposición accidental de credenciales, cookies, contenido de solicitudes, datos personales y detalles internos. El comportamiento fail-closed y los contratos 401/403 se mantienen; no se habilita autenticación ni se modifica el resolvedor de identidad.

### Resultados GREEN

Ejecuciones realizadas desde `api/`:

| Comando | Resultado observado |
|---|---|
| `npm.cmd run typecheck` | Aprobado; sin errores de TypeScript. |
| `npm.cmd run build` | Aprobado; compilación correcta. |
| `npm.cmd test -- --run tests/pedidos.seguridad.test.ts` | 1 archivo y 4 pruebas aprobadas (SEG01–SEG04). |
| `npm.cmd test` | 9 archivos y 142 pruebas aprobadas. |
| `npm.cmd run test:coverage` | 9 archivos y 142 pruebas aprobadas; cobertura total indicada abajo. |

Cobertura posterior de V8 para la suite ordinaria: statements 82.21% (356/433), branches 87.13% (210/241), functions 78.57% (66/84) y lines 82.97% (351/423). Para `pedidos.middleware.ts`: statements 95.83%, branches 96%, functions 92.3% y lines 95.83%.

### Comparación RED/GREEN y hashes

En RED, SEG01, SEG02 y SEG03 fallaron porque `console.warn` recibió cero llamadas; SEG04 aprobó. En GREEN, las cuatro pruebas aprobaron. Se conservaron los rechazos HTTP, el contrato de error, la no invocación del servicio en solicitudes rechazadas y la ausencia de eventos en la solicitud autorizada de SEG04.

SHA256 de `api/tests/pedidos.seguridad.test.ts` antes y después de P030:

- Antes: `450b449670fb555057a393a4068009beaf6e73d4b54d759e37af22dfc145f883`.
- Después: `450b449670fb555057a393a4068009beaf6e73d4b54d759e37af22dfc145f883`.
- Comparación: coinciden; la prueba RED no fue modificada.

El middleware conservaba antes de RED el hash esperado `449ea560bfe6d20f9269d7e4a1bbb28aed9b30f4412b8e08f70b5657de89c07c`. Después de la corrección GREEN, su hash es `17d5efa1cdb44ba59f743f1664f574b7ed8f683e67a6cbc67f6e9f5477522700`.

### Limitaciones

`console.warn` proporciona emisión de eventos estructurados, pero no garantiza almacenamiento persistente, monitoreo centralizado ni alertas automáticas. La configuración actual del servidor continúa sin autenticación real y falla cerrado. Esta corrección aborda únicamente el registro de los dos rechazos de acceso a `POST /api/pedidos`; no corrige completamente toda la categoría OWASP A09 ni evalúa la telemetría del entorno de despliegue.

No se ejecutaron pruebas PostgreSQL, no se accedió a credenciales, no se instalaron dependencias y no se modificaron pruebas, frontend, migraciones, seeds ni evidencias originales.

## Cierre documental P031

Commit de la corrección GREEN, verificado mediante Git: `5897847abc20c5b7cff238edf0c7b8f929d95ec2` (`fix: log order access denials securely with regression tests`).

Se revisaron las evidencias originales, conservadas sin modificaciones:

- [Evidencia RED de P029](evidencias/m4/seguridad-red.txt). SHA256 verificado: `7ed2a54cbca9dba9adfd2f39d64ebf21cd7566b0c30961adfd4b117c40158f93`. Registra tres pruebas fallidas por ausencia de eventos, una aprobada y código de salida 1.
- [Evidencia GREEN de P030](evidencias/m4/seguridad-green.txt). SHA256 verificado: `2a24bb5f2d5dcda411fc6904cf77cf060257424c911f1715db24ec85f0968c7b`. Registra las cuatro pruebas de seguridad aprobadas, 142 pruebas ordinarias aprobadas en nueve archivos, typecheck y compilación correctos, y la cobertura indicada arriba.
- [Verificación final M4](evidencias/m4/verificacion-final.txt). Registra 142 pruebas ordinarias, 32 de integración PostgreSQL, 100 de frontend, typecheck, compilaciones y códigos de salida 0.

La prueba `api/tests/pedidos.seguridad.test.ts` conserva el SHA256 esperado: `450B449670FB555057A393A4068009BEAF6E73D4B54D759E37AF22DFC145F883`.

La revisión del registro confirma que solo se serializan el tipo de evento, el método y la ruta canónicos, el estado HTTP y la fecha. No se incorporan credenciales, cookies, cabeceras, identidad, contenido del body o query, errores internos ni contenido arbitrario del cliente. Los controles de autenticación y autorización no fueron alterados.

Queda pendiente una prueba específica que verifique el rechazo HTTP original cuando `console.warn` lanza una excepción síncrona. Esta comprobación no cambia los resultados GREEN ya registrados.