import { describe, expect, it } from "vitest";
import { calcularTotal } from "./calcularTotal";

describe("Comparativa independiente M1", () => {
  it("01 - Carrito vacío", () => {
    expect(calcularTotal([])).toBe(0);
  });

  it("02 - Producto sin descuento", () => {
    expect(calcularTotal([
      { precio: 100, cantidad: 2 }
    ])).toBe(200);
  });

  it("03 - Descuento parcial", () => {
    expect(calcularTotal([
      { precio: 100, cantidad: 2, descuento: 0.1 }
    ])).toBe(180);
  });

  it("04 - Descuento del 100 por ciento", () => {
    expect(calcularTotal([
      { precio: 100, cantidad: 2, descuento: 1 }
    ])).toBe(0);
  });

  it("05 - Descuento del 0 por ciento", () => {
    expect(calcularTotal([
      { precio: 100, cantidad: 2, descuento: 0 }
    ])).toBe(200);
  });

  it("06 - Cantidad cero", () => {
    expect(calcularTotal([
      { precio: 100, cantidad: 0 }
    ])).toBe(0);
  });

  it("07 - Cantidad negativa", () => {
    expect(() => calcularTotal([
      { precio: 100, cantidad: -1 }
    ])).toThrow(new Error("Cantidad inválida"));
  });

  it("08 - Cantidad negativa entre varios productos", () => {
    expect(() => calcularTotal([
      { precio: 100, cantidad: 2 },
      { precio: 50, cantidad: -1 },
      { precio: 25, cantidad: 3 }
    ])).toThrow(new Error("Cantidad inválida"));
  });

  it("09 - Múltiples productos", () => {
    expect(calcularTotal([
      { precio: 50, cantidad: 2 },
      { precio: 100, cantidad: 1, descuento: 0.4 }
    ])).toBe(160);
  });

  it("10 - Redondeo decimal", () => {
    expect(calcularTotal([
      { precio: 19.99, cantidad: 2, descuento: 0.15 }
    ])).toBe(33.98);
  });

  it("11 - Precisión de punto flotante", () => {
    expect(calcularTotal([
      { precio: 0.1, cantidad: 1 },
      { precio: 0.2, cantidad: 1 }
    ])).toBe(0.3);
  });

  it("12 - Redondeo después de sumar", () => {
    expect(calcularTotal([
      { precio: 0.004, cantidad: 1 },
      { precio: 0.004, cantidad: 1 }
    ])).toBe(0.01);
  });

  it("13 - Redondeo monetario de 1.005", () => {
    expect(calcularTotal([
      { precio: 1.005, cantidad: 1 }
    ])).toBe(1.01);
  });

  it("14 - Redondeo monetario de 10.075", () => {
    expect(calcularTotal([
      { precio: 10.075, cantidad: 1 }
    ])).toBe(10.08);
  });

  it("15 - Redondeo por debajo del punto medio", () => {
    expect(calcularTotal([
      { precio: 1.0049, cantidad: 1 }
    ])).toBe(1);
  });
});