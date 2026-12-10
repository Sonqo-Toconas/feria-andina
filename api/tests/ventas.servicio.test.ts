import { describe, expect, it, vi } from "vitest";
import { crearServicioVentas, ErrorConsultaVentas } from "../src/servicios/ventas.servicio.js";
import type { RepositorioVentas } from "../src/tipos/ventas.js";

describe("servicio de ventas", () => {
  it("agrega importes decimales históricos y unidades de ambas agrupaciones", async () => {
    const repositorio: RepositorioVentas = {
      listarPorProducto: vi.fn(async () => [
        { productoId: 1, nombre: "Tejido", unidades: "2", importe: "10.10" },
        { productoId: 2, nombre: "Cerámica", unidades: "1", importe: "5.05" },
      ]),
      listarPorMes: vi.fn(async () => [
        { mes: "2026-11-01", unidades: "1", importe: "5.05" },
        { mes: "2026-12-01", unidades: "2", importe: "10.10" },
      ]),
    };
    const servicio = crearServicioVentas(repositorio);

    await expect(servicio.obtenerResumen("2026-11-01", "2027-01-01", 77)).resolves.toMatchObject({
      unidadesVendidas: "3",
      importeTotal: "15.15",
    });
    expect(repositorio.listarPorProducto).toHaveBeenCalledWith("2026-11-01", "2027-01-01", 77);
    expect(repositorio.listarPorMes).toHaveBeenCalledWith("2026-11-01", "2027-01-01", 77);
  });

  it.each([
    ["fecha imposible", "2026-02-30", "2026-03-01"],
    ["rango invertido", "2027-01-01", "2026-12-01"],
    ["formato inválido", "01-12-2026", "2027-01-01"],
  ])("rechaza %s", async (_caso, desde, hasta) => {
    const repositorio: RepositorioVentas = {
      listarPorProducto: vi.fn(async () => []),
      listarPorMes: vi.fn(async () => []),
    };
    const servicio = crearServicioVentas(repositorio);

    await expect(servicio.obtenerResumen(desde, hasta, 77)).rejects.toBeInstanceOf(ErrorConsultaVentas);
    expect(repositorio.listarPorProducto).not.toHaveBeenCalled();
  });
});