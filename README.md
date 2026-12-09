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
- Testing: Vitest, Supertest, React Testing Library y jsdom.
- Acceso a PostgreSQL: node-postgres (`pg`).
- Control de versiones: Git y GitHub.
- CI/CD previsto para módulos posteriores: GitHub Actions (no implementado).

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

- Versiones verificadas: Node.js `v26.2.0` y npm `12.2.3`.
- Mínimos técnicos de la herramienta: Node.js `20.19+` en la rama 20, `22.12+` en la rama 22 o `24+`; npm `9+` (lockfile v3).
- PostgreSQL: la integración M3 se ejecutó contra un servidor real, pero la evidencia no registra su versión exacta. Mínimo técnico del esquema: PostgreSQL 14 por los valores `Infinity` de `NUMERIC`.
- Git.
- PostgreSQL para ejecutar el backend y las pruebas de integración.
- Visual Studio Code o un entorno compatible recomendado para el proyecto.

Instalar las dependencias registradas en cada aplicación:

```bash
cd web
npm ci

cd ../api
npm ci
```

### Configuración de PostgreSQL

Mantener bases y usuarios separados por entorno:

- Desarrollo: base `feria_andina`, usuario `feria_app`.
- Pruebas: base `feria_andina_test`, usuario `feria_test`.

El backend usa `api/.env` y las pruebas de integración usan `api/.env.test`; ambos archivos son locales y están excluidos del control de versiones. La integración exige `NODE_ENV=test`, `DB_HOST=127.0.0.1` y `DB_PORT=5432`. Ejemplos con un marcador, no una contraseña real:

```dotenv
NODE_ENV=development
PORT=3001
HOST=127.0.0.1
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=feria_andina
DB_USER=feria_app
DB_PASSWORD=REEMPLAZAR_LOCALMENTE
```

```dotenv
NODE_ENV=test
PORT=3001
HOST=127.0.0.1
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=feria_andina_test
DB_USER=feria_test
DB_PASSWORD=REEMPLAZAR_LOCALMENTE
```

Aplicar manualmente la migración y el seed en ambas bases recién inicializadas. No son idempotentes: no volver a ejecutarlos sobre una base que ya los recibió.

```bash
psql -X -h 127.0.0.1 -p 5432 -U feria_app -W -d feria_andina -v ON_ERROR_STOP=1 -f api/db/migrations/001_catalogo.sql
psql -X -h 127.0.0.1 -p 5432 -U feria_app -W -d feria_andina -v ON_ERROR_STOP=1 -f api/db/seeds/001_catalogo_demo.sql
psql -X -h 127.0.0.1 -p 5432 -U feria_test -W -d feria_andina_test -v ON_ERROR_STOP=1 -f api/db/migrations/001_catalogo.sql
psql -X -h 127.0.0.1 -p 5432 -U feria_test -W -d feria_andina_test -v ON_ERROR_STOP=1 -f api/db/seeds/001_catalogo_demo.sql
```

Los detalles de configuración segura están en [Base de datos](docs/base-datos.md) y [Backend](docs/backend.md).

## Comandos disponibles

Frontend, desde `web/`:

```bash
npm run dev
npm run typecheck
npm run build
npm test
npm run test:watch
npm run preview
```

Backend, desde `api/`:

```bash
npm run typecheck
npm run build
npm start
npm test
npm run test:watch
npm run test:integration
```

El frontend de desarrollo escucha en `http://127.0.0.1:5173` y reenvía `/api` al backend en `http://127.0.0.1:3001`. El health check está disponible en `GET /api/health`.

## Desarrollo por módulos

- [x] M1 — Developer Productivity con IA.
- [x] M2 — Prompt Engineering para Desarrollo.
- [x] M3 — Desarrollo asistido por IA y catálogo implementado.
- [x] M4 — Calidad de Software con IA.
- [ ] M5 — Automatización del ciclo de desarrollo.
- [ ] M6 — Proyecto integrador.

## Documentación

### Documentación general

- [Arquitectura del sistema](docs/architecture.md)
- [Biblioteca de prompts](docs/prompts.md)
- [Bitácora de desarrollo](docs/bitacora.md)
- [Bitácora del Módulo 4](docs/bitacora-m4.md)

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

### Entregables M3

- [Bitácora del Módulo 3](docs/bitacora-m3.md)
- [API de productos](docs/api-productos.md)
- [Base de datos del catálogo](docs/base-datos.md)
- [Backend del catálogo](docs/backend.md)
- [Frontend del catálogo](docs/frontend.md)
- [Catálogo asíncrono con Redux Toolkit](docs/catalogo-redux.md)
- [Prueba de código roto](docs/evidencias/m3/prueba-codigo-roto.txt)

