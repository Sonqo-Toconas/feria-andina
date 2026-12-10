import { describe, expect, it } from "vitest";
import {
  agregarProducto,
  cambiarCantidad,
  carritoReducer,
  quitarProducto,
  vaciarCarrito,
} from "./carritoSlice";

const producto = { id: 4, nombre: "Vasija", precio: 1250.5, stock: 2 };

describe("carrito Redux", () => {
  it("agrega productos y limita cantidades al stock disponible", () => {
    let estado = carritoReducer(undefined, agregarProducto(producto));
    estado = carritoReducer(estado, agregarProducto(producto));
    estado = carritoReducer(estado, agregarProducto(producto));

    expect(estado.items).toEqual([{ ...producto, cantidad: 2 }]);
  });

  it("actualiza cantidades, elimina y vacía el carrito", () => {
    let estado = carritoReducer(undefined, agregarProducto(producto));
    estado = carritoReducer(estado, cambiarCantidad({ productoId: 4, cantidad: 2 }));
    expect(estado.items[0]?.cantidad).toBe(2);
    estado = carritoReducer(estado, quitarProducto(4));
    expect(estado.items).toEqual([]);
    estado = carritoReducer(estado, agregarProducto(producto));
    expect(carritoReducer(estado, vaciarCarrito()).items).toEqual([]);
  });

  it("no agrega un producto sin stock y quita cantidades que quedan en cero", () => {
    expect(carritoReducer(undefined, agregarProducto({ ...producto, stock: 0 })).items).toEqual([]);
    const estado = carritoReducer(
      carritoReducer(undefined, agregarProducto(producto)),
      cambiarCantidad({ productoId: 4, cantidad: 0 }),
    );
    expect(estado.items).toEqual([]);
  });
});