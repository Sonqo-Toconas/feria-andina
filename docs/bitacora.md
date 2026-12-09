# Bitácora de desarrollo — Feria Andina

Este documento registra las actividades, decisiones técnicas,
herramientas de IA utilizadas, verificaciones y dificultades
durante el desarrollo del proyecto.

## Registro 001 — Inicialización del proyecto

- Fecha: 08/12/2026.
- Módulo: M1 — Developer Productivity con IA.
- Herramienta de apoyo: ChatGPT.

### Objetivo

Preparar la estructura inicial del repositorio y establecer
un entorno de trabajo para comparar asistentes de código
basados en inteligencia artificial.

### Actividades realizadas

- Creación de la estructura de carpetas.
- Inicialización del repositorio Git.
- Configuración de la rama main.
- Configuración de .gitignore.
- Inicialización del entorno frontend.
- Instalación de TypeScript y Vitest.
- Configuración de TypeScript estricto.
- Creación de AGENTS.md.
- Preparación de las instrucciones para GitHub Copilot.

### Decisiones técnicas

- Organizar frontend y backend en carpetas independientes.
- Incorporar las tecnologías progresivamente.
- Utilizar TypeScript en modo estricto.
- Utilizar Vitest para las pruebas automatizadas.
- Mantener CSS puro para los estilos del frontend.
- Documentar las decisiones y el uso de IA.
- Mantener la supervisión humana sobre los cambios.

### Verificaciones

- Node.js: v26.2.0.
- npm: 12.2.3.
- Git: 2.56.0.
- Visual Studio Code: 1.149.0.
- TypeScript: 7.0.2.
- Vitest: 5.1.2.

Vitest se ejecutó correctamente, aunque todavía no existen
archivos de pruebas.

### Participación humana

Se ejecutaron los comandos de configuración, se revisaron
los resultados y se prepararon los archivos de instrucciones
con asistencia de ChatGPT.

### Próximas actividades

- Publicar el repositorio en GitHub.
- Preparar las ramas de comparación.
- Evaluar GitHub Copilot y Cursor sobre una misma tarea.
- Documentar los resultados reales.

## Registro 002 — Comparación de asistentes de IA

- Fecha: 08/12/2026.
- Módulo: M1 — Developer Productivity con IA.
- Herramientas: GitHub Copilot, Cursor y ChatGPT.

### Objetivo

Evaluar dos asistentes de código mediante una misma
consigna y seleccionar una implementación revisada
para el proyecto.

### Actividades realizadas

- Publicación del repositorio en GitHub.
- Creación de las ramas m1/copilot y m1/cursor.
- Ejecución del mismo prompt en ambos asistentes.
- Generación de las implementaciones y sus tests.
- Verificación independiente de las soluciones.
- Conservación de los commits originales.

### Resultados

| Herramienta | Tiempo | Tests originales | Tests independientes |
|---|---:|---:|---:|
| Copilot | 33 s | 3/3 | 12/13 |
| Cursor | 24 s | 3/3 | 12/13 |

Ambas herramientas aprobaron la comprobación de
TypeScript.

### Dificultades encontradas

PowerShell bloqueó la ejecución de npm.ps1.
Se resolvió utilizando npm.cmd, sin modificar
las políticas de seguridad del sistema.

También se detectó una visualización incorrecta
de caracteres acentuados en la terminal.
Se verificó el contenido utilizando UTF-8 y se
confirmó que los archivos eran correctos.

### Evidencias

- Commit de Copilot: 3dfa2af.
- Commit de Cursor: 4ebd616.
- Comparativa: docs/comparativa-m1.md.

---

## Registro 003 — Revisión crítica y corrección

- Fecha: 08/12/2026.
- Módulo: M1 — Developer Productivity con IA.
- Herramienta de apoyo: ChatGPT.

### Problema identificado

Las dos implementaciones devolvían 1 en lugar
de 1.01 al procesar un importe de 1.005.

### Decisiones técnicas

- Seleccionar la implementación de Cursor como base.
- Conservar las ramas originales.
- Incorporar una tolerancia basada en Number.EPSILON.
- Mantener permanentemente las pruebas independientes.
- Agregar dos casos adicionales de regresión.
- No incorporar dependencias innecesarias.

### Resultados finales

- Tests aprobados: 18/18.
- Errores de TypeScript: 0.
- Duración de Vitest: 207 ms.

### Participación humana

Se revisaron las propuestas generadas por los
asistentes, se analizaron los resultados, se
aplicó la corrección y se ejecutaron las pruebas.

La implementación definitiva fue seleccionada
considerando su mantenibilidad, cumplimiento de
requisitos y resultados de evaluación.

### Aprendizajes

Superar las pruebas generadas por una herramienta
de IA no garantiza que la implementación esté libre
de errores.

Es necesario realizar pruebas independientes,
analizar casos borde y revisar críticamente el
código antes de incorporarlo al proyecto.