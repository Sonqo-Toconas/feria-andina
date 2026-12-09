# Catálogo asíncrono con Redux Toolkit

## Objetivo

El catálogo permite solicitar productos de una cooperativa y página, y representa en Redux los estados de carga, éxito y error. La lógica HTTP se mantiene separada del slice; el estado no depende de tipos importados del backend.

## Estructura

| Archivo | Responsabilidad |
|---|---|
| `web/src/catalogo/tipos.ts` | Tipos `Producto`, `EstadoCarga`, `ParametrosCatalogo` y `EstadoCatalogo`. |
| `web/src/catalogo/productosApi.ts` | Validación de parámetros y respuesta, llamada HTTP y mensajes de error. |
| `web/src/catalogo/productosApi.test.ts` | Casos HTTP simulados, validación de datos y cancelación. |
| `web/src/catalogo/catalogoSlice.ts` | `cargarProductos`, estado inicial, reducers asíncronos y `reiniciarCatalogo`. |
| `web/src/catalogo/catalogoSlice.test.ts` | Pruebas del flujo Redux con stores independientes y promesas controladas. |
| `web/src/app/store.ts` | Store de la aplicación y fábrica `crearStore` para pruebas. |

## Contrato HTTP

El cliente consulta `GET /api/productos?cooperativaId={id}&pagina={pagina}`. La ruta es relativa para permitir que el proxy de desarrollo existente gestione `/api`. La página predeterminada es `1`; tanto `cooperativaId` como `pagina` deben ser enteros entre `1` y `2147483647`.

Una respuesta HTTP `200` contiene directamente un arreglo, que puede estar vacío. Cada elemento debe tener `id` entero positivo, `nombre` no vacío, `precio` numérico finito mayor o igual a cero y `stock` entero mayor o igual a cero. Stock y precio cero son válidos. Los campos adicionales no son necesarios para el cliente.

El cliente maneja los estados `400`, `404` y `500` con mensajes seguros y genéricos, sin propagar detalles del servidor. También informa fallos de red, JSON inválido y estructuras de respuesta no válidas. Las cancelaciones se propagan para que el thunk pueda distinguirlas de los errores ordinarios.

## Tipos y estado

Los tipos definidos en `tipos.ts` describen el DTO del frontend y el estado Redux:

```ts
interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

type EstadoCarga = "inicial" | "cargando" | "listo" | "error";

interface ParametrosCatalogo {
  cooperativaId: number;
  pagina?: number;
}

interface EstadoCatalogo {
  productos: Producto[];
  estado: EstadoCarga;
  error: string | null;
  cooperativaId: number | null;
  pagina: number;
  solicitudActivaId: string | null;
}
```

El estado inicial completo es:

```ts
{
  productos: [],
  estado: "inicial",
  error: null,
  cooperativaId: null,
  pagina: 1,
  solicitudActivaId: null,
}
```

## Cliente HTTP y validación

`obtenerProductos` valida los parámetros antes de llamar a `fetch`, construye la query con `URLSearchParams`, comprueba el estado HTTP y analiza el JSON como dato no confiable. La respuesta debe ser un arreglo y cada elemento debe satisfacer las reglas del DTO. Los datos inválidos producen un error controlado; nunca se aceptan mediante una conversión implícita de strings a números.

La función recibe opcionalmente un `AbortSignal` y lo pasa a `fetch`. Las solicitudes se simulan en las pruebas; la suite no hace llamadas de red reales.

## Thunk y ciclo de estado

`cargarProductos` usa `createAsyncThunk<Producto[], ParametrosCatalogo, { rejectValue: string }>` y llama a `obtenerProductos`. Completa la página predeterminada antes de delegar la petición. Los errores ordinarios se convierten en mensajes seguros mediante `rejectWithValue`; las cancelaciones se vuelven a lanzar para conservar el estado `meta.aborted` del thunk.

