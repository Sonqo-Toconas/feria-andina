# Frontend — Feria Andina

## Stack tecnológico

- React y React DOM para la interfaz.
- Redux Toolkit para el estado global y React Redux para conectar React con el store.
- TypeScript en modo estricto.
- Vite con el plugin oficial de React.
- CSS puro y CSS Modules.
- Vitest y React Testing Library para pruebas.
- jsdom únicamente para las pruebas que renderizan componentes.

Las dependencias ya registradas en `web/package.json` se reutilizan; esta etapa no incorpora paquetes.

## Estructura definitiva

| Archivo | Responsabilidad |
|---|---|
| `web/index.html` | Documento HTML en español de Argentina y elemento raíz de React. |
| `web/vite.config.ts` | Plugin React, servidor local y proxy de desarrollo para `/api`. |
| `web/src/main.tsx` | Punto de entrada, estilos globales, `StrictMode`, `Provider` de Redux y montaje de React. |
| `web/src/App.tsx` | Vista semántica del proyecto y del catálogo de productos. |
| `web/src/App.module.css` | Estilos encapsulados de la vista principal y adaptación de pantalla. |
| `web/src/estilos/global.css` | Variables generales, normalización, tipografía, `body` y foco visible. |
| `web/src/App.test.tsx` | Pruebas accesibles del renderizado de la aplicación. |
| `web/src/app/store.ts` | Configuración del store, instancia global y fábrica de stores independientes. |
| `web/src/app/hooks.ts` | Hooks tipados `useAppDispatch` y `useAppSelector`. |
| `web/src/app/store.test.ts` | Pruebas del store, independencia entre instancias, hooks y store global. |
| `web/src/catalogo/tipos.ts` | Tipos del catálogo. |
| `web/src/catalogo/cooperativasDemo.ts` | Opciones temporales de cooperativas para la demostración, con IDs 1 y 2. |
| `web/src/catalogo/componentes/Catalogo.tsx` | Selector, consulta Redux, estados, productos y paginación del catálogo. |
| `web/src/catalogo/componentes/Catalogo.module.css` | Cuadrícula adaptable y estilos encapsulados de controles y estados. |
| `web/src/catalogo/componentes/Catalogo.test.tsx` | Pruebas del catálogo con stores independientes, fetch simulado y promesas controladas. |
| `web/src/catalogo/componentes/TarjetaProducto.tsx` | Componente presentacional reutilizable para mostrar un producto. |
| `web/src/catalogo/componentes/TarjetaProducto.module.css` | Estilos encapsulados de la tarjeta de producto. |
| `web/src/catalogo/componentes/TarjetaProducto.test.tsx` | Pruebas de renderizado, disponibilidad, precio y actualización de props. |
| `web/src/catalogo/productosApi.ts` | Cliente HTTP, validación de parámetros y respuestas, y traducción de errores. |
| `web/src/catalogo/productosApi.test.ts` | Pruebas del cliente HTTP, validaciones y cancelación de solicitudes. |
| `web/src/catalogo/catalogoSlice.ts` | Estado inicial, thunk asíncrono y reducers para carga, éxito, error y reinicio. |
| `web/src/catalogo/catalogoSlice.test.ts` | Pruebas del slice y de solicitudes concurrentes con stores independientes. |
| `web/src/carrito/` | Lógica y pruebas preexistentes del cálculo del carrito, sin cambios en esta etapa. |

## Comandos

Ejecutar desde `web/`:

```sh
npm.cmd run dev
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
npm.cmd run test:watch
npm.cmd run preview
```

`build` primero comprueba los tipos y después genera la compilación de Vite. `preview` sirve localmente una compilación existente.

## Proxy de desarrollo

El servidor Vite escucha en el puerto `5173` y falla si el puerto está ocupado. Las solicitudes cuyo path comienza con `/api` se reenvían durante el desarrollo a `http://127.0.0.1:3001`, conservando el prefijo. El backend debe ejecutarse por separado.

Este proxy es una facilidad del servidor de desarrollo de Vite; no es una configuración de producción ni define el enrutamiento del despliegue.

## Estilos

