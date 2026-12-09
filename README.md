# Feria Andina

Aplicación web destinada a cooperativas de productores
y artesanos de la Quebrada y la Puna jujeña.

Proyecto integrador del curso AI Developer Accelerator
& Professional Skills — Alkemy.

## Objetivo

Desarrollar una plataforma que facilite la comercialización
de productos regionales, la gestión de inventarios y la
administración de pedidos mediante herramientas digitales.

## Stack tecnológico

- Frontend: React, TypeScript y Vite.
- Gestión de estado: Redux Toolkit.
- Estilos: CSS Modules.
- Backend: Node.js, Express y TypeScript.
- Base de datos: PostgreSQL.
- Testing: Vitest.
- Control de versiones: Git y GitHub.
- CI/CD: GitHub Actions.

Incorporar las tecnologías progresivamente según los
requerimientos de cada módulo del curso.

No incorporar dependencias, frameworks o herramientas
adicionales sin justificación y aprobación humana.

## Estructura del repositorio

- web/: aplicación frontend.
- api/: aplicación backend.
- docs/: documentación y evidencias académicas.
- .agents/skills/: instrucciones reutilizables para asistentes de IA.
- .github/: instrucciones y automatizaciones de GitHub.
- AGENTS.md: instrucciones generales para asistentes de IA.

## Instalación

Requisitos:

- Node.js.
- npm.
- Git.

Desde la raíz del repositorio:

```bash
cd web
npm ci
```

## Comandos disponibles

```bash
npm test
npm run test:watch
npm run typecheck
```

## Desarrollo por módulos

- [x] M1 — Developer Productivity con IA.
- [x] M2 — Prompt Engineering para Desarrollo.
- [ ] M3 — Desarrollo asistido por IA.
- [ ] M4 — Calidad de Software con IA.
- [ ] M5 — Automatización del ciclo de desarrollo.
- [ ] M6 — Proyecto integrador.

## Documentación

### Documentación general

- [Arquitectura del sistema](docs/architecture.md)
- [Biblioteca de prompts](docs/prompts.md)
- [Bitácora de desarrollo](docs/bitacora.md)

### Instrucciones para asistentes de IA

- [AGENTS.md](AGENTS.md)
- [Instrucciones para GitHub Copilot](.github/copilot-instructions.md)

### Agent Skills

- [nuevo-endpoint](.agents/skills/nuevo-endpoint/SKILL.md)
- [debug-error](.agents/skills/debug-error/SKILL.md)
- [refactor-seguro](.agents/skills/refactor-seguro/SKILL.md)

### Entregables M1

- [Comparativa de asistentes de IA](docs/comparativa-m1.md)

### Entregables M2

- [Diseño de la API de pedidos](docs/api-pedidos.md)
- [Bitácora del Módulo 2](docs/bitacora-m2.md)

## Uso de inteligencia artificial

El proyecto utiliza asistentes de inteligencia artificial
como herramientas de apoyo al desarrollo.

Las propuestas generadas son revisadas, verificadas y
validadas por el desarrollador antes de su incorporación
al proyecto.

## Estado del proyecto

Módulos 1 y 2 — Desarrollo técnico y documentación.

### Implementado

- Entorno inicial de desarrollo.
- Configuración de TypeScript y Vitest.
- Función de cálculo del total del carrito.
- Instrucciones para asistentes de IA.
- Tres Agent Skills reutilizables.

### Verificado en M1

- 18 pruebas automatizadas aprobadas.
- Comprobación de TypeScript sin errores.
- Comparación y revisión de GitHub Copilot y Cursor.

### Diseñado en M2

- Modelo relacional de PostgreSQL.
- Contrato REST de la API de pedidos.
- Arquitectura del backend Express.
- Validaciones y manejo de errores.
- Estrategia de pruebas unitarias y de integración.

### Pendiente

- Implementación del backend.
- Implementación de la interfaz frontend.
- Integración con PostgreSQL.
- Autenticación y autorización.
- Automatización de pruebas y CI/CD.

Las funcionalidades diseñadas durante M2 todavía no
han sido implementadas ni verificadas mediante pruebas
de integración.

El estado de las entregas académicas y calificaciones
se gestiona mediante la plataforma de Alkemy.

## Autor

Luciano Tupaq Sonqo Toconas.