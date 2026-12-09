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