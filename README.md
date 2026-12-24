# Feria Andina

Aplicación web destinada a cooperativas de productores
y artesanos de la Quebrada y la Puna jujeña.

Proyecto integrador del curso AI Developer Accelerator
& Professional Skills — Alkemy.

## Portfolio profesional

**Caso de estudio.** Las cooperativas de la Quebrada y la Puna jujeña necesitan vender sus productos sin comprometer más unidades de las disponibles y seguir cada pedido hasta la entrega.

El MVP permite a los compradores consultar el catálogo, armar un carrito, confirmar pedidos y revisar su historial. Cada cooperativa gestiona sus productos y existencias, registra la preparación y entrega de pedidos y consulta las ventas por producto y mes.

**Mi rol full stack.** Desarrollé el frontend en React y la API en Node.js con asistencia de IA. Para mantener la consistencia del stock, implementé la confirmación del pedido y el descuento de existencias en una única transacción de PostgreSQL. Si falta stock, se revierte toda la operación.

**Uso crítico de IA.** Revisé las propuestas de la IA y validé los cambios con pruebas. En P041, PostgreSQL rechazaba el paso a `preparado` porque faltaba la fecha de preparación. Corregí la transición para guardar el estado y `preparado_en` en un único `UPDATE` y añadí una prueba de integración que recorre el pedido hasta la entrega.

