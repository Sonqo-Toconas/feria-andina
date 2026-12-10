import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Producto } from "../catalogo/tipos";

export interface ItemCarrito extends Producto {
  cantidad: number;
}

export interface EstadoCarrito {
  items: ItemCarrito[];
}

const estadoInicial: EstadoCarrito = { items: [] };

const carritoSlice = createSlice({
  name: "carrito",
  initialState: estadoInicial,
  reducers: {
    agregarProducto(state, action: PayloadAction<Producto>) {
      const item = state.items.find(({ id }) => id === action.payload.id);
      if (item) {
        if (item.cantidad < action.payload.stock) item.cantidad += 1;
        item.precio = action.payload.precio;
        item.stock = action.payload.stock;
        return;
      }
      if (action.payload.stock > 0) state.items.push({ ...action.payload, cantidad: 1 });
    },
    cambiarCantidad(state, action: PayloadAction<{ productoId: number; cantidad: number }>) {
      const item = state.items.find(({ id }) => id === action.payload.productoId);
      if (!item) return;
      if (action.payload.cantidad <= 0) {
        state.items = state.items.filter(({ id }) => id !== action.payload.productoId);
        return;
      }
      item.cantidad = Math.min(Math.floor(action.payload.cantidad), item.stock);
      if (item.cantidad === 0) {
        state.items = state.items.filter(({ id }) => id !== action.payload.productoId);
      }
    },
    quitarProducto(state, action: PayloadAction<number>) {
      state.items = state.items.filter(({ id }) => id !== action.payload);
    },
    vaciarCarrito() {
      return estadoInicial;
    },
  },
});

export const { agregarProducto, cambiarCantidad, quitarProducto, vaciarCarrito } = carritoSlice.actions;
export const carritoReducer = carritoSlice.reducer;