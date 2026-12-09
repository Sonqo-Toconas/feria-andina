import { describe, expect, it } from "vitest";
import {
  centavosAStringDecimal,
  multiplicarCentavosPorCantidad,
  precioDecimalACentavos,
  sumarCentavos,
} from "../src/utilidades/importes.js";

describe("importes exactos", () => {
  it("convierte precio cero", () => {
    expect(precioDecimalACentavos("0")).toBe(0n);
  });

  it("convierte decimales exactos", () => {
    expect(precioDecimalACentavos("12.34")).toBe(1234n);
    expect(precioDecimalACentavos("12.3")).toBe(1230n);
    expect(precioDecimalACentavos("9999999999.99")).toBe(999999999999n);
  });

  it("rechaza formatos incompatibles", () => {
    for (const precio of ["-1.00", "NaN", "Infinity", "1e3", "1.234", "10000000000.00", ".50", "1,"]) {
      expect(() => precioDecimalACentavos(precio)).toThrow();
    }
  });

  it("multiplica y suma sin perder precisión", () => {
    const subtotal = multiplicarCentavosPorCantidad(1234n, 2_147_483_647);
    expect(subtotal).toBe(2649994820398n);
    expect(sumarCentavos([subtotal, 1n])).toBe(2649994820399n);
  });

  it("rechaza cantidades fuera del rango INTEGER", () => {
    for (const cantidad of [0, -1, 1.5, NaN, Infinity, -Infinity, 2_147_483_648]) {
      expect(() => multiplicarCentavosPorCantidad(100n, cantidad)).toThrow();
    }
  });

  it("multiplica el precio máximo por la cantidad máxima con resultado exacto", () => {
    const subtotal = multiplicarCentavosPorCantidad(999_999_999_999n, 2_147_483_647);
    expect(subtotal).toBe(2_147_483_646_997_852_516_353n);
    expect(centavosAStringDecimal(subtotal)).toBe("21474836469978525163.53");
  });

  it("deriva importes superiores a Number.MAX_SAFE_INTEGER", () => {
    const total = sumarCentavos([9_007_199_254_740_993n]);
    expect(centavosAStringDecimal(total)).toBe("90071992547409.93");
  });

  it("formatea siempre dos dígitos", () => {
    expect(centavosAStringDecimal(0n)).toBe("0.00");
    expect(centavosAStringDecimal(1234n)).toBe("12.34");
  });
});
