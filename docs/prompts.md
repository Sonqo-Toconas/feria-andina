# Biblioteca de prompts — Feria Andina

Este documento registra los prompts utilizados durante
el desarrollo del proyecto, sus objetivos, resultados
y oportunidades de mejora.

## P001 — Cálculo del total del carrito

- Módulo: M1 — Developer Productivity con IA.
- Fecha: 08/12/2026.
- Herramientas: GitHub Copilot y Cursor.
- Categoría: Implementación y testing.
- Objetivo: Comparar dos asistentes sobre una misma tarea.

### Prompt original

Creá la función calcularTotal(items) en web/src/carrito/calcularTotal.ts.
Cada item tiene { precio: number; cantidad: number; descuento?: number }, donde descuento va de 0 a 1.
Devolvé el total redondeado a 2 decimales.
Si alguna cantidad es negativa, lanzá un Error con el mensaje "Cantidad inválida".
Agregá tests con Vitest para: carrito vacío, un producto con descuento y cantidad negativa.

### Resultados

- Copilot: 33 segundos y 3/3 tests originales aprobados.
- Cursor: 24 segundos y 3/3 tests originales aprobados.
- Ambas implementaciones aprobaron 12/13 pruebas
  independientes.
- Ambas presentaron un problema de redondeo monetario.

### Evaluación

El prompt especifica la ubicación del archivo, los tipos
de datos, el comportamiento esperado, el manejo de
errores y las pruebas mínimas.

Sin embargo, no define una estrategia de precisión
monetaria ni las validaciones para valores no finitos
o descuentos fuera de rango.

### Posibles mejoras

En futuras tareas se podrán incorporar:

- Casos borde explícitos.
- Criterios de aceptación adicionales.
- Reglas de validación de entradas.
- Requisitos de precisión decimal.
- Comandos de verificación.

### Referencia

[Comparativa completa del Módulo 1](comparativa-m1.md)

---

## Agent Skills — Biblioteca v1

Módulo 2 — Prompt Engineering para Desarrollo.

Se desarrollaron tres skills reutilizables para orientar
a los asistentes de inteligencia artificial durante
el desarrollo de Feria Andina.

| Skill | Objetivo | Archivo |
|---|---|---|
| nuevo-endpoint | Implementar endpoints REST | [SKILL.md](../.agents/skills/nuevo-endpoint/SKILL.md) |
| debug-error | Diagnosticar y corregir errores | [SKILL.md](../.agents/skills/debug-error/SKILL.md) |
| refactor-seguro | Mejorar código sin alterar su comportamiento | [SKILL.md](../.agents/skills/refactor-seguro/SKILL.md) |

Cada skill contiene:

- Encabezado YAML.
- Rol.
- Objetivo.
- Contexto.
- Restricciones.
- Formato de salida.
- Referencias a archivos del proyecto.

La skill debug-error incorpora un ejemplo few-shot
basado en el problema real de precisión monetaria
detectado durante el Módulo 1.

Las skills establecen procedimientos reutilizables,
manteniendo la supervisión humana y la verificación
de los resultados generados por los asistentes.

---

## M2 — Cadena incremental de prompts

- Módulo: Prompt Engineering para Desarrollo.
- Herramienta principal: GitHub Copilot Chat.
- Herramienta de revisión: ChatGPT.
- Objetivo: diseñar la API REST de pedidos antes de
  comenzar su implementación.

### Registro de prompts

| ID | Prompt | Objetivo |
|---|---|---|
| P002 | Modelo de datos | Diseñar entidades, atributos y relaciones. |
| P002.1 | Refinamiento del modelo | Mejorar integridad, precisión y control de stock. |
| P003 | Contrato REST | Definir endpoints, solicitudes y respuestas. |
| P003.1 | Refinamiento del contrato | Corregir ejemplos, paginación y errores. |
| P004 | Arquitectura Express | Definir capas, responsabilidades y transacciones. |
| P005 | Validaciones y errores | Consolidar reglas, errores y pruebas previstas. |

### Metodología

Cada respuesta se revisó antes de avanzar al paso
siguiente.

Se solicitaron refinamientos cuando se identificaron
inconsistencias o aspectos que requerían mayor precisión.

Las decisiones y restricciones de los pasos anteriores
se incorporaron progresivamente como contexto de los
siguientes prompts.

### Resultados

