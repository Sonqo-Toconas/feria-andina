import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.js";
import type { ResolverIdentidadAutenticada } from "../src/middleware/pedidos.middleware.js";
import type { ServicioVentas } from "../src/tipos/ventas.js";
import type { RepositorioProductos } from "../src/tipos/productos.js";

const repositorioProductos: RepositorioProductos = {
  existeCooperativa: async () => true,
  listarActivos: async () => [],
};

function crearAppVentas(identidad: { usuarioId: number; rol: "cooperativa" | "comprador" } | null) {
  const servicio: ServicioVentas = {
    obtenerResumen: vi.fn(async () => ({
      unidadesVendidas: "3",
      importeTotal: "25.20",
      productos: [{ productoId: 8, nombre: "Vasija", unidades: "3", importe: "25.20" }],
      meses: [{ mes: "2026-12-01", unidades: "3", importe: "25.20" }],
    })),
  };
  const resolverIdentidad: ResolverIdentidadAutenticada = () => identidad;
  return {
    app: crearApp(repositorioProductos, undefined, undefined, undefined, {
      servicio,
      resolverIdentidad,
    }),
    servicio,
  };
}

describe("GET /api/ventas", () => {
  it("limita el resumen a la cooperativa autenticada", async () => {
    const { app, servicio } = crearAppVentas({ usuarioId: 77, rol: "cooperativa" });
    const respuesta = await request(app).get("/api/ventas?desde=2026-12-01&hasta=2027-01-01");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.data.importeTotal).toBe("25.20");
    expect(servicio.obtenerResumen).toHaveBeenCalledWith("2026-12-01", "2027-01-01", 77);
  });

  it("rechaza solicitudes anónimas y compradores", async () => {
    const anonimo = crearAppVentas(null);
    const comprador = crearAppVentas({ usuarioId: 31, rol: "comprador" });

    expect((await request(anonimo.app).get("/api/ventas")).status).toBe(401);
    expect((await request(comprador.app).get("/api/ventas")).status).toBe(403);
  });
});