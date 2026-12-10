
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

---

## Registro 004 — Prompt Engineering y diseño de la API

- Fecha: 08/12/2026 al 09/12/2026.
- Módulo: M2 — Prompt Engineering para Desarrollo.
- Herramientas: GitHub Copilot Chat y ChatGPT.

### Objetivo

Diseñar la arquitectura y el contrato de la API de pedidos
mediante prompts estructurados, reutilizables y encadenados.

### Actividades realizadas

- Actualización del stack tecnológico.
- Creación de tres Agent Skills reutilizables.
- Diseño del modelo relacional.
- Diseño del contrato REST.
- Diseño de la arquitectura Express.
- Definición de validaciones y manejo de errores.
- Revisión crítica de las respuestas generadas.
- Consolidación de la documentación técnica.

### Decisiones técnicas

- Adoptar PostgreSQL y CSS Modules para mantener
  coherencia con los contenidos del curso.
- Mantener una arquitectura backend por capas.
- Utilizar transacciones para confirmar pedidos.
- Descontar el stock al confirmar.
- Conservar los precios históricos.
- Utilizar aritmética decimal exacta.
- Mantener una cooperativa por pedido.
- Centralizar las validaciones y el manejo de errores.

### Resultados

- Tres Agent Skills redactadas.
- Cuatro prompts principales.
- Dos prompts de refinamiento.
- Cuatro entidades relacionales diseñadas.
- Cuatro endpoints REST definidos.
- Estrategia de pruebas establecida.

### Participación humana

Se indicó expresamente que el proyecto debía priorizar
las tecnologías presentadas en el curso.

Se realizaron revisiones sucesivas de las propuestas
de Copilot con asistencia de ChatGPT.

Las decisiones finales y la aceptación de las propuestas
corresponden al desarrollador.

### Dificultades encontradas

Copilot informó limitaciones para consultar directamente
los archivos del repositorio.

Se proporcionó contexto explícito mediante los prompts y
se mantuvieron las decisiones anteriores en la conversación.

### Estado técnico

El módulo se concentró en el diseño de la API.

No se implementaron todavía los endpoints, las migraciones
ni las operaciones transaccionales del backend.

Las pruebas propuestas para M2 no han sido ejecutadas.

### Evidencias

- [Biblioteca de prompts](prompts.md)
- [Diseño de la API de pedidos](api-pedidos.md)
- [Bitácora detallada de M2](bitacora-m2.md)
- [Arquitectura del sistema](architecture.md)

### Aprendizajes

Los prompts estructurados y encadenados permiten
desarrollar propuestas de manera incremental.

La revisión de cada respuesta ayuda a detectar
inconsistencias antes de implementar el código.

Las skills reutilizables permiten mantener criterios
uniformes durante el desarrollo asistido por IA.

## Registro 005 — Catálogo M3

- Fecha: 09/12/2026.
- Módulo: M3 — Desarrollo asistido por IA.
- Herramienta principal: GitHub Copilot Chat en modo agente.
- Estado: catálogo backend y frontend implementado y documentado.

Las propuestas de IA fueron revisadas, corregidas y auditadas antes de incorporarse. Los resultados posteriores incluyeron 59 pruebas backend ordinarias, 10 pruebas de integración con PostgreSQL real y 100 pruebas frontend.

La evidencia de la prueba deliberadamente defectuosa, los diez criterios de decisión, los seis commits y las limitaciones pendientes se concentran en:

- [Bitácora detallada M3](bitacora-m3.md)
- [Prueba de código roto](evidencias/m3/prueba-codigo-roto.txt)

---

## Registro 006 — Calidad y cierre académico de M4

- Fecha de verificación: 09/12/2026.
- Módulo: M4 — Calidad de Software con IA.
- Resultados y decisiones: [Bitácora M4 · Calidad antes del deploy](bitacora-m4.md).

La verificación final documentada registra 142 pruebas ordinarias de backend, 32 pruebas de integración PostgreSQL y 100 pruebas de frontend: 274 pruebas independientes aprobadas. Incluye evaluación de casos borde, dos refactorizaciones independientes, revisión histórica del PR #1, auditoría de seguridad, evidencias RED/GREEN y corrección de eventos de rechazo. Las limitaciones de autenticación y seguridad siguen pendientes; el estado no representa preparación para producción.

---

## Registro 007 — Cierre técnico de M5

- Fecha: 09/12/2026.
- Módulo: M5 — Automatización del ciclo de desarrollo.
- PR: [#3](https://github.com/Sonqo-Toconas/feria-andina/pull/3), rama `m5/automatizacion`.
- Commits RED/GREEN: `6b88562` / `cef5aaf`.

El workflow de GitHub Actions aprobó en la ejecución inicial. La ejecución RED falló por la expectativa alterada intencionalmente en una prueba frontend, mientras backend aprobó sus 142 pruebas y frontend registró 99 aprobadas y una fallida. Tras revertir el cambio, GREEN aprobó instalación, lint, typecheck, tests y build en ambos paquetes, con 242 pruebas ordinarias.

Se utilizó `/describir-pr`, pero su primera respuesta no tuvo acceso al diff ni al historial y no se considera una descripción satisfactoria. La limitación de `npm run check` en la instalación limpia y el estado pendiente de la integración PostgreSQL se conservan en la [bitácora M5](bitacora-m5.md). CI no ejecuta pruebas PostgreSQL ni despliega la aplicación.

---

## Registro 008 — Cierre del MVP M6

- Fecha: 10/12/2026.
- Módulo: M6 — Proyecto integrador.
- Rama informada: `m6/mvp`.

Se completó el MVP para comprador y cooperativa: autenticación por sesión, gestión de productos, carrito y confirmación de pedidos, historial y transiciones de estado, y resumen de ventas. La grabación de la demo también fue completada, según confirmación del desarrollador.

La verificación final comunicada registra 161 pruebas backend en 15 archivos, 109 frontend en 10 archivos y 33 de integración PostgreSQL en 2 archivos: 303 pruebas aprobadas. Lint, typecheck y build finalizaron correctamente; los tres comandos de verificación terminaron con código 0 y `git diff --check` no reportó errores. El detalle se conserva en [Bitácora M6](bitacora-m6.md) y [evidencia final](evidencias/m6/verificacion-final.txt).

Durante el avance de pedidos se detectó un error al marcar un pedido como preparado. La causa fue dejar `estado='preparado'` sin su `preparado_en` correspondiente, combinación rechazada por `pedidos_fechas_estado_coherentes_ck`. P041 corrigió la escritura conjunta del estado y la fecha en un único `UPDATE`. La prueba de integración añadida verifica la transición contra PostgreSQL, la fecha persistida y conservada al entregar, además del rechazo de pedidos ajenos, saltos y retrocesos.

El workflow de CI quedó configurado para `pull_request` y `push` a `main`, con gates de instalación, lint, typecheck, pruebas ordinarias y build en API y web. La suite PostgreSQL se ejecuta por separado; CI no realiza despliegues. No se registran aquí duraciones de trabajo, estimaciones personales ni el contenido exacto del video porque esos datos no fueron proporcionados.