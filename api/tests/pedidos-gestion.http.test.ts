import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.js";
import { ErrorGestionPedido } from "../src/servicios/pedidos-gestion.servicio.js";
import type { ResolverIdentidadAutenticada } from "../src/middleware/pedidos.middleware.js";
import type { ServicioGestionPedidos } from "../src/tipos/pedidos-gestion.js";
import type { RepositorioProductos } from "../src/tipos/productos.js";

const repositorioProductos: RepositorioProductos = {
  existeCooperativa: async () => true,
  listarActivos: async () => [],
};

const pedido = {
  id: 45,
  compradorId: 31,
  cooperativaId: 77,
  estado: "preparado" as const,
  confirmadoEn: "2026-12-09T12:00:00.000Z",
  preparadoEn: "2026-12-09T12:10:00.000Z",
  entregadoEn: null,
  moneda: "ARS" as const,
  lineas: [{
    productoId: 8,
    nombre: "Vasija",
    cantidad: 2,
    precioUnitario: "28500.00",
    subtotal: "57000.00",
  }],
  total: "57000.00",
};

function crearAppPedidosGestion(
  identidad: { usuarioId: number; rol: "comprador" | "cooperativa" } | null,
) {
  const servicio: ServicioGestionPedidos = {
    listarPedidos: vi.fn(async () => [pedido]),
    obtenerPedido: vi.fn(async () => pedido),
    actualizarEstado: vi.fn(async () => pedido),
  };
  const resolverIdentidad: ResolverIdentidadAutenticada = () => identidad;
  return {
    app: crearApp(repositorioProductos, {
      servicioPedidos: { confirmarCarrito: async () => ({ pedidos: [] }) },
      resolverIdentidad,
      servicioGestionPedidos: servicio,
    }),
    servicio,
  };
}

describe("gestión HTTP de pedidos", () => {
  it("lista los pedidos de la identidad resuelta por sesión", async () => {
    const { app, servicio } = crearAppPedidosGestion({ usuarioId: 31, rol: "comprador" });
    const respuesta = await request(app).get("/api/pedidos");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.data.pedidos).toEqual([pedido]);
    expect(servicio.listarPedidos).toHaveBeenCalledWith({ usuarioId: 31, rol: "comprador" });
  });

  it("no permite a compradores avanzar estados y conserva 404 para pedidos ajenos", async () => {
    const comprador = crearAppPedidosGestion({ usuarioId: 31, rol: "comprador" });
    const cooperativa = crearAppPedidosGestion({ usuarioId: 77, rol: "cooperativa" });
    vi.mocked(cooperativa.servicio.actualizarEstado).mockRejectedValueOnce(new ErrorGestionPedido(404));

    const sinRol = await request(comprador.app)
      .patch("/api/pedidos/45/estado")
      .send({ estado: "preparado" });
    const ajeno = await request(cooperativa.app)
      .patch("/api/pedidos/45/estado")
      .send({ estado: "preparado" });

    expect(sinRol.status).toBe(403);
    expect(comprador.servicio.actualizarEstado).not.toHaveBeenCalled();
    expect(ajeno.status).toBe(404);
  });

  it("rechaza acceso anónimo al historial", async () => {
    const { app } = crearAppPedidosGestion(null);
    expect((await request(app).get("/api/pedidos")).status).toBe(401);
  });
});