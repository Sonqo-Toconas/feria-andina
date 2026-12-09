# Frontend inicial — Feria Andina

## Stack tecnológico

- React y React DOM para la interfaz.
- TypeScript en modo estricto.
- Vite con el plugin oficial de React.
- CSS puro y CSS Modules.
- Vitest y React Testing Library para pruebas.
- jsdom únicamente para las pruebas que renderizan componentes.

Las dependencias ya registradas en `web/package.json` se reutilizan; esta etapa no incorpora paquetes.

## Estructura inicial

| Archivo | Responsabilidad |
|---|---|
| `web/index.html` | Documento HTML en español de Argentina y elemento raíz de React. |
| `web/vite.config.ts` | Plugin React, servidor local y proxy de desarrollo para `/api`. |
| `web/src/main.tsx` | Punto de entrada, estilos globales, `StrictMode` y montaje de React. |
| `web/src/App.tsx` | Vista semántica inicial del proyecto y del catálogo pendiente. |
| `web/src/App.module.css` | Estilos encapsulados de la vista inicial y adaptación de pantalla. |
| `web/src/estilos/global.css` | Variables generales, normalización, tipografía, `body` y foco visible. |
| `web/src/App.test.tsx` | Pruebas accesibles del renderizado de la vista inicial. |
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

## Verificaciones

Ejecutadas desde `web/`:

- `npm.cmd run typecheck`: finalizó correctamente, sin errores de TypeScript.
- `npm.cmd run build`: finalizó correctamente; Vite generó la compilación de producción.
- `npm.cmd test`: aprobó **21 pruebas en 3 archivos**, incluidas las **18 pruebas existentes del carrito** y las 3 pruebas nuevas de `App`.

## Funcionalidades pendientes

- Implementar Redux Toolkit y el estado compartido en una etapa posterior.
- Integrar el catálogo real con `GET /api/productos` posteriormente.
- Todavía no se implementan solicitudes HTTP, resultados de catálogo, cooperativas ni productos de ejemplo.