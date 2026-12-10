# Chuleta de trabajo — Feria Andina

## Prompts y skills

| Recurso utilizado | Uso |
|---|---|
| P001 — Cálculo del carrito | Implementación y pruebas de cálculo; comparación entre asistentes. |
| P002 — Modelo de datos | Entidades, relaciones e integridad PostgreSQL. |
| P003 — Contrato REST | Diseño de rutas, solicitudes, respuestas y errores. |
| P004 — Arquitectura Express | Separación por capas y operaciones transaccionales. |
| P005 — Validaciones y errores | Reglas de entrada, fallos y estrategia de pruebas. |

Registros y contexto: [Biblioteca de prompts](prompts.md), [bitácora M2](bitacora-m2.md) y [comparativa M1](comparativa-m1.md).

## Comandos

Desde la raíz, instala cada paquete y ejecuta sus verificaciones:

```bash
npm --prefix api ci
npm --prefix web ci
npm --prefix api run check
npm --prefix web run check
npm --prefix api run test:integration
git diff --check
```

La integración necesita PostgreSQL local y `api/.env.test` configurado para `feria_andina_test`. No ejecutes seeds ni migraciones de nuevo sobre bases ya preparadas.

## Reglas

- No guardar contraseñas, tokens ni archivos `.env` en Git.
- Derivar usuario, rol y propiedad de recursos desde la sesión del servidor.
- Mantener cambios pequeños y respetar los contratos de API existentes.
- Probar casos normales, límites, autorización y efectos persistidos en PostgreSQL cuando corresponda.
- Registrar solo verificaciones realmente ejecutadas; separar mocks de integración real.

## Recomendaciones

- Antes de modificar, localizar la capa que decide el comportamiento y una prueba focalizada que pueda refutar la hipótesis.
- Para transiciones de pedido, actualizar estado y fechas en una sola sentencia que preserve las restricciones SQL.
- Mantener las suites PostgreSQL separadas de CI hasta que el workflow disponga de una base de prueba aislada.
- Documentar tiempos personales y revisiones solo con datos aportados; de lo contrario, marcarlos pendientes.