### Entregables M4

- [Bitácora de calidad antes del deploy](docs/bitacora-m4.md)
- [Casos borde de pedidos y stock](docs/casos-borde-m4.md)
- [Integración de pedidos con PostgreSQL](docs/integracion-pedidos.md)
- [Cobertura backend](docs/cobertura-m4.md)
- [Refactorizaciones](docs/refactorizaciones-m4.md)
- [Revisión del PR #1](docs/code-review-m4.md)
- [Auditoría de seguridad](docs/auditoria-seguridad-m4.md)
- [Corrección RED/GREEN de seguridad](docs/correccion-seguridad-m4.md)
- [Evidencia de verificación final](docs/evidencias/m4/verificacion-final.txt)

## Uso de inteligencia artificial

El proyecto utiliza asistentes de inteligencia artificial
como herramientas de apoyo al desarrollo.

Las propuestas generadas son revisadas, verificadas y
validadas por el desarrollador antes de su incorporación
al proyecto.

## Estado del proyecto

Módulos 1, 2 y 3 completados. M4 — calidad, refactorizaciones, revisión y corrección de seguridad documentadas y verificadas; ver [Bitácora M4](docs/bitacora-m4.md). Esto no significa que el proyecto esté listo para producción.

### Implementado

- Entorno inicial de desarrollo y configuración estricta de TypeScript.
- Función de cálculo del total del carrito.
- Instrucciones para asistentes de IA y tres Agent Skills reutilizables.
- Esquema PostgreSQL y datos de demostración del catálogo.
- API REST `GET /api/productos` mediante Express por capas.
- Confirmación transaccional de pedidos mediante `POST /api/pedidos`, actualmente protegida por un resolvedor de identidad que falla cerrado.
- Catálogo React con Redux Toolkit, estados asíncronos y paginación.
- Tarjetas de productos con disponibilidad, stock y formato monetario ARS.
- Prueba deliberada y reversible de un error funcional.

### Verificado

M1:

- 18 pruebas automatizadas aprobadas.
- Comprobación de TypeScript sin errores.
- Comparación y revisión de GitHub Copilot y Cursor.

M2:

- Modelo relacional de PostgreSQL diseñado.
- Contrato REST de pedidos diseñado.
- Arquitectura Express y estrategia de pruebas documentadas.

M3:

- 59 pruebas backend ordinarias aprobadas en 3 archivos.
- 10 pruebas backend de integración aprobadas contra PostgreSQL real en 1 archivo.
- 100 pruebas frontend aprobadas en 8 archivos.
- 169 pruebas aprobadas en 12 archivos durante la verificación completa registrada de M3.14.
- TypeScript correcto y build del frontend/backend correcto según las evidencias registradas.
- Visualización puntual en navegador con 20 productos, precios ARS y productos agotados.

Estas cifras corresponden a verificaciones históricas documentadas, no a una nueva ejecución realizada al actualizar el README.

### Limitaciones actuales

- La lista de cooperativas es temporal y estática.
- La autenticación real sigue pendiente; `POST /api/pedidos` está implementado, pero falla cerrado sin identidad confiable. La interfaz de confirmación y los endpoints de consulta/gestión de pedidos siguen pendientes.
- La integración requiere PostgreSQL local y configuración `.env.test` válida fuera del control de versiones.
- Pendiente una batería manual completa de navegación, dispositivos móviles y recuperación de conexión.
- Pendientes la caché del catálogo en frontend y la automatización completa de CI/CD.
- Pendientes adicionales de M4: registro persistente y alertas de seguridad, además de la prueba síncrona de fallo de `console.warn`.

### Verificación M4

La evidencia final del 9 de diciembre de 2026 registra 142 pruebas ordinarias de backend, 32 pruebas de integración PostgreSQL y 100 pruebas de frontend: 274 pruebas independientes aprobadas. TypeScript y compilación de backend y frontend finalizaron correctamente. La cobertura backend fue 82,21% statements, 87,13% branches, 78,57% functions y 82,97% lines. La cobertura vuelve a ejecutar la suite ordinaria y no se suma al total. Son resultados de la verificación documentada, no una certificación de producción.

El estado de las entregas académicas y calificaciones
se gestiona mediante la plataforma de Alkemy.

## Autor

Luciano Tupaq Sonqo Toconas.