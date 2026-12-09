# Frontend inicial — Feria Andina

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
| `web/src/App.tsx` | Vista semántica inicial del proyecto y del catálogo pendiente. |
| `web/src/App.module.css` | Estilos encapsulados de la vista inicial y adaptación de pantalla. |
| `web/src/estilos/global.css` | Variables generales, normalización, tipografía, `body` y foco visible. |
| `web/src/App.test.tsx` | Pruebas accesibles del renderizado de la vista inicial. |
| `web/src/app/store.ts` | Configuración del store, instancia global y fábrica de stores independientes. |
| `web/src/app/hooks.ts` | Hooks tipados `useAppDispatch` y `useAppSelector`. |
| `web/src/app/store.test.ts` | Pruebas del store, independencia entre instancias, hooks y store global. |
| `web/src/catalogo/tipos.ts` | Tipos del catálogo. |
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
- `npm.cmd test`: aprobó **70 pruebas en 6 archivos**.

## Funcionalidades pendientes

- Incorporar la visualización e interacción del catálogo real.
- El cliente consulta el endpoint existente, pero la interfaz todavía no muestra productos ni ofrece controles visuales de cooperativa o paginación.
