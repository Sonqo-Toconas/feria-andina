import { describe, expect, it } from "vitest";
import { esErrorNegocioPedido } from "../src/errores/pedidos.errores.js";
import { validarEntradaConfirmacion } from "../src/validaciones/pedidos.validacion.js";

function obtenerCodigo(datos: unknown): string | undefined {
  try {
    validarEntradaConfirmacion(datos);
  } catch (error) {
    if (esErrorNegocioPedido(error)) {
      return error.codigo;
    }
  }
  return undefined;
}

describe("validarEntradaConfirmacion", () => {
  it("acepta un carrito válido", () => {
    expect(validarEntradaConfirmacion({ productos: [{ productoId: 1, cantidad: 2 }] })).toEqual({
      productos: [{ productoId: 1, cantidad: 2 }],
    });
  });

  it("rechaza raíces, arrays vacíos y propiedades adicionales", () => {
    for (const dato of [null, [], {}, { productos: [] }, { productos: [{ productoId: 1, cantidad: 1 }], compradorId: 2 }]) {
      expect(obtenerCodigo(dato)).toBe("SOLICITUD_INVALIDA");
    }
  });

  it("rechaza productos heredados como sustituto de la propiedad raíz propia", () => {
    const raizHeredada = Object.create({
      productos: [{ productoId: 1, cantidad: 1 }],
    }) as object;
    expect(obtenerCodigo(raizHeredada)).toBe("SOLICITUD_INVALIDA");
  });

  it("rechaza elementos y propiedades inválidas", () => {
    for (const dato of [
      { productos: [null] },
      { productos: ["1"] },
      { productos: [{ productoId: 1 }] },
      { productos: [{ productoId: 1, cantidad: 1, precio: 20 }] },
      { productos: [Object.create({ productoId: 1, cantidad: 1 })] },
    ]) {
      expect(obtenerCodigo(dato)).toBe("SOLICITUD_INVALIDA");
    }
  });

  it("rechaza valores no enteros, no finitos y fuera de rango", () => {
    for (const valor of [0, -1, 1.5, NaN, Infinity, "1", true, null, 2_147_483_648]) {
      expect(obtenerCodigo({ productos: [{ productoId: valor, cantidad: 1 }] })).toBe("SOLICITUD_INVALIDA");
      expect(obtenerCodigo({ productos: [{ productoId: 1, cantidad: valor }] })).toBe("SOLICITUD_INVALIDA");
    }
  });

  it("rechaza productos repetidos", () => {
    expect(obtenerCodigo({ productos: [
      { productoId: 3, cantidad: 1 },
      { productoId: 3, cantidad: 2 },
    ] })).toBe("PRODUCTO_DUPLICADO");
  });

  it("rechaza más de cien productos distintos", () => {
    const productos = Array.from({ length: 101 }, (_, indice) => ({
      productoId: indice + 1,
      cantidad: 1,
    }));
    expect(obtenerCodigo({ productos })).toBe("SOLICITUD_INVALIDA");
  });

  it("acepta exactamente cien productos y el máximo INTEGER", () => {
    const productos = Array.from({ length: 100 }, (_, indice) => ({
      productoId: indice + 1,
      cantidad: 2_147_483_647,
    }));
    expect(validarEntradaConfirmacion({ productos }).productos).toHaveLength(100);
  });
});