**Evidencias.** La verificación local final de M6 registró **303 pruebas aprobadas** (161 de backend, 109 de frontend y 33 de integración con PostgreSQL). El [pipeline de CI en GitHub Actions](https://github.com/Sonqo-Toconas/feria-andina/actions) ejecuta las pruebas ordinarias. Las de integración se ejecutan por separado.

**Limitaciones.** El MVP no está desplegado en producción y no hay una medición completa del tiempo ahorrado con IA.

[Demo técnica](https://drive.google.com/file/d/1uozqoYIygh0mSv5A2ho71JELEezbZlst/view?usp=sharing) · [Pitch profesional](https://drive.google.com/file/d/1o6TtFqvByXqMftf4367-ZNE4-vJck6dq/view?usp=sharing) · [Bitácora M6](docs/bitacora-m6.md) · [Evidencia final](docs/evidencias/m6/verificacion-final.txt)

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
- CI con GitHub Actions para validar pull requests y pushes a `main`; no hay despliegue automático.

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

- Node.js `22.18+` o `24.11+` (requerido por ESLint y el parser Babel instalados; también compatible con Vite 8 y `--env-file`). Versiones verificadas localmente: Node.js `v26.2.0` y npm `12.2.3`.
- npm `9+` para el lockfile v3.
- PostgreSQL 14 o superior para el backend y las pruebas de integración. El esquema utiliza valores especiales `Infinity` de `NUMERIC`.
- Git.
- PostgreSQL instalado y en ejecución para el backend y las pruebas de integración. El cliente `psql` se utiliza para preparar las bases y aplicar los SQL.

Instalar las dependencias registradas en ambos paquetes, desde la raíz del repositorio:

```bash
cd web
npm ci

cd ../api
npm ci
```

### Crear usuarios y bases PostgreSQL

Conectarse con una cuenta administradora local de PostgreSQL. Reemplazar `postgres` si la instalación utiliza otro nombre de administrador. Ejecutar estas sentencias solamente en una instancia donde todavía no existan estos roles y bases:

```bash
psql -h 127.0.0.1 -p 5432 -U postgres -d postgres
```

En la consola `psql`:

```sql
CREATE ROLE feria_app LOGIN;
CREATE ROLE feria_test LOGIN;
CREATE DATABASE feria_andina OWNER feria_app;
CREATE DATABASE feria_andina_test OWNER feria_test;
```

Definir contraseñas localmente con los comandos interactivos `\password feria_app` y `\password feria_test` en `psql`; no guardar ni compartir esas contraseñas. No eliminar ni recrear bases existentes. Usar cuentas distintas para desarrollo y pruebas.

### Configurar entornos

Crear `api/.env` a partir de `api/.env.example` y completar localmente `DB_PASSWORD`. Para integración, crear `api/.env.test` con los valores siguientes y la contraseña local de `feria_test`. No versionar ninguno de esos archivos (`.env.test` está excluido por `.gitignore`). La configuración de test valida también el nombre de base y usuario.

```dotenv
NODE_ENV=development
PORT=3001
HOST=127.0.0.1
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=feria_andina
DB_USER=feria_app
DB_PASSWORD=
```

Crear `api/.env.test` con estos valores y completar localmente `DB_PASSWORD`:

```dotenv
NODE_ENV=test
PORT=3001
HOST=127.0.0.1
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=feria_andina_test
DB_USER=feria_test
DB_PASSWORD=
```

### Migraciones y datos de demostración

Los SQL se ejecutan manualmente y no son idempotentes: aplicarlos solo una vez y únicamente sobre las bases recién creadas. La migración 002 requiere el esquema creado por 001. No ejecutar estos comandos sobre una base existente que ya tenga el esquema o los datos:

```bash
psql -X -h 127.0.0.1 -p 5432 -U feria_app -W -d feria_andina -v ON_ERROR_STOP=1 -f api/db/migrations/001_catalogo.sql
psql -X -h 127.0.0.1 -p 5432 -U feria_app -W -d feria_andina -v ON_ERROR_STOP=1 -f api/db/seeds/001_catalogo_demo.sql
psql -X -h 127.0.0.1 -p 5432 -U feria_app -W -d feria_andina -v ON_ERROR_STOP=1 -f api/db/migrations/002_pedidos.sql
psql -X -h 127.0.0.1 -p 5432 -U feria_test -W -d feria_andina_test -v ON_ERROR_STOP=1 -f api/db/migrations/001_catalogo.sql
psql -X -h 127.0.0.1 -p 5432 -U feria_test -W -d feria_andina_test -v ON_ERROR_STOP=1 -f api/db/seeds/001_catalogo_demo.sql
psql -X -h 127.0.0.1 -p 5432 -U feria_test -W -d feria_andina_test -v ON_ERROR_STOP=1 -f api/db/migrations/002_pedidos.sql
```

En Windows, si `psql` no está en `PATH`, se puede invocar desde `C:\Program Files\PostgreSQL\<versión>\bin\psql.exe`. Para una base recién creada, continuar la secuencia con las migraciones anteriores y aplicar sesiones al final. No repitas ninguna migración ya aplicada.

Si `feria_andina` y `feria_andina_test` ya tienen las migraciones 001 y 002, aplica únicamente la nueva migración 003 una sola vez en cada base preparada:

```bash
psql -X -h 127.0.0.1 -p 5432 -U feria_app -W -d feria_andina -v ON_ERROR_STOP=1 -f api/db/migrations/003_sesiones.sql
psql -X -h 127.0.0.1 -p 5432 -U feria_test -W -d feria_andina_test -v ON_ERROR_STOP=1 -f api/db/migrations/003_sesiones.sql
```

Para asignar contraseñas locales a las cuentas demo, asegurate de haber cargado el seed y completado `api/.env` con `NODE_ENV=development`, DB `feria_andina` y PostgreSQL local. Desde `api/`, ejecutá `npm run build` y luego `node --env-file=.env scripts/configurar-contrasenas-demo.mjs`. La terminal solicita tres contraseñas sin mostrarlas; se guardan como hashes `scrypt`. Las cuentas son `comprador.demo@example.test`, `cooperativa.puna@example.test` y `cooperativa.quebrada@example.test`. El script rechaza otros entornos, bases o hosts y no imprime ni persiste las contraseñas en archivos.

Más detalles: [Base de datos](docs/base-datos.md), [Base de datos de pedidos](docs/base-datos-pedidos.md) y [Backend](docs/backend.md).

## Comandos disponibles

Frontend, desde `web/`:

```bash
npm run dev
npm run lint
npm run typecheck
npm run build
npm test
npm run check
npm run test:watch
npm run preview
```

Backend, desde `api/`:

```bash
npm run lint
npm run typecheck
npm run build
npm start
npm test
npm run check
npm run test:watch
npm run test:integration
```

Ejecutar `npm run build` en `api/` antes de `npm start`; el servidor inicia desde `dist/` y necesita un `api/.env` válido y PostgreSQL preparado. Las pruebas ordinarias no requieren PostgreSQL. `npm run test:integration` requiere que el desarrollador configure manualmente `api/.env.test` con credenciales locales, apuntando exclusivamente a la base de pruebas `feria_andina_test`, ya preparada. No leas ni copies credenciales de otros archivos `.env`; no ejecutes migraciones o seeds sobre una base existente. La suite crea y elimina sus propias fixtures; no la ejecutes sobre una base con datos de uso.

Para desarrollar, iniciar el backend con `npm start` en una terminal y el frontend con `npm run dev` desde `web/` en otra. Vite escucha en `http://127.0.0.1:5173` y reenvía `/api` a `http://127.0.0.1:3001`. El health check está disponible en `GET /api/health`.

## Desarrollo por módulos

- [x] M1 — Developer Productivity con IA.
- [x] M2 — Prompt Engineering para Desarrollo.
- [x] M3 — Desarrollo asistido por IA y catálogo implementado.
- [x] M4 — Calidad de Software con IA.
- [x] M5 — Automatización del ciclo de desarrollo (cierre técnico documentado en el PR #3).
- [x] M6 — MVP funcional, integración PostgreSQL y demo completados; verificación final: 303 pruebas aprobadas.

Plan y estado final de las historias M6: [docs/plan.md](docs/plan.md). Implementación, causa de P041 y verificación: [bitácora M6](docs/bitacora-m6.md). El [contrato OpenAPI](docs/openapi.yaml) describe los endpoints implementados.

M5 incorpora lint y typecheck, pruebas y build como gates de CI para pull requests; la evidencia RED/GREEN y las limitaciones de verificación están en la [bitácora M5](docs/bitacora-m5.md). El cierre técnico no incluye despliegue ni pruebas de integración PostgreSQL.

## Documentación

### Documentación general

- [Arquitectura del sistema](docs/architecture.md)
- [Biblioteca de prompts](docs/prompts.md)
- [Bitácora de desarrollo](docs/bitacora.md)
- [Bitácora del Módulo 4](docs/bitacora-m4.md)
- [Bitácora M5](docs/bitacora-m5.md)
- [Bitácora M6](docs/bitacora-m6.md)
- [Chuleta de trabajo](docs/cheatsheet.md)
- [Impacto y estimaciones](docs/impacto.md)
- [Prompt para describir un PR](.github/prompts/describir-pr.prompt.md)
- [Pipeline de CI](.github/workflows/ci.yml)
- [Especificación OpenAPI](docs/openapi.yaml)
- [Changelog](CHANGELOG.md)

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

### Entregables M6

- [Plan y estado de historias](docs/plan.md)
- [Bitácora y cierre M6](docs/bitacora-m6.md)
- [Evidencia de verificación final](docs/evidencias/m6/verificacion-final.txt)
- [Chuleta de prompts, comandos y reglas](docs/cheatsheet.md)
- [Impacto y estimaciones](docs/impacto.md)

## Uso de inteligencia artificial

El proyecto utiliza asistentes de inteligencia artificial
como herramientas de apoyo al desarrollo.

Las propuestas generadas son revisadas, verificadas y
validadas por el desarrollador antes de su incorporación
al proyecto.

## Estado del proyecto

Módulos 1 a 6 implementados en alcance MVP. M6 integra login por rol, gestión de productos, compra, historial y estados de pedidos, y ventas. Las pruebas ordinarias y de integración PostgreSQL finalizaron aprobadas el 10 de diciembre de 2026; la demo fue grabada según confirmación del desarrollador. El proyecto no incluye despliegue y no se declara listo para producción.

### Implementado

- Entorno inicial de desarrollo y configuración estricta de TypeScript.
- Función de cálculo del total del carrito.
- Instrucciones para asistentes de IA y tres Agent Skills reutilizables.
- Esquema PostgreSQL y datos de demostración del catálogo.
- Migración PostgreSQL de pedidos y confirmación transaccional mediante `POST /api/pedidos`.
- API REST `GET /api/productos` mediante Express por capas.
- Sesiones con cookie `HttpOnly`, login/logout y navegación protegida por rol.
- Gestión de productos, carrito con confirmación transaccional, historial y avance de pedidos, panel de ventas entregadas.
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

M4:

- 142 pruebas ordinarias de backend, 32 de integración PostgreSQL y 100 de frontend aprobadas en la verificación final documentada.
- Typecheck y build de backend y frontend correctos; ver [evidencia final M4](docs/evidencias/m4/verificacion-final.txt).

M6:

- 161 pruebas backend en 15 archivos, 109 frontend en 10 y 33 de integración PostgreSQL en 2: 303 aprobadas.
- Lint, typecheck y build aprobados; los tres comandos de verificación terminaron con código 0 y `git diff --check` no reportó errores.
- La evidencia se conserva en [verificación final M6](docs/evidencias/m6/verificacion-final.txt).

Estas cifras corresponden a verificaciones históricas documentadas, no a una nueva ejecución realizada al actualizar el README.

### Limitaciones actuales

- La lista de cooperativas es temporal y estática.
- La migración `003_sesiones.sql` y las contraseñas de demostración se preparan localmente siguiendo las instrucciones anteriores; no se publican credenciales.
- La suite de integración requiere PostgreSQL local y `api/.env.test` válido, y se ejecuta por separado de `npm run check`.
- Pendientes la caché del catálogo en frontend y cualquier despliegue automatizado.
- Pendientes adicionales de M4: registro persistente y alertas de seguridad, además de la prueba síncrona de fallo de `console.warn`.

### Verificación M4

La evidencia final del 9 de diciembre de 2026 registra 142 pruebas ordinarias de backend, 32 pruebas de integración PostgreSQL y 100 pruebas de frontend: 274 pruebas independientes aprobadas. TypeScript y compilación de backend y frontend finalizaron correctamente. La cobertura backend fue 82,21% statements, 87,13% branches, 78,57% functions y 82,97% lines. La cobertura vuelve a ejecutar la suite ordinaria y no se suma al total. Son resultados de la verificación documentada, no una certificación de producción.

El estado de las entregas académicas y calificaciones
se gestiona mediante la plataforma de Alkemy.

## Autor

Luciano Tupaq Sonqo Toconas.