import { configureStore } from "@reduxjs/toolkit";
import type { EstadoCatalogo } from "../catalogo/tipos";
import { catalogoReducer } from "../catalogo/catalogoSlice";
import type { EstadoCarrito } from "../carrito/carritoSlice";
import { carritoReducer } from "../carrito/carritoSlice";

const reductores = {
  catalogo: catalogoReducer,
  carrito: carritoReducer,
};

export const crearStore = (preloadedState?: { catalogo: EstadoCatalogo; carrito?: EstadoCarrito }) =>
  configureStore({
    reducer: reductores,
    ...(preloadedState
      ? {
          preloadedState: {
            catalogo: preloadedState.catalogo,
            carrito: preloadedState.carrito ?? { items: [] },
          },
        }
      : {}),
  });

export const store = crearStore();

export type AppStore = ReturnType<typeof crearStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];