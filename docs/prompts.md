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