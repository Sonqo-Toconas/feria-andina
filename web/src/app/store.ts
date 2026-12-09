import { configureStore } from "@reduxjs/toolkit";
import type { EstadoCatalogo } from "../catalogo/tipos";
import { catalogoReducer } from "../catalogo/catalogoSlice";

const reductores = {
  catalogo: catalogoReducer,
};

export const crearStore = (preloadedState?: { catalogo: EstadoCatalogo }) =>
  configureStore({
    reducer: reductores,
    ...(preloadedState ? { preloadedState } : {}),
  });

export const store = crearStore();

export type AppStore = ReturnType<typeof crearStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];