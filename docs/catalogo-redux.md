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
| `web/src/catalogo/componentes/Catalogo.tsx` | Integración visual de la consulta, selección de cooperativa, estados y paginación. |
| `web/src/catalogo/cooperativasDemo.ts` | Opciones estáticas temporales para las dos cooperativas de demostración. |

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

## Integración del componente

`Catalogo` recibe las cooperativas por props y no depende de la configuración de demostración. La aplicación entrega temporalmente los IDs confirmados 1 (Cooperativa Textil Puna Clara) y 2 (Cooperativa Artesanal Quebrada Viva), definidos en `cooperativasDemo.ts`; no son una respuesta simulada del servidor. La primera opción se selecciona inicialmente y cada cambio reinicia la consulta a página 1. Si las opciones aparecen después del montaje o la selección deja de estar disponible, la selección local se sincroniza con la primera opción sin despachar durante el renderizado.

La cooperativa, página y contador de reintento son estado local de navegación. El componente despacha `cargarProductos` desde un efecto, no durante el renderizado. Al limpiar el efecto, llama `abort()` sobre la promesa despachada. Por tanto, cambiar de cooperativa/página, reintentar y desmontar cancela la petición anterior. Las solicitudes nuevas no quedan bloqueadas por una anterior en curso; `solicitudActivaId` sigue siendo la autoridad del slice para ignorar respuestas obsoletas.

La interfaz compara los parámetros seleccionados con `cooperativaId` y `pagina` del estado Redux. Hasta que la consulta vigente tenga resultado, muestra carga y no presenta productos ni errores de la selección anterior. En `StrictMode`, el ciclo adicional de montaje cancela la primera petición y permite que la siguiente se ejecute; no hay una condición `condition` que bloquee solicitudes por el estado `cargando`.

La respuesta se muestra mediante `TarjetaProducto`, con `producto.id` como `key`. Se informa el número de resultados recibidos en la página, no un total global. El botón Siguiente solo se habilita con una respuesta vigente de 20 productos y mientras la página no exceda `2147483647`; Anterior queda disponible desde cualquier página mayor que 1, incluso si está vacía. Ambos botones se deshabilitan mientras carga y cambiar de cooperativa vuelve a página 1.

El contrato `GET /api/productos` no contiene total de productos ni `hasNextPage`. Así, una página con 20 resultados habilita el avance, pero el cliente no puede asegurar que la siguiente página no esté vacía. No se altera el contrato HTTP para esta interfaz.

Los mensajes usan roles accesibles `status`/`alert`; el selector tiene etiqueta visible y los controles son botones nativos con foco visible. `Catalogo.module.css` adapta la cuadrícula de una columna en pantallas pequeñas a dos, tres o cuatro columnas según el espacio disponible. Si no se proporcionan cooperativas, se muestra un mensaje y no se despacha ninguna solicitud.

## Pruebas implementadas

`productosApi.test.ts` cubre arreglos válidos y vacíos, stock y precio cero, parámetros fuera de rango o no finitos, valores máximos permitidos, tipos de campos inválidos, propiedades requeridas ausentes, respuesta no-array, elementos `null`, errores HTTP/red/JSON y cancelación. La prueba de cancelación comprueba que `fetch` recibe exactamente el `AbortSignal` proporcionado y luego aborta mientras la solicitud permanece pendiente.

`catalogoSlice.test.ts` usa stores separados creados con `crearStore`. Comprueba transición de error a reintento exitoso, limpieza de productos en `pending`, conservación de stock cero, cancelación activa y cuatro carreras con solicitudes reales del thunk: resultado antiguo tardío, rechazo antiguo tardío, reinicio durante una solicitud y abort de una solicitud reemplazada. Las promesas se resuelven o rechazan explícitamente, sin temporizadores. También se conserva la prueba aislada de protección del reducer.

`Catalogo.test.tsx` monta el componente con `Provider` y un store independiente por prueba. Con `fetch` simulado comprueba la consulta inicial, carga pendiente, productos y stock cero, vacío, error accesible y reintento, cambio de cooperativa, reinicio de página, avance/regreso, límite por tamaño de respuesta, regreso desde página vacía, cancelación al desmontar, cambio rápido con respuestas fuera de orden, `StrictMode`, ausencia de cooperativas y llegada dinámica de opciones. Se comprueban parámetros y contenido visible; las promesas controladas evitan esperas arbitrarias. `App.test.tsx` integra la vista con Provider y respuesta simulada, además de conservar las verificaciones de encabezados y `main`. Los mocks se restauran y el DOM se limpia tras cada prueba; no hay solicitudes reales.

## Resultados verificados

Ejecutado desde `web/` para la integración visual:

- `npm.cmd run typecheck`: finalizó correctamente, sin errores de TypeScript.
- `npm.cmd run build`: finalizó correctamente; Vite generó el bundle de producción.
- `npm.cmd test -- src/catalogo/componentes/Catalogo.test.tsx`: **20 pruebas aprobadas**.
- `npm.cmd test -- src/App.test.tsx`: **3 pruebas aprobadas**.
- `npm.cmd test`: **100 pruebas aprobadas en 8 archivos**.

## Limitaciones pendientes

- La lista de cooperativas es una configuración estática temporal hasta disponer de un endpoint para obtenerla.
- La API no permite conocer el total de productos ni confirmar si existe una página siguiente; se habilita el avance cuando la página actual trae los 20 resultados completos.
- La presentación y el flujo se comprobaron con pruebas automatizadas y build; además se realizó una visualización puntual en navegador. Queda pendiente una batería manual completa de navegación, dispositivos móviles y recuperación de conexión.
- No se implementan caché, reintentos automáticos ni persistencia del catálogo.
- La conversión de precio a `number` corresponde al DTO de visualización; no debe reutilizarse para cálculos financieros que requieran aritmética decimal exacta.