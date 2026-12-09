# Refactorizaciones M4

## Origen y evaluación

Esta actividad parte del diagnóstico P023 registrado en [diagnostico-code-smells.txt](evidencias/m4/diagnostico-code-smells.txt). El diagnóstico identifica tres hallazgos en `api/src/servicios/pedidos.servicio.ts`:

| ID | Hallazgo | Evaluación propuesta |
|---|---|---|
| CS01 | `catch` redundante alrededor de `validarEntradaConfirmacion`; solo vuelve a lanzar el error recibido. | Refactorización seleccionada: reemplazarlo por una asignación directa a `const`. Riesgo bajo porque no transforma ni maneja el error. |
| CS02 | `pedidoId` se almacena en `operacionesPendientes`, pero no se consume al descontar stock. | Refactorización seleccionada e independiente: retirar el campo y su asignación, preservando la estructura restante y el orden de operaciones. Estado: implementado y verificado. |
| CS03 | `confirmarCarrito` concentra validación, coordinación transaccional, persistencia, agrupación y DTO. | Pospuesto: separar fases podría ocultar o alterar el orden que protege los invariantes transaccionales. Requiere definir un límite de extracción acotado y evaluar su riesgo antes de cambiarlo. |

CS01 y CS02 son cambios independientes y de bajo riesgo, implementados por separado. No se registra una revisión independiente del desarrollador.

## CS01 — Eliminación del `catch` redundante

Antes:

```ts
let entrada: EntradaConfirmacion;
try {
  entrada = validarEntradaConfirmacion(datos);
} catch (error) {
  throw error;
}
```

Después:

```ts
const entrada = validarEntradaConfirmacion(datos);
```

La llamada conserva el mismo argumento y el mismo resultado. Sin un `catch`, los errores de validación se propagan sin transformación, como antes. La validación permanece después de comprobar identidad y rol, y antes de `pool.connect()`. Se elimina el import de tipo `EntradaConfirmacion`, que solo correspondía a la declaración anterior. No se modifican los manejadores de transacción ni las operaciones SQL.

## Verificaciones

Todas las ejecuciones se realizaron desde `api/`. La línea base se midió antes de editar el código:

| Momento | Comando | Resultado |
|---|---|---|
| Antes | `npm.cmd run typecheck` | Aprobado. |
| Antes | `npm.cmd test -- --run tests/pedidos.servicio.test.ts` | 31 pruebas aprobadas. |
| Antes | `npm.cmd test` | 138 pruebas aprobadas en 8 archivos. |
| Después | `npm.cmd run typecheck` | Aprobado. |
| Después | `npm.cmd run build` | Aprobado. |
| Después | `npm.cmd test -- --run tests/pedidos.servicio.test.ts` | 31 pruebas aprobadas. |
| Después | `npm.cmd test` | 138 pruebas aprobadas en 8 archivos. |
| Después | `npm.cmd run test:coverage` | 138 pruebas aprobadas en 8 archivos. |

Cobertura posterior reportada por V8:

| Alcance | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| Global | 81,96% (350/427) | 87,13% (210/241) | 78,31% (65/83) | 82,73% (345/417) |
| `src/servicios/pedidos.servicio.ts` | 98,00% | 95,74% | 100% | 97,97% |

La refactorización no establece un objetivo de incremento de cobertura; la medición puede variar al cambiar el número de instrucciones contabilizadas. No se ejecutó la integración PostgreSQL, conforme al alcance de esta actividad.

La integración PostgreSQL no formó parte de la verificación histórica de CS01. La verificación posterior a ambas refactorizaciones se registra al final de este documento.

## Estado

- CS01: implementado; verificaciones anteriores y posteriores aprobadas.
- Commit CS01: `cec8a1fec945c35a4b0e071d5ef5c77fa21ab2e0` (`refactor: remove redundant order validation catch`).
- CS02: implementado y verificado.
- Commit CS02: `32db286f33a7ebdcd748fa3118996b4285e80059` (`refactor: remove unused pending order field`).
- CS03: pospuesto.

## CS02 — Eliminación de `pedidoId` sin consumidor

La línea base se comprobó con el árbol limpio en la rama `m4/calidad`. CS01 ya tenía el commit propio indicado arriba. Resultados reales anteriores al cambio, ejecutados desde `api/`:

