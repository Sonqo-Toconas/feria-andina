export type ItemCarrito = {
  precio: number;
  cantidad: number;
  descuento?: number;
};

export function calcularTotal(items: ItemCarrito[]): number {
  let total = 0;

  for (const item of items) {
    if (item.cantidad < 0) {
      throw new Error("Cantidad inválida");
    }

    const descuento = item.descuento ?? 0;
    total += item.precio * item.cantidad * (1 - descuento);
  }

  // Compensar pequeños errores de representación decimal.
  const tolerancia = Number.EPSILON * Math.max(1, Math.abs(total));

  return Math.round((total + tolerancia) * 100) / 100;
}