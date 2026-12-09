# Bitácora M4 · Calidad antes del deploy

- Proyecto: Feria Andina.
- Curso: AI Developer Accelerator & Professional Skills.
- Rama: `m4/calidad`.
- Fecha de verificación final: 9 de diciembre de 2026.

## Tests

### Regla elegida

Se priorizó verificar que la confirmación de un carrito sea atómica y respete disponibilidad, stock, propiedad y cantidades: ningún rechazo debe dejar pedidos, detalles ni descuentos parciales. Se preservaron los precios autoritativos de PostgreSQL, la agrupación de un pedido por cooperativa y la identidad confiable del comprador. La regla se contrastó tanto con dobles unitarios como con PostgreSQL real.

### Casos borde de la IA validados y descartados

La propuesta original de casos CB01–CB19 se atribuye a Copilot en la documentación. El desarrollador revisó y confirmó las decisiones; CB20–CB22 se añadieron en esa revisión y no se atribuyen a la propuesta original. Se aceptaron los límites de stock cero, exacto y excedido, carrito multicooperativa atómico, producto ausente o inactivo, precio cero, duplicados, límites de cantidad y concurrencia. CB08 se mantuvo como defensa anómala comprobada con dobles, no como carrera ordinaria; CB13 conserva cobertura unitaria sin integración dedicada. CB19 se pospuso porque perder la respuesta de `COMMIT` deja incierto el resultado durable y no corresponde afirmar rollback.

El detalle de cada decisión y su estado de verificación está en [casos-borde-m4.md](casos-borde-m4.md); la propuesta original se conserva en [casos-borde-stock.txt](evidencias/m4/casos-borde-stock.txt).

La revisión no registra casos descartados por completo: CB08 y CB17 se ajustaron respecto de su formulación inicial, y CB19 se pospuso. No se presenta la posposición como rechazo ni como prueba ejecutada.

### Pruebas unitarias

Se añadieron y reforzaron casos de servicio para stock cero/exacto/excedido, insuficiencia en una o varias cooperativas, producto inexistente en una respuesta parcial, producto inactivo, precio cero, producto duplicado, consumo parcial y cantidades negativas o decimales. Se mantuvieron las pruebas de validación, aritmética exacta, repositorio, transacciones y errores. Los dobles comprueban llamadas y secuencias; no demuestran persistencia ni rollback real.

### Pruebas HTTP e integración PostgreSQL

Las pruebas HTTP verifican contrato, orden de middleware, códigos de error, body inválido o excesivo y rechazo de identidades no confiables. La integración usa repositorios reales y PostgreSQL real. I01–I16 cubren persistencia, importes, stock, rollback, roles y concurrencia; seis pruebas adicionales ejercitan restricciones del esquema. La ejecución final aprobó 22 pruebas de pedidos y 10 de catálogo. Los procedimientos y límites están en [integracion-pedidos.md](integracion-pedidos.md) y [implementacion-pedidos.md](implementacion-pedidos.md).

### Cobertura

La medición final de backend, sobre la suite ordinaria, fue: statements 82,21%, branches 87,13%, functions 78,57% y lines 82,97%. La cobertura vuelve a ejecutar las 142 pruebas ordinarias; no se suma de nuevo al total de pruebas independientes. La medición inicial de M4 y sus hallazgos históricos se conservan en [cobertura-m4.md](cobertura-m4.md).

Evidencias: [verificación final](evidencias/m4/verificacion-final.txt), [integración PostgreSQL](evidencias/m4/resultado-integracion.txt), [cobertura inicial](evidencias/m4/cobertura-inicial.json), [casos de stock](evidencias/m4/casos-borde-stock.txt).

## Refactors

CS01 elimina un `catch` que solo relanzaba el error; CS02 elimina `pedidoId` de una estructura donde no se consumía. Se mantuvieron el orden de validación, la transacción, las escrituras y el contrato observable.

| Smell | Archivo | Commit |
|---|---|---|
| CS01 — `catch` redundante | `api/src/servicios/pedidos.servicio.ts` | `cec8a1fec945c35a4b0e071d5ef5c77fa21ab2e0` |
| CS02 — dato `pedidoId` sin consumidor | `api/src/servicios/pedidos.servicio.ts` | `32db286f33a7ebdcd748fa3118996b4285e80059` |
| CS03 — concentración de fases en `confirmarCarrito` | `api/src/servicios/pedidos.servicio.ts` | Pospuesto; sin commit |

CS03 se pospuso porque extraer fases puede alterar u ocultar el orden que protege identidad, bloqueos, validación previa a escrituras y manejo transaccional. Antes y después de CS01/CS02 se mantuvieron aprobados typecheck, las 31 pruebas enfocadas del servicio y las 138 pruebas ordinarias de esa etapa; tras CS02 también se aprobó build y cobertura. La verificación consolidada posterior aprobó 22 pruebas de pedidos y 10 de catálogo en PostgreSQL. No se modificaron pruebas para acomodar los refactors. La comparación histórica de coberturas se distingue de la medición final en [refactorizaciones-m4.md](refactorizaciones-m4.md).

## Code review