| Comando | Resultado antes de CS02 |
|---|---|
| `npm.cmd run typecheck` | Aprobado. |
| `npm.cmd test -- --run tests/pedidos.servicio.test.ts` | 31 pruebas aprobadas. |
| `npm.cmd test` | 138 pruebas aprobadas en 8 archivos. |

Antes de CS02 no se ejecutó `npm.cmd run build` ni una medición de cobertura nueva; para la comparación se usan la línea base P022 y la medición posterior a CS01, sin asignar a esta última un identificador de prompt.

Antes:

```ts
const operacionesPendientes: Array<{
  pedidoId: number;
  cooperativaId: number;
  lineas: Array<{ productoId: number; cantidad: number }>;
}> = [];

operacionesPendientes.push({
  pedidoId: pedido.id,
  cooperativaId,
  lineas: solicitadosDeCooperativa.map((solicitado) => ({
    productoId: solicitado.productoId,
    cantidad: solicitado.cantidad,
  })),
});
```

Después:

```ts
const operacionesPendientes: Array<{
  cooperativaId: number;
  lineas: Array<{ productoId: number; cantidad: number }>;
}> = [];

operacionesPendientes.push({
  cooperativaId,
  lineas: solicitadosDeCooperativa.map((solicitado) => ({
    productoId: solicitado.productoId,
    cantidad: solicitado.cantidad,
  })),
});
```

La propiedad no tenía consumidores: al procesar cada operación, el servicio lee `cooperativaId` y `lineas`; elimina solamente la declaración interna de `pedidoId` y su asignación. `pedido.id` continúa usándose para insertar las líneas y construir el DTO de pedido. No cambia la fase ni el orden del descuento de existencias, ni ninguna operación de persistencia o contrato público. Por ello, la refactorización elimina dato muerto sin cambiar el comportamiento observable.

Resultados reales posteriores, desde `api/`:

| Comando | Resultado después de CS02 |
|---|---|
| `npm.cmd run typecheck` | Aprobado. |
| `npm.cmd run build` | Aprobado. |
| `npm.cmd test -- --run tests/pedidos.servicio.test.ts` | 31 pruebas aprobadas. |
| `npm.cmd test` | 138 pruebas aprobadas en 8 archivos. |
| `npm.cmd run test:coverage` | 138 pruebas aprobadas en 8 archivos. |

La cobertura posterior de la suite ordinaria es 81,96% statements (350/427), 87,13% branches (210/241), 78,31% functions (65/83) y 82,73% lines (345/417). Comparación, en puntos porcentuales:

| Medición | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| P022, cobertura inicial M4 | 82,05% | 87,13% | 78,31% | 82,81% |
| Medición posterior a CS01 | 81,96% | 87,13% | 78,31% | 82,73% |
| Posterior a CS02 | 81,96% | 87,13% | 78,31% | 82,73% |
| Diferencia CS02 vs. P022 | -0,09 | 0,00 | 0,00 | -0,08 |
| Diferencia CS02 vs. medición posterior a CS01 | 0,00 | 0,00 | 0,00 | 0,00 |

La medición P022 y la medición posterior a CS01 se toman de la documentación/evidencia existente; la medición posterior a CS02 es la ejecución real de esta actividad. No se fija ni se atribuye un aumento artificial de cobertura. No se modificaron pruebas. La integración no se ejecutó en esta verificación inicial de CS02; los resultados de la verificación posterior de ambas refactorizaciones se registran en la sección siguiente.

## Verificación posterior a CS01 y CS02 — 9 de diciembre de 2026

Resultados reales de la verificación consolidada posterior a ambas refactorizaciones:

| Verificación | Resultado |
|---|---|
| TypeScript | Aprobado. |
| Compilación | Aprobada. |
| Backend ordinario | 138 pruebas aprobadas. |
| Cobertura | 138 pruebas aprobadas. |
| Integración de pedidos | 22 pruebas aprobadas. |
| Integración del catálogo | 10 pruebas aprobadas. |
| Integración total | 32 pruebas aprobadas en 2 archivos; duración: 2.10 segundos. |

Todos los comandos de esta verificación finalizaron con código de salida 0.

Los hashes CS01 y CS02 se contrastaron con el historial real de Git en `m4/calidad`. La verificación final consolidada posterior también a la corrección de seguridad está en [Bitácora M4](bitacora-m4.md) y [la evidencia final](evidencias/m4/verificacion-final.txt). La línea base P022 y las mediciones de las etapas de CS01 y CS02 se conservan como datos históricos, no como valores finales actuales.
