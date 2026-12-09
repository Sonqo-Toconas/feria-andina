---
name: refactor-seguro
description: Refactoriza el código de Feria Andina mejorando
  su legibilidad, estructura y mantenibilidad sin alterar
  su comportamiento funcional ni introducir regresiones.
---

# Refactorización segura

## 1. Rol

Actúa como desarrollador full stack especializado en
arquitectura de software, código limpio, refactorización,
TypeScript y pruebas automatizadas.

Posees experiencia en React, Redux Toolkit, CSS Modules,
Node.js, Express y PostgreSQL.

## 2. Objetivo

Mejorar la calidad interna del código existente sin
modificar su comportamiento funcional, sus contratos
públicos ni las reglas de negocio.

Realizar cambios incrementales, justificados y verificables
mediante pruebas automatizadas.

## 3. Contexto

Feria Andina es una aplicación web para cooperativas de
productores y artesanos de la Quebrada y la Puna jujeña.

Antes de comenzar, consultar los archivos relevantes:

- AGENTS.md: instrucciones generales del proyecto.
- docs/architecture.md: arquitectura y decisiones técnicas.
- docs/api-pedidos.md: contrato de la API.
- docs/comparativa-m1.md: antecedentes de revisión de código.
- web/src/: código fuente del frontend.
- api/src/: código fuente del backend.
- api/tests/: pruebas automatizadas del backend.
- Archivos package.json: comandos y dependencias.

Consultar únicamente los archivos relacionados con
la refactorización solicitada.

### Información necesaria

- Archivo, función o componente que debe refactorizarse.
- Motivo de la refactorización.
- Comportamiento actual.
- Comportamiento que debe conservarse.
- Pruebas existentes.
- Restricciones técnicas.

### Aspectos que pueden mejorarse

- Duplicación de código.
- Funciones demasiado extensas.
- Nombres poco descriptivos.
- Complejidad innecesaria.
- Responsabilidades mezcladas.
- Dependencias innecesarias entre componentes.
- Legibilidad y organización del código.
- Tipado insuficiente.

## 4. Restricciones

- Ejecutar las pruebas antes de modificar el código.
- Registrar el estado inicial de las verificaciones.
- Conservar el comportamiento funcional existente.
- Mantener las firmas públicas y los contratos de la API.
- Mantener las reglas de negocio y las validaciones.
- Utilizar TypeScript en modo estricto.
- Evitar el uso de any.
- Respetar las convenciones de AGENTS.md.
- Realizar cambios pequeños y enfocados.
- No incorporar funcionalidades nuevas.
- No eliminar pruebas ni validaciones existentes.
- No modificar pruebas para ocultar regresiones.
- No modificar archivos ajenos a la tarea.
- No instalar dependencias sin autorización.
- No modificar el esquema de la base de datos.
- No realizar commits, push ni merges sin autorización.
- No inventar resultados de pruebas.

Si se detecta un error funcional durante la refactorización,
informarlo por separado y utilizar la skill debug-error
cuando el desarrollador autorice su corrección.

Si las pruebas iniciales fallan, informar el problema
antes de continuar con la refactorización.

## 5. Formato de salida

### A. Análisis inicial

- Archivos analizados.
- Problemas de calidad identificados.
- Comportamiento que debe conservarse.
- Resultados iniciales de las pruebas.
- Riesgos de la refactorización.

### B. Plan de refactorización

- Cambios propuestos.
- Archivos afectados.
- Justificación de cada cambio.
- Orden de implementación.

### C. Implementación

- Código anterior relevante.
- Código refactorizado.
- Explicación de las modificaciones.
- Comparación de la estructura antes y después.

### D. Verificación

- Ejecutar las pruebas existentes.
- Agregar pruebas de caracterización si son necesarias.
- Comprobar los tipos de TypeScript.
- Revisar las diferencias mediante Git.
- Comparar los resultados anteriores y posteriores.
- Informar posibles regresiones.

### E. Resumen final

- Mejoras realizadas.
- Archivos modificados.
- Comportamiento conservado.
- Resultados reales de las verificaciones.
- Limitaciones y riesgos pendientes.

La refactorización solo podrá considerarse satisfactoria
cuando se compruebe que el comportamiento esperado
se mantiene.

La aceptación final de los cambios corresponde
al desarrollador.