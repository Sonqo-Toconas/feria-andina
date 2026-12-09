import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { crearApp } from "../src/app.js";
import type { ServicioPedidos } from "../src/servicios/pedidos.servicio.js";
import type { IdentidadAutenticada, PedidoConfirmadoDto } from "../src/tipos/pedidos.js";
import type { RepositorioProductos } from "../src/tipos/productos.js";

const repositorioProductos: RepositorioProductos = {
  existeCooperativa: async () => true,
  listarActivos: async () => [
    { id: 2, nombre: "Manta", precio: "62000.00", stock: 3 },
  ],
};

const identidadComprador: IdentidadAutenticada = {
  usuarioId: 31,
  rol: "comprador",
};

const pedidoConfirmado: PedidoConfirmadoDto = {
  id: 101,
  compradorId: 31,
  cooperativaId: 4,
  estado: "recibido",
  confirmadoEn: "2026-12-09T12:00:00.000Z",
  preparadoEn: null,
  entregadoEn: null,
  moneda: "ARS",
  lineas: [{
    productoId: 2,
    cantidad: 2,
    precioUnitario: "62000.00",
    subtotal: "124000.00",
  }],
  total: "124000.00",
};

const bodyValido = {
  productos: [{ productoId: 2, cantidad: 2 }],
};

afterEach(() => {
  vi.restoreAllMocks();
});

function crearDependencias(
  identidad: IdentidadAutenticada | null,
  confirmarCarrito: ServicioPedidos["confirmarCarrito"] = async () => ({ pedidos: [] }),
) {
  const confirmarCarritoDoble = vi.fn(confirmarCarrito);
  return {
    dependencias: {
      resolverIdentidad: () => identidad,
      servicioPedidos: { confirmarCarrito: confirmarCarritoDoble },
    },
    confirmarCarritoDoble,
  };
}

function respuestaError(codigo: string, mensaje: string) {
  return { error: { code: codigo, message: mensaje, details: [] } };
}

function exigirEvento(
  advertencia: ReturnType<typeof vi.spyOn>,
  eventoEsperado: string,
  estadoEsperado: number,
): void {
  expect(advertencia).toHaveBeenCalledOnce();
  const argumentos = advertencia.mock.calls.flat();
  expect(argumentos).toHaveLength(1);
  expect(typeof argumentos[0]).toBe("string");

  const evento = JSON.parse(argumentos[0] as string) as Record<string, unknown>;
  expect(evento).toEqual({
    evento: eventoEsperado,
    metodo: "POST",
    ruta: "/api/pedidos",
    estado: estadoEsperado,
    fecha: expect.any(String),
  });
  expect(new Date(evento.fecha as string).toISOString()).toBe(evento.fecha);
}

describe("registros de seguridad de POST /api/pedidos", () => {
  it("SEG01: registra exactamente un evento cuando falta la identidad", async () => {
    const advertencia = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { dependencias, confirmarCarritoDoble } = crearDependencias(null);

    const respuesta = await request(crearApp(repositorioProductos, dependencias))
      .post("/api/pedidos")
      .send(bodyValido);

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual(respuestaError(
      "NO_AUTENTICADO",
      "Se requiere autenticación.",
    ));
    expect(confirmarCarritoDoble).not.toHaveBeenCalled();
    exigirEvento(advertencia, "ACCESO_NO_AUTENTICADO", 401);
  });

  it("SEG02: registra exactamente un evento para un rol cooperativa", async () => {
    const advertencia = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { dependencias, confirmarCarritoDoble } = crearDependencias({
      usuarioId: 4,
      rol: "cooperativa",
    });

    const respuesta = await request(crearApp(repositorioProductos, dependencias))
      .post("/api/pedidos")
      .send(bodyValido);

    expect(respuesta.status).toBe(403);
    expect(respuesta.body).toEqual(respuestaError(
      "ROL_NO_AUTORIZADO",
      "No tienes permiso para realizar esta operación.",
    ));
    expect(confirmarCarritoDoble).not.toHaveBeenCalled();
    exigirEvento(advertencia, "ACCESO_NO_AUTORIZADO", 403);
  });

  it("SEG03: no incluye marcadores sensibles en el evento de rechazo", async () => {
    const advertencia = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { dependencias, confirmarCarritoDoble } = crearDependencias(null);
    const marcadorAutorizacion = "SINTETICO_AUTH_HEADER_7F31";
    const marcadorCookie = "SINTETICO_COOKIE_2A84";
    const marcadorBody = "SINTETICO_BODY_9C16";

    const respuesta = await request(crearApp(repositorioProductos, dependencias))
      .post("/api/pedidos")
      .set("Authorization", `Bearer ${marcadorAutorizacion}`)
      .set("Cookie", `sesion=${marcadorCookie}`)
      .send({ marcador: marcadorBody });

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual(respuestaError(
      "NO_AUTENTICADO",
      "Se requiere autenticación.",
    ));
    expect(confirmarCarritoDoble).not.toHaveBeenCalled();
    exigirEvento(advertencia, "ACCESO_NO_AUTENTICADO", 401);

    const argumentosRegistrados = JSON.stringify(advertencia.mock.calls);
    for (const marcador of [marcadorAutorizacion, marcadorCookie, marcadorBody]) {
      expect(argumentosRegistrados).not.toContain(marcador);
    }
  });

  it("SEG04: permite una solicitud autorizada sin emitir rechazo de acceso", async () => {
    const advertencia = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const confirmarCarrito: ServicioPedidos["confirmarCarrito"] = async () => ({
      pedidos: [pedidoConfirmado],
    });
    const { dependencias, confirmarCarritoDoble } = crearDependencias(
      identidadComprador,
      confirmarCarrito,
    );

    const respuesta = await request(crearApp(repositorioProductos, dependencias))
      .post("/api/pedidos")
      .send(bodyValido);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toEqual({ data: { pedidos: [pedidoConfirmado] } });
    expect(confirmarCarritoDoble).toHaveBeenCalledOnce();
    expect(confirmarCarritoDoble).toHaveBeenCalledWith(identidadComprador, bodyValido);
    expect(advertencia).not.toHaveBeenCalled();
  });
});