`global.css` contiene únicamente los valores y reglas compartidos de base: tipografía, variables generales, normalización, `body` y foco visible. `App.module.css` contiene los estilos propios de `App`, cuyas clases quedan encapsuladas por CSS Modules.

## Tarjeta de producto

`web/src/catalogo/componentes/TarjetaProducto.tsx` exporta el componente funcional `TarjetaProducto`. Es presentacional: recibe `producto` mediante la interfaz `TarjetaProductoProps`, cuyo tipo es el `Producto` existente en `web/src/catalogo/tipos.ts`. No utiliza Redux ni modifica el objeto recibido.

La tarjeta presenta el nombre completo del producto, el precio y la disponibilidad. El precio se formatea con `Intl.NumberFormat` para `es-AR`, moneda `ARS` y exactamente dos decimales (por ejemplo, `$ 48.500,00`). Este formato es únicamente para visualización; no se utiliza para cálculos financieros. Un precio cero se muestra si hay stock. Con stock cero se presenta “Sin stock” y se omite el precio; con stock positivo se informa la cantidad, usando “unidad disponible” para uno y “unidades disponibles” para las demás cantidades.

El marcado usa un elemento `article` y un encabezado `h3` para el nombre. La disponibilidad se expresa con texto, además de una diferenciación visual, por lo que no depende únicamente del color. Los nombres largos pueden ajustarse sin truncarse. Los estilos están aislados en `TarjetaProducto.module.css` y reutilizan las variables globales de superficie y borde cuando están disponibles, con acentos tierra y terracota para distinguir disponibilidad.

Ejemplo de uso desde un componente que ya dispone de un `Producto`:

```tsx
import TarjetaProducto from "./catalogo/componentes/TarjetaProducto";

<TarjetaProducto producto={producto} />
```

`Catalogo` utiliza la tarjeta para representar los productos recibidos de la API; cada artículo se identifica con `producto.id` como clave estable.

`TarjetaProducto.test.tsx` cubre el nombre y la semántica `article`/`h3`, formato ARS, stock plural y singular, stock cero y ausencia de precio, precio cero disponible, nombre largo y actualización de props mediante `rerender`. Las aserciones monetarias contemplan espacios no separables y comparan importes esperados explícitos.

## Catálogo visual

`App.tsx` expone una única sección accesible, etiquetada por el encabezado `h2` “Catálogo de productos”. `Catalogo` contiene el selector y los resultados sin crear una segunda región con el mismo nombre; las tarjetas conservan sus encabezados `h3`.

`web/src/catalogo/componentes/Catalogo.tsx` recibe `cooperativas` mediante props; no incorpora productos ficticios ni realiza `fetch` directamente. `cooperativasDemo.ts` contiene temporalmente Cooperativa Textil Puna Clara (ID 1) y Cooperativa Artesanal Quebrada Viva (ID 2), según los identificadores confirmados para la demostración. Esta configuración no representa datos dinámicos del servidor; si las opciones llegan posteriormente, el componente selecciona la primera disponible y consulta desde página 1.

El componente mantiene localmente cooperativa seleccionada, página y contador de reintentos; productos, estado y error permanecen en Redux. Un efecto despacha `cargarProductos` ante cambios en los IDs de la consulta o al reintentar, evitando repetirla si cambia la referencia de las opciones sin cambiar sus IDs. Su cleanup ejecuta `abort()` sobre la promesa del thunk. Cada resultado solo se muestra si sus IDs de cooperativa y página coinciden con la selección vigente; mientras una cooperativa válida espera su primera respuesta, se presenta el estado de carga. El `requestId` del slice conserva además la protección ante respuestas fuera de orden. El patrón funciona en `StrictMode`: una repetición del efecto aborta su solicitud anterior y no impide despachar la siguiente.

Los estados de carga y error usan `role="status"` y `role="alert"`, respectivamente. Los resultados vacíos se comunican como estado informativo. El selector tiene una etiqueta visible, la navegación usa botones nativos y el foco visible global se conserva. La cuadrícula CSS pasa de una columna en móvil a dos, tres y cuatro columnas según el ancho; no requiere dependencias ni recursos externos.