| Acción | Cambios del estado |
|---|---|
| `pending` | Pone `estado` en `"cargando"`, limpia error y productos anteriores, guarda cooperativa/página y registra `requestId` en `solicitudActivaId`. |
| `fulfilled` vigente | Pone `estado` en `"listo"`, guarda productos, limpia error y solicitud activa. |
| `rejected` vigente por error | Pone `estado` en `"error"`, conserva un mensaje seguro, deja productos vacíos y limpia la solicitud activa. |
| `rejected` vigente por cancelación | Restablece el estado inicial. |
| `fulfilled` o `rejected` obsoleto | No modifica el estado. |
| `reiniciarCatalogo` | Restablece todas las propiedades al estado inicial. |

## Manejo de errores y cancelación

El slice conserva en `error` el mensaje seguro del cliente HTTP o un mensaje genérico de respaldo. Al iniciar cualquier nueva solicitud, el error anterior se limpia de inmediato. Una solicitud que falla no conserva productos previos.

El `signal` que entrega `createAsyncThunk` se pasa a `obtenerProductos` y luego a `fetch`. La cancelación de la promesa despachada mediante `.abort()` activa el evento de cancelación de fetch. Si esa solicitud todavía es la activa, el slice vuelve al estado inicial. Si ya fue reemplazada por otra, su rechazo se ignora.

## Protección por `requestId`

Cada despacho del thunk obtiene un `requestId`. El reducer de `pending` registra el ID de la solicitud más reciente. Los reducers `fulfilled` y `rejected` comparan el ID recibido con `solicitudActivaId` antes de modificar el catálogo. Así, una respuesta o error antiguo no puede reemplazar ni borrar el resultado de una solicitud posterior. Un reinicio también limpia el ID activo, por lo que una respuesta pendiente no restaura el catálogo después de `reiniciarCatalogo`.

## Ejemplos de uso

El despacho ocurre en un manejador de evento, no durante el renderizado:

```tsx
const dispatch = useAppDispatch();
const estado = useAppSelector((state) => state.catalogo.estado);

const alSolicitarCatalogo = (cooperativaId: number) => {
  void dispatch(cargarProductos({ cooperativaId }));
};

return (
  <button onClick={() => alSolicitarCatalogo(7)}>
    {estado === "cargando" ? "Cargando…" : "Cargar catálogo"}
  </button>
);
```

Una solicitud puede cancelarse desde el mismo contexto de evento si la interfaz conserva la promesa despachada:

```tsx
const solicitud = dispatch(cargarProductos({ cooperativaId: 7 }));
solicitud.abort();
```

## Pruebas implementadas

`productosApi.test.ts` cubre arreglos válidos y vacíos, stock y precio cero, parámetros fuera de rango o no finitos, valores máximos permitidos, tipos de campos inválidos, propiedades requeridas ausentes, respuesta no-array, elementos `null`, errores HTTP/red/JSON y cancelación. La prueba de cancelación comprueba que `fetch` recibe exactamente el `AbortSignal` proporcionado y luego aborta mientras la solicitud permanece pendiente.

`catalogoSlice.test.ts` usa stores separados creados con `crearStore`. Comprueba transición de error a reintento exitoso, limpieza de productos en `pending`, conservación de stock cero, cancelación activa y cuatro carreras con solicitudes reales del thunk: resultado antiguo tardío, rechazo antiguo tardío, reinicio durante una solicitud y abort de una solicitud reemplazada. Las promesas se resuelven o rechazan explícitamente, sin temporizadores. También se conserva la prueba aislada de protección del reducer.

## Resultados verificados

Ejecutado desde `web/` en esta corrección:

- `npm.cmd run typecheck`: finalizó correctamente, sin errores de TypeScript.
- `npm.cmd run build`: finalizó correctamente; Vite generó el bundle de producción.
- `npm.cmd test`: aprobó **70 pruebas en 6 archivos**.
- Ejecución focalizada de las dos suites del catálogo: **44 pruebas aprobadas en 2 archivos**; la suite de `productosApi` aporta 32 casos y la de `catalogoSlice`, 12.

## Limitaciones pendientes

- Todavía no hay componentes visuales para mostrar, filtrar o paginar el catálogo.
- El estado representa un único catálogo activo; al iniciar otra solicitud se limpian inmediatamente los productos visibles y gana la solicitud despachada más recientemente.
- No se implementan caché, reintentos automáticos ni persistencia del catálogo.
- La conversión de precio a `number` corresponde al DTO de visualización; no debe reutilizarse para cálculos financieros que requieran aritmética decimal exacta.