- Cuatro prompts principales.
- Dos prompts de refinamiento.
- Seis respuestas revisadas.
- Cuatro entidades relacionales.
- Cuatro endpoints REST diseñados.
- Arquitectura backend por capas.
- Catálogo de validaciones y errores.
- Estrategia de pruebas unitarias y de integración.

### Documentación y evidencias

Los prompts completos, las revisiones críticas y las
decisiones técnicas se encuentran registrados en:

- [Bitácora del Módulo 2](bitacora-m2.md)
- [Diseño de la API de pedidos](api-pedidos.md)
- [Arquitectura del sistema](architecture.md)
- [Bitácora del Módulo 3](bitacora-m3.md)

La documentación del Módulo 3 conserva las decisiones técnicas del catálogo, los ajustes críticos y la evidencia de la prueba deliberadamente defectuosa en su propio documento.

---

## M4 — Actividades asistidas y resúmenes retrospectivos

Las entradas siguientes son **resúmenes retrospectivos** derivados de bitácoras y evidencias conservadas. No son citas textuales de prompts. Cuando una fuente no identifica la herramienta usada para una actividad, se indica expresamente en vez de atribuirla. La propuesta original de casos borde se conserva como evidencia aparte.

| ID | Propósito | Herramienta utilizada según las fuentes | Decisión adoptada | Resultado | Evidencia |
|---|---|---|---|---|---|
| P017 | Implementar el servicio transaccional para confirmar pedidos. | No especificada en las fuentes consultadas. | Mantener validación estricta, identidad confiable y atomicidad transaccional. | Servicio implementado; la etapa inicial registró 92 pruebas aprobadas. | [Implementación de pedidos](implementacion-pedidos.md). |
| P017.1 | Ajustar y verificar el servicio transaccional de pedidos. | No especificada en las fuentes consultadas. | Conservar el contrato y las garantías transaccionales. | Typecheck, build y 101 pruebas aprobadas en 7 archivos. | [Implementación de pedidos](implementacion-pedidos.md). |
| P017.2 | Completar ajustes del servicio y recuperar casos transaccionales. | No especificada en las fuentes consultadas. | Preservar el comportamiento y los límites previos a HTTP. | Typecheck, build y 103 pruebas aprobadas en 7 archivos. | [Implementación de pedidos](implementacion-pedidos.md). |
| P018 | Integrar el servicio mediante `POST /api/pedidos`. | No especificada en las fuentes consultadas. | Añadir la capa HTTP sin modificar el servicio transaccional; mantener identidad confiable. | Typecheck y build aprobados; 127 pruebas ordinarias en 8 archivos, incluidas 24 HTTP. | [Implementación de pedidos](implementacion-pedidos.md). |
| P019 | Proponer y evaluar críticamente casos borde de stock y atomicidad. | La propuesta original CB01–CB19 se atribuye a Copilot; no se identifica la herramienta de evaluación. | Aceptar, ajustar o posponer los casos según su relevancia y evidencia; CB20–CB22 se incorporaron durante la revisión humana. | CB19 quedó pospuesto por la incertidumbre del resultado durable ante pérdida de respuesta de `COMMIT`. | [Casos borde](casos-borde-m4.md), [propuesta original](evidencias/m4/casos-borde-stock.txt). |
| P020 | Implementar pruebas unitarias para los casos borde aceptados. | No especificada en las fuentes consultadas. | Añadir o reforzar pruebas sin presentar dobles como evidencia de persistencia PostgreSQL. | 138 pruebas ordinarias y 31 pruebas enfocadas del servicio aprobadas en esa etapa; CB19 no se implementó como prueba real de pérdida de comunicación. | [Implementación de pedidos](implementacion-pedidos.md), [casos borde](casos-borde-m4.md). |
| P021 | Implementar integración de pedidos contra PostgreSQL real. | No especificada en la documentación de la actividad. | Usar fixtures propias, base aislada, limpieza por IDs y sincronización determinista; conservar CB19 como pendiente. | 22 pruebas de pedidos y 10 de catálogo aprobadas en la verificación final. | [Integración de pedidos](integracion-pedidos.md), [evidencia de integración](evidencias/m4/resultado-integracion.txt). |
| P021.1 | Corregir de forma estática el aislamiento, sincronización y limpieza de las pruebas de integración. | No especificada en las fuentes consultadas. | Asegurar la observación de solicitudes activas, PIDs y bloqueos específicos antes de limpiar. | Ajustes incorporados a la suite; la evidencia de ejecución PostgreSQL se registra por separado. | [Implementación de pedidos](implementacion-pedidos.md), [integración de pedidos](integracion-pedidos.md). |
| P021.2 | Endurecer las pruebas de integración y su limpieza segura. | No especificada en las fuentes consultadas. | Añadir señales deterministas, límites de espera, drenaje de operaciones y limpieza limitada a IDs propios. | I01–I16 y seis pruebas de restricciones ejecutadas en la verificación M4.8. | [Integración de pedidos](integracion-pedidos.md), [evidencia de integración](evidencias/m4/resultado-integracion.txt). |
| P022 | Medir la cobertura inicial de backend. | Vitest con proveedor V8 `@vitest/coverage-v8`; asistente de IA no especificado. | Registrar la línea base sin excluir módulos productivos para elevar porcentajes. | Línea base: 82,05% statements, 87,13% branches, 78,31% functions y 82,81% lines. | [Cobertura M4](cobertura-m4.md), [reporte inicial](evidencias/m4/cobertura-inicial.json). |
| P023 | Diagnosticar code smells en el servicio transaccional. | No especificada en la evidencia conservada. | Corregir CS01 y CS02 en cambios independientes; posponer CS03 para no arriesgar el orden de los invariantes transaccionales. | Dos refactorizaciones verificadas antes y después; CS03 documentado como pospuesto. | [Diagnóstico original](evidencias/m4/diagnostico-code-smells.txt), [refactorizaciones](refactorizaciones-m4.md). |
| P024 | Ejecutar la primera refactorización, CS01, eliminando el `catch` redundante. | No especificada en las fuentes consultadas. | Conservar el orden de validación y la propagación original de errores; verificar antes y después. | Refactorización independiente confirmada en el commit `cec8a1fec945c35a4b0e071d5ef5c77fa21ab2e0`. | [Refactorizaciones](refactorizaciones-m4.md). |
| P025 | Ejecutar la segunda refactorización, CS02, retirando `pedidoId` sin consumidor. | No especificada en las fuentes consultadas. | Retirar solo el dato muerto y preservar orden, transacción y contrato observable. | Refactorización independiente confirmada en el commit `32db286f33a7ebdcd748fa3118996b4285e80059`. | [Refactorizaciones](refactorizaciones-m4.md). |
| P026 | Revisar históricamente el PR #1 del catálogo M3. | GitHub Copilot, según la evidencia de revisión conservada. | Clasificar los tres comentarios según la evaluación confirmada por el desarrollador; distinguir el análisis histórico de la comprobación manual actual. | CR01 y CR03 correctos; CR02 discutible; no se atribuyen ejecuciones históricas no realizadas. | [Revisión del PR #1](code-review-m4.md), [evidencia original](evidencias/m4/code-review-pr1.txt). |
| P027 | Documentar la evaluación crítica y la confirmación personal de los casos borde y comentarios de revisión. | No especificada en las fuentes consultadas. | Mantener separados los hallazgos, los veredictos personales y los límites de evidencia. | Se documentaron las decisiones sobre CB01–CB22 y CR01–CR03, sin ampliar sus resultados técnicos. | [Bitácora M4](bitacora-m4.md), [casos borde](casos-borde-m4.md), [revisión PR #1](code-review-m4.md). |
| P028 | Auditar dependencias, secretos y riesgos de seguridad. | `npm audit`, Git y revisión asistida; la herramienta de IA no está identificada. | No fabricar una vulnerabilidad; registrar riesgos potenciales y seleccionar SEC03 como brecha de monitoreo a corregir. | Cuatro auditorías npm sin vulnerabilidades; 27 commits y 11 referencias locales inspeccionados para secretos. | [Auditoría de seguridad](auditoria-seguridad-m4.md), [evidencia](evidencias/m4/auditoria-seguridad.txt). |
| P029 | Especificar y ejecutar pruebas RED para el registro de rechazos 401/403. | Vitest y Supertest; asistente de IA no especificado. | Preservar SEG01–SEG04 y comprobar contrato, privacidad y flujo autorizado antes de modificar producción. | RED: SEG01–SEG03 fallaron por falta de evento; SEG04 aprobó. | [Corrección RED/GREEN](correccion-seguridad-m4.md), [evidencia RED](evidencias/m4/seguridad-red.txt). |
| P030 | Implementar el registro mínimo y ejecutar GREEN para SEC03. | TypeScript, Vitest y Supertest; asistente de IA no especificado. | Emitir eventos estructurados y canónicos sin datos del cliente; no añadir dependencias ni alterar autorización. | SEG01–SEG04 aprobadas; commit `5897847abc20c5b7cff238edf0c7b8f929d95ec2`. | [Corrección de seguridad](correccion-seguridad-m4.md), [evidencia GREEN](evidencias/m4/seguridad-green.txt). |
| P031 | Cerrar la documentación de SEC03 y consolidar evidencias. | Git y verificación SHA256; asistente de IA no especificado. | Mantener intactas las evidencias RED/GREEN y dejar explícitos los límites del logging. | Se registraron integridad de evidencias, privacidad y pendientes de monitoreo persistente, alertas y fallo síncrono de `console.warn`. | [Cierre de corrección](correccion-seguridad-m4.md), [verificación final](evidencias/m4/verificacion-final.txt). |
| P032 | Consolidar la bitácora general y cerrar la documentación de M4. | No especificada en las fuentes consultadas. | Mantener separada la historia M1–M3 y respaldar las cifras con evidencias existentes. | Bitácoras y documentos de actividad enlazados; el cierre no declara preparación para producción. | [Bitácora general](bitacora.md), [Bitácora M4](bitacora-m4.md), [verificación final](evidencias/m4/verificacion-final.txt). |
| P033 | Realizar ajustes documentales finales e incorporar la reflexión personal confirmada. | No especificada en las fuentes consultadas. | Conservar textualmente las respuestas confirmadas el 9 de diciembre de 2026; no convertir la propuesta de regla en autorización para editar AGENTS.md. | Ajustes retrospectivos documentados; no se atribuyen pruebas nuevas ni se presenta el proyecto como listo para producción. | [Bitácora M4](bitacora-m4.md), [Bitácora general](bitacora.md). |

## M5 — Automatización del ciclo de desarrollo

Se incorporaron scripts `lint` y `check` para API y web, junto con un workflow de CI para pull requests y el prompt `/describir-pr`. Este último se utilizó al preparar el PR #3, pero su primera respuesta careció de acceso al diff y al historial; no produjo una descripción satisfactoria. En GitHub Actions, la ejecución inicial pasó, RED detectó la expectativa alterada intencionalmente en una prueba del carrito y GREEN aprobó tras revertirla, con 242 pruebas ordinarias. La instalación limpia conserva la limitación documentada en [Bitácora M5](bitacora-m5.md); la integración PostgreSQL permanece pendiente.

El registro general está en [Bitácora de desarrollo](bitacora.md); el detalle técnico del cierre se encuentra en [Bitácora M5](bitacora-m5.md).

## M6 — Cierre del MVP (P039–P042)

Los resúmenes siguientes se limitan a las consignas y evidencias recuperables en el repositorio y el historial local disponible. No se reconstruyen textos literales cuando no están conservados.

| ID | Resumen verificable | Resultado / evidencia |
|---|---|---|
| P039 | Pendiente de documentación: no se encontró el prompt ni un registro que permita identificar con certeza su objetivo. | No se atribuye ninguna actividad. |
| P040 | Pendiente de documentación: no se encontró el prompt ni un registro que permita identificar con certeza su objetivo. | No se atribuye ninguna actividad. |
| P041 | Diagnosticar y corregir el error al cambiar un pedido a `preparado`, verificando la persistencia de estado y fechas contra PostgreSQL. | La actualización conjunta respeta `pedidos_fechas_estado_coherentes_ck`; la prueba de integración cubre el ciclo de estados y la fecha persistida. [Bitácora M6](bitacora-m6.md). |
| P042 | Cerrar la documentación del proyecto, cotejar el contrato OpenAPI y el CI, registrar la verificación final y revisar riesgos de publicación sin modificar lógica, pruebas ni dependencias. | Documentación final y revisión de seguridad; resultados: 303 pruebas aprobadas, lint, typecheck y build con código 0, según la solicitud del desarrollador. [Bitácora M6](bitacora-m6.md). |

No se dispone de las estimaciones ni los tiempos personales de ejecución de P039–P042. Se dejan pendientes en lugar de inferirlos a partir de tiempos de pruebas o de comandos.