PR revisado: [Sonqo-Toconas/feria-andina#1](https://github.com/Sonqo-Toconas/feria-andina/pull/1). Los veredictos y motivos son los confirmados por el desarrollador.

| Comentario de la IA | Veredicto | Motivo |
|---|---|---|
| CR01 — La FK de productos no garantiza que el propietario tenga rol cooperativa. | Correcto | La relación confirma que el usuario existe, pero no su rol. Es una brecha de integridad; no se presenta como vulnerabilidad explotable por el endpoint público actual y se pospone hasta abordar escrituras de productos. |
| CR02 — La bitácora de M3 enumera seis commits, aunque el PR contiene siete. | Discutible | El séptimo commit agrega la documentación final y su hash no podía constar antes de crearlo; es una discrepancia documental, no funcional. |
| CR03 — La última página con veinte productos puede habilitar una página vacía adicional. | Correcto | Es una oportunidad de mejorar la navegación compatible con el contrato actual; se pospone. |

El desarrollador informa que revisó manualmente la aplicación local actual y no encontró problemas adicionales. Esta observación no equivale a ejecutar una versión histórica aislada del PR. La fuente de los comentarios es [code-review-pr1.txt](evidencias/m4/code-review-pr1.txt), y su análisis está en [code-review-m4.md](code-review-m4.md).

## Seguridad

Las cuatro ejecuciones de `npm audit` (backend y frontend, con y sin dependencias de desarrollo) finalizaron con código 0 y reportaron cero vulnerabilidades. En P028 se inspeccionaron 27 commits alcanzables desde 11 referencias locales: no se identificaron secretos reales. Se clasificaron tres coincidencias actuales benignas y 37 coincidencias históricas benignas distribuidas en 16 commits. `api/.env` y `api/.env.test` están excluidos de Git; los archivos locales no se leyeron.

Se corrigió el registro insuficiente de rechazos de acceso, asociado a OWASP A09:2025. La corrección emite eventos estructurados y mínimos para los rechazos 401 y 403 de `POST /api/pedidos`; no constituye un sistema completo de monitoreo, almacenamiento persistente ni alertas. La autenticación real sigue pendiente.

SEG01–SEG04 verifican rechazo por falta de identidad, rechazo por rol, ausencia de datos sensibles en el evento y flujo autorizado sin evento de rechazo. La evidencia RED conserva tres fallos esperados por ausencia de eventos y una prueba aprobada; GREEN registra cuatro pruebas aprobadas. El commit real de la corrección es `5897847abc20c5b7cff238edf0c7b8f929d95ec2` (`fix: log order access denials securely with regression tests`).

Evidencias: [auditoría de seguridad](evidencias/m4/auditoria-seguridad.txt), [RED](evidencias/m4/seguridad-red.txt), [GREEN](evidencias/m4/seguridad-green.txt), [verificación final](evidencias/m4/verificacion-final.txt). El informe detallado es [correccion-seguridad-m4.md](correccion-seguridad-m4.md).

## Resultados finales

Fecha de verificación: 9 de diciembre de 2026. La evidencia final registra:

- Backend ordinario: 142 pruebas aprobadas en 9 archivos.
- Integración de pedidos: 22 pruebas aprobadas.
- Integración del catálogo: 10 pruebas aprobadas.
- Integración PostgreSQL total: 32 pruebas aprobadas en 2 archivos.
- Frontend: 100 pruebas aprobadas en 8 archivos.
- Total: 274 pruebas independientes aprobadas (142 + 32 + 100).
- TypeScript de backend y frontend: aprobado.
- Compilación de backend y frontend: aprobada.
- Todos los comandos de verificación final terminaron con código 0.

Cobertura backend final de la suite ordinaria: statements 82,21%, branches 87,13%, functions 78,57% y lines 82,97%. La ejecución de cobertura repite la suite ordinaria y no se cuenta nuevamente en las 274 pruebas.

## Reflexión

Respuestas confirmadas expresamente por el desarrollador el 9 de diciembre de 2026.

1. ¿Qué caso borde sugerido por la IA resultó más inesperado o innecesario?

El caso que más me llamó la atención fue la pérdida de comunicación durante COMMIT. Inicialmente parecía un error que podía resolverse con un rollback, pero comprendí que el resultado de la transacción puede ser incierto. Decidí posponer esa comprobación para no afirmar un comportamiento que todavía no podía garantizar.

2. ¿Qué comentario del Code Review fue más difícil de evaluar?

El comentario más difícil de evaluar fue el relacionado con la cantidad de commits de la bitácora. Aunque la observación de la IA era técnicamente correcta, el último commit incorporaba la propia documentación y su hash no podía conocerse antes de crearlo. Por eso lo clasifiqué como discutible.

3. ¿Qué nueva regla incorporaría a AGENTS.md?

Toda corrección de seguridad debe estar respaldada por una prueba de regresión que falle antes del cambio y apruebe después, sin modificar sus aserciones para acomodarlas a la implementación. También deben conservarse las evidencias y documentarse las limitaciones de la solución.

La tercera respuesta es una propuesta de regla, no una autorización para modificar `AGENTS.md`.

## Limitaciones y pendientes

- Autenticación real pendiente; el endpoint de pedidos falla cerrado sin una identidad confiable.
- Interfaz de confirmación de pedidos pendiente.
- Gestión y consulta de pedidos pendientes.
- Automatización CI/CD pendiente.
- Registro persistente de eventos y alertas pendientes.
- Prueba específica del fallo síncrono de `console.warn` pendiente.
- CS03 pospuesto.
- Mejoras de integridad y paginación identificadas en el Code Review pospuestas.
- CB19, pérdida de respuesta durante `COMMIT`, pospuesto; el resultado durable puede ser incierto.

Esta verificación de calidad no declara el proyecto listo para producción. La revisión no cubre autenticación real, despliegue, CI/CD, monitoreo persistente ni todos los flujos funcionales de pedidos.
