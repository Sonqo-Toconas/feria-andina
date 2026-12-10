# Changelog

Todos los cambios relevantes de Feria Andina se documentan en este archivo siguiendo [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) y versionado semántico.

## [0.2.0] - 2026-12-10

### Added

- Esquema PostgreSQL del catálogo, datos demo para dos cooperativas y migraciones de pedidos y sesiones.
- API de catálogo paginado y confirmación transaccional de pedidos con control de stock e importes decimales exactos.
- Sesiones PostgreSQL, autenticación por rol y gestión protegida de productos propios.
- Interfaz de catálogo, carrito y compra; historial y gestión de estados de pedidos; resumen de ventas entregadas por producto y mes.
- Scripts `lint` y `check` para API y web, ESLint y workflow CI con validaciones para pull requests y pushes a `main`.
- Prompt `/describir-pr` para apoyar la redacción de pull requests.

### Changed

- Refactorizaciones de M4 en pedidos, acceso a datos, cierre de recursos y validaciones, sin alterar los contratos existentes.
- Se conserva la versión `0.2.0` de web y API; manifiestos y lockfiles se mantienen sincronizados.
- OpenAPI y documentación actualizados para describir las rutas y el estado final implementado.

### Fixed

- La transición a `preparado` actualiza el estado y `preparado_en` en una única sentencia para respetar la restricción PostgreSQL de coherencia entre estado y fechas. La integración verifica la fecha persistida y su conservación al entregar.

### Security

- Sesiones con token opaco almacenado como hash, expiración en servidor y cookie `HttpOnly`; las contraseñas demo se configuran localmente y no se publican.
- Se conserva el registro estructurado de rechazos 401/403 sin incluir datos sensibles.

### Tests

- En el PR #3, CI verificó una ejecución inicial aprobada, una ejecución RED con fallo deliberado de una prueba frontend y una ejecución GREEN aprobada con 242 pruebas ordinarias; [detalle y enlaces](docs/bitacora-m5.md).
- Verificación final del 10/12/2026: 161 pruebas backend en 15 archivos, 109 frontend en 10 y 33 de integración PostgreSQL en 2; 303 aprobadas. Lint, typecheck, build y `git diff --check` aprobados; ver [evidencia M6](docs/evidencias/m6/verificacion-final.txt).
- Las suites también cubren casos borde de stock, importes, concurrencia, rollback y validación del body de pedidos. Estos casos de prueba no se presentan por sí mismos como errores corregidos.

### Documentation

- README con instalación, configuración PostgreSQL, migraciones, cuentas demo y alcance real del MVP.
- Contrato OpenAPI para los endpoints implementados, y documentación del plan, prompts, bitácoras e impacto M6.

## Decisión de versión

Ambos `package.json` indican `0.2.0`. El repositorio no tiene tags ni releases que permitan confirmar una publicación anterior. La entrada documenta la versión coherente con los paquetes; no se creó un tag ni un release.