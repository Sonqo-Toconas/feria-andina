export interface ItemCarrito {
  precio: number;
  cantidad: number;
  descuento?: number;
}

export function calcularTotal(items: ItemCarrito[]): number {
  if (items.some((item) => item.cantidad < 0)) {
    throw new Error("Cantidad inválida");
  }

  const total = items.reduce(
    (acumulado, item) =>
      acumulado + item.precio * item.cantidad * (1 - (item.descuento ?? 0)),
    0,
  );

  return Math.round(total * 100) / 100;
}