La paginación habilita Siguiente únicamente tras una respuesta vigente de exactamente 20 productos, y limita la página al máximo entero aceptado por la API. Anterior se desactiva en página 1 y ambos controles durante carga. Una página vacía no bloquea el regreso. El contrato HTTP actual no devuelve total de productos ni `hasNextPage`; por ello, el componente no inventa cantidades totales y usa el tamaño de página como única señal para habilitar el avance.

## Estado global

`web/src/app/store.ts` configura Redux Toolkit con `configureStore` y registra el reducer del catálogo bajo `state.catalogo`. Se conservan los middlewares predeterminados y las comprobaciones de serialización e inmutabilidad.

El estado inicial del catálogo en `web/src/catalogo/catalogoSlice.ts` es:

| Propiedad | Valor inicial |
|---|---|
| `productos` | `[]` |
| `estado` | `"inicial"` |
| `error` | `null` |
| `cooperativaId` | `null` |
| `pagina` | `1` |
| `solicitudActivaId` | `null` |

`Producto`, `EstadoCarga`, `ParametrosCatalogo` y `EstadoCatalogo` se definen en el frontend, sin importar tipos del backend. El slice expone `reiniciarCatalogo` y el thunk `cargarProductos`, creado con `createAsyncThunk`. Este consulta `GET /api/productos` a través de `obtenerProductos` y representa los estados de carga, éxito y error.

`crearStore` crea instancias independientes y admite un estado inicial opcional para preparar escenarios de prueba. `store` es la instancia compartida por la aplicación. `RootState` se infiere de `store.getState` y `AppDispatch`, de `store.dispatch`; ambos tipos derivan de la configuración real y no duplican manualmente el estado global.

En `web/src/main.tsx`, `Provider` entrega `store` a toda la aplicación dentro de `StrictMode`. `web/src/app/hooks.ts` exporta `useAppDispatch` y `useAppSelector`, tipados con `useDispatch.withTypes` y `useSelector.withTypes` de React Redux.

El estado se lee con `useAppSelector`. Las acciones se despachan desde manejadores de eventos o efectos; no se despachan durante el renderizado:

```tsx
const estado = useAppSelector((state) => state.catalogo.estado);
const dispatch = useAppDispatch();

const cargarCatalogo = (cooperativaId: number) => {
	void dispatch(cargarProductos({ cooperativaId }));
};

return <button onClick={() => cargarCatalogo(7)}>Cargar catálogo</button>;
```

Las pruebas crean stores propios con `crearStore`; el escenario de reinicio parte de un estado no inicial mediante `preloadedState`. Las suites del catálogo usan `fetch` simulado y promesas controladas: no realizan solicitudes HTTP reales. Cubren validación de parámetros y payload, errores HTTP/red/JSON, señal y cancelación, recuperación del error, limpieza de resultados anteriores, stock cero, carreras entre solicitudes y reinicio durante una solicitud. La prueba de protección del reducer aislado se conserva. La guía detallada es [docs/catalogo-redux.md](catalogo-redux.md).

La estructura Redux quedó normalizada exclusivamente bajo `web/src/`. Se verificó que los cuatro archivos de código paralelos en `web/app/` y `web/catalogo/` estaban vacíos. La prueba que solo existía en `web/app/store.test.ts` se integró aquí antes de eliminar el archivo paralelo; no se descartó cobertura útil.

## Verificaciones

Ejecutadas desde `web/`:

- `npm.cmd run typecheck`: finalizó correctamente, sin errores de TypeScript.
- `npm.cmd run build`: finalizó correctamente; Vite generó la compilación de producción.
- `npm.cmd test -- src/catalogo/componentes/Catalogo.test.tsx`: aprobó **20 pruebas en 1 archivo**.
- `npm.cmd test -- src/App.test.tsx`: aprobó **3 pruebas en 1 archivo**.
- `npm.cmd test`: aprobó **100 pruebas en 8 archivos**.

## Funcionalidades pendientes

- Completar una batería manual de navegación en navegador, diseño adaptable, foco visible y recuperación de conexión con el backend disponible. La visualización puntual mostró 20 productos de Puna Clara, precios ARS y productos agotados.
- Sustituir la configuración temporal de cooperativas cuando exista un endpoint aprobado para listarlas.
- Implementar autenticación, administración de productos y pedidos.
