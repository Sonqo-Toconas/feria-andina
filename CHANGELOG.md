# Changelog

Todos los cambios relevantes de Feria Andina se documentan en este archivo siguiendo [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) y versionado semántico.

## [0.2.0] - 2026-12-09

### Added

- Esquema PostgreSQL del catálogo y datos de demostración para dos cooperativas.
- Migración PostgreSQL de pedidos con restricciones de integridad e índices para historial.
- API de consulta de productos con validación de parámetros y paginación.
- Confirmación transaccional de pedidos con validación estricta, control de stock e importes decimales exactos.
- Aplicación web con catálogo de productos, carga asíncrona y estados de interfaz.
- Pruebas unitarias y de integración para el catálogo y los pedidos.
- Scripts `lint` y `check` para API y web, ESLint en ambos paquetes y workflow de CI para pull requests a `main` con gates de instalación, lint, typecheck, tests ordinarios y build.
- Prompt `/describir-pr` para apoyar la redacción de pull requests.

### Changed

- Refactorizaciones de M4 en pedidos, acceso a datos, cierre de recursos y validaciones, sin alterar los contratos existentes.
- Se conserva la versión `0.2.0` de web y API; manifiestos y lockfiles se mantienen sincronizados.

### Security

- Registro estructurado de rechazos 401/403 sin incluir datos sensibles. La autenticación real sigue pendiente.

### Tests

- En el PR #3, CI verificó una ejecución inicial aprobada, una ejecución RED con fallo deliberado de una prueba frontend y una ejecución GREEN aprobada con 242 pruebas ordinarias; [detalle y enlaces](docs/bitacora-m5.md).
- Las suites cubren casos borde de stock, importes, concurrencia, rollback y validación del body de pedidos. Estos casos comprobados describen cobertura de pruebas; no se presentan por sí mismos como errores corregidos.

### Documentation

- README con configuración de PostgreSQL, entornos separados, comandos de calidad y límites reales de la funcionalidad.
- Contrato OpenAPI para salud, catálogo y pedidos.

## Decisión de versión

Ambos `package.json` indicaban `0.1.0`, pero el repositorio no tiene tags ni releases que permitan confirmar una publicación anterior con esa versión. Se toma `0.1.0` como la versión base declarada por los paquetes y se mantiene `0.2.0` como incremento minor: desde el commit inicial se incorporó funcionalidad compatible y significativa, en particular el catálogo PostgreSQL, su API y la interfaz web. La entrada documenta la versión seleccionada; no se creó un tag ni un release.