import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.js";
import type { ResolverIdentidadAutenticada } from "../src/middleware/pedidos.middleware.js";
import type { ServicioGestionProductos } from "../src/tipos/productos-gestion.js";
import type { RepositorioProductos } from "../src/tipos/productos.js";

const repositorioProductos: RepositorioProductos = {
  existeCooperativa: async () => true,
  listarActivos: async () => [],
};

const producto = {
  id: 8,
  nombre: "Vasija",
  descripcion: "Cerámica local",
  precio: "28500.00",
  stock: 3,
  activo: true,
};

function crearAppGestion(identidad: { usuarioId: number; rol: "cooperativa" | "comprador" } | null) {
  const servicio: ServicioGestionProductos = {
    listarPropios: vi.fn(async () => [producto]),
    crear: vi.fn(async () => producto),
    actualizar: vi.fn(async () => producto),
    desactivar: vi.fn(async () => true),
  };
  const resolverIdentidad: ResolverIdentidadAutenticada = () => identidad;
  const app = crearApp(repositorioProductos, undefined, undefined, {
    servicio,
    resolverIdentidad,
  });
  return { app, servicio };
}

describe("gestión de productos", () => {
  it("crea productos usando la cooperativa autenticada, no la del body", async () => {
    const { app, servicio } = crearAppGestion({ usuarioId: 77, rol: "cooperativa" });
    const respuesta = await request(app)
      .post("/api/productos")
      .send({ nombre: "Vasija", descripcion: "Cerámica local", precio: "28500.00", stock: 3 });

    expect(respuesta.status).toBe(201);
    expect(servicio.crear).toHaveBeenCalledWith(77, {
      nombre: "Vasija",
      descripcion: "Cerámica local",
      precio: "28500.00",
      stock: 3,
    });
  });

  it("rechaza acceso anónimo y de comprador", async () => {
    const anonimo = crearAppGestion(null);
    const comprador = crearAppGestion({ usuarioId: 31, rol: "comprador" });

    expect((await request(anonimo.app).get("/api/productos/propios")).status).toBe(401);
    expect((await request(comprador.app).get("/api/productos/propios")).status).toBe(403);
  });

  it("oculta productos ajenos e informa stock inválido", async () => {
    const { app, servicio } = crearAppGestion({ usuarioId: 77, rol: "cooperativa" });
    vi.mocked(servicio.actualizar).mockResolvedValueOnce(null);
    vi.mocked(servicio.crear).mockRejectedValueOnce(new Error("PRODUCTO_INVALIDO"));

    const ajeno = await request(app).patch("/api/productos/9").send({ nombre: "Ajeno" });
    const stockNegativo = await request(app)
      .post("/api/productos")
      .send({ nombre: "Vasija", precio: "100.00", stock: -1 });

    expect(ajeno.status).toBe(404);
    expect(stockNegativo.status).toBe(400);
  });
});