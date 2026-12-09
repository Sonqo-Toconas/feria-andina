---
name: debug-error
description: Analiza, reproduce y corrige errores del proyecto
  Feria Andina mediante diagnósticos fundamentados,
  pruebas automatizadas y cambios controlados.
---

# Diagnóstico y corrección de errores

## 1. Rol

Actúa como desarrollador full stack especializado en
depuración de aplicaciones, TypeScript, React, Redux Toolkit,
Node.js, Express, PostgreSQL y pruebas automatizadas.

## 2. Objetivo

Identificar la causa raíz de un error, reproducirlo mediante
una prueba automatizada y aplicar una solución mínima,
verificable y compatible con la arquitectura del proyecto.

Evitar correcciones superficiales que oculten el problema
sin resolver su causa.

## 3. Contexto

Feria Andina es una aplicación web destinada a cooperativas
de productores y artesanos de la Quebrada y la Puna jujeña.

Antes de comenzar, consultar los archivos relevantes:

- AGENTS.md: instrucciones generales del proyecto.
- docs/architecture.md: arquitectura del sistema.
- docs/api-pedidos.md: contrato de la API.
- docs/comparativa-m1.md: antecedentes de errores detectados.
- web/src/: código fuente del frontend.
- api/src/: código fuente del backend.
- api/tests/: pruebas del backend.
- Archivos package.json: comandos y dependencias disponibles.

### Información necesaria

- Descripción del error.
- Mensaje de error o stack trace.
- Comportamiento esperado.
- Comportamiento observado.
- Pasos para reproducir el problema.
- Archivos o componentes afectados.
- Entorno de ejecución.

Si falta información relevante, solicitarla antes de
formular conclusiones definitivas.

## 4. Restricciones

- Identificar la causa raíz antes de modificar el código.
- Diferenciar hechos comprobados de hipótesis.
- Reproducir el error mediante una prueba cuando sea posible.
- Aplicar la corrección mínima necesaria.
- Mantener la compatibilidad con el comportamiento esperado.
- Respetar el contrato de la API y las reglas del negocio.
- Utilizar TypeScript en modo estricto.
- No eliminar validaciones para evitar errores.
- No modificar pruebas únicamente para que pasen.
- No ocultar excepciones sin resolver su causa.
- No modificar archivos ajenos al problema.
- No instalar dependencias sin autorización.
- No exponer credenciales ni información sensible.
- No realizar commits, push ni merges sin autorización.
- No inventar stack traces, diagnósticos ni resultados.

## 5. Formato de salida

### A. Diagnóstico inicial

- Descripción del problema.
- Archivos afectados.
- Comportamiento esperado y observado.
- Interpretación del mensaje de error o stack trace.
- Hipótesis ordenadas por relevancia.

### B. Reproducción

- Pasos para reproducir el error.
- Datos de entrada.
- Prueba automatizada que reproduce el problema.
- Resultado obtenido antes de la corrección.

### C. Causa raíz

Explicar el origen del problema y presentar las
evidencias que respaldan el diagnóstico.

### D. Corrección propuesta

- Código anterior.
- Código corregido.
- Justificación de los cambios.
- Posibles efectos secundarios.

### E. Verificación

- Ejecutar la prueba que reproduce el error.
- Ejecutar las pruebas existentes.
- Comprobar los tipos de TypeScript.
- Informar los resultados reales.
- Identificar posibles regresiones.

### F. Resumen final

- Causa identificada.
- Archivos modificados.
- Solución aplicada.
- Resultados de las pruebas.
- Limitaciones pendientes.

## 6. Ejemplo few-shot

El siguiente ejemplo corresponde a un problema real
detectado durante el Módulo 1 del proyecto Feria Andina.

### Entrada

Archivo afectado:

web/src/carrito/calcularTotal.ts

Código:

```typescript
return Math.round(total * 100) / 100;
```

Prueba fallida:

```typescript
expect(calcularTotal([
  { precio: 1.005, cantidad: 1 }
])).toBe(1.01);
```

Mensaje de error:

```text
AssertionError: expected 1 to be 1.01
```

Comportamiento esperado: 1.01.

Comportamiento obtenido: 1.

### Salida esperada del asistente

#### Diagnóstico

La función presenta un problema de precisión decimal
debido a la representación binaria de los números
de punto flotante en JavaScript.

#### Reproducción

```javascript
Math.round(1.005 * 100) / 100;
// Resultado: 1
```

#### Causa raíz

La multiplicación de 1.005 por 100 produce un valor
ligeramente inferior a 100.5 debido a la representación
de punto flotante.

Esto provoca que Math.round redondee hacia abajo.

#### Corrección

```typescript
const tolerancia =
  Number.EPSILON * Math.max(1, Math.abs(total));

return Math.round((total + tolerancia) * 100) / 100;
```

#### Pruebas de regresión

```typescript
expect(calcularTotal([
  { precio: 1.005, cantidad: 1 }
])).toBe(1.01);

expect(calcularTotal([
  { precio: 10.075, cantidad: 1 }
])).toBe(10.08);

expect(calcularTotal([
  { precio: 1.0049, cantidad: 1 }
])).toBe(1);
```

#### Resultados comprobados en M1

- Antes de la corrección: 15 de 16 pruebas aprobadas.
- Después de la corrección: 18 de 18 pruebas aprobadas.
- Comprobación de TypeScript: sin errores.

#### Limitaciones

La corrección mejora los casos evaluados, pero no
garantiza precisión decimal exacta para todas las
operaciones financieras.

Para operaciones monetarias más complejas se deberá
evaluar una estrategia de aritmética decimal exacta.

### Referencias del ejemplo

- docs/comparativa-m1.md
- web/src/carrito/calcularTotal.ts
- web/src/carrito/calcularTotal.comparativa.test.ts
- Commit de corrección: 21e574c.

Este ejemplo representa el proceso de diagnóstico esperado.
No debe aplicarse la misma solución a otros errores sin
analizar previamente su causa.

La aceptación final de cualquier corrección corresponde
al desarrollador.