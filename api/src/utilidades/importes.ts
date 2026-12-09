const MAXIMO_CENTAVOS_NUMERIC_12_2 = 999_999_999_999n;
const MAXIMA_CANTIDAD_INTEGER = 2_147_483_647;

export function precioDecimalACentavos(precio: string): bigint {
  if (typeof precio !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(precio)) {
    throw new Error("Precio decimal inválido");
  }

  const [parteEntera, parteDecimal = ""] = precio.split(".");
  if (parteEntera.length > 10) {
    throw new Error("Precio decimal fuera de NUMERIC(12,2)");
  }

  const centavos = BigInt(parteEntera) * 100n
    + BigInt(parteDecimal.padEnd(2, "0"));

  if (centavos > MAXIMO_CENTAVOS_NUMERIC_12_2) {
    throw new Error("Precio decimal fuera de NUMERIC(12,2)");
  }

  return centavos;
}

export function multiplicarCentavosPorCantidad(centavos: bigint, cantidad: number): bigint {
  if (
    !Number.isInteger(cantidad)
    || !Number.isFinite(cantidad)
    || cantidad < 1
    || cantidad > MAXIMA_CANTIDAD_INTEGER
  ) {
    throw new Error("Cantidad inválida para multiplicar importes");
  }
  if (centavos < 0n) {
    throw new Error("Centavos negativos");
  }
  return centavos * BigInt(cantidad);
}

export function sumarCentavos(subtotales: readonly bigint[]): bigint {
  let total = 0n;
  for (const subtotal of subtotales) {
    if (subtotal < 0n) {
      throw new Error("Subtotal negativo");
    }
    total += subtotal;
  }
  return total;
}

export function centavosAStringDecimal(centavos: bigint): string {
  if (centavos < 0n) {
    throw new Error("Centavos negativos");
  }

  const entero = centavos / 100n;
  const decimal = (centavos % 100n).toString().padStart(2, "0");
  return `${entero}.${decimal}`;
}
