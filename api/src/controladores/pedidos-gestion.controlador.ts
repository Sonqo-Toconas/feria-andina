import type { RequestHandler } from "express";
import type { IdentidadAutenticada } from "../tipos/pedidos.js";
import type { ServicioGestionPedidos } from "../tipos/pedidos-gestion.js";
import { ErrorGestionPedido } from "../servicios/pedidos-gestion.servicio.js";

const MAXIMO_INTEGER = 2_147_483_647;

function leerId(valor: unknown): number | undefined {
  if (typeof valor !== "string" || !/^\d+$/.test(valor)) return undefined;
  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 && id <= MAXIMO_INTEGER ? id : undefined;
}

function identidad(respuesta: { locals: Record<string, unknown> }): IdentidadAutenticada {
  return respuesta.locals.identidadAutenticada as IdentidadAutenticada;
}

function responderError(error: unknown, respuesta: Parameters<RequestHandler>[1], siguiente: Parameters<RequestHandler>[2]): void {
  if (error instanceof ErrorGestionPedido) {
    respuesta.status(error.estado).json({
      error: error.estado === 400
        ? "La solicitud no tiene un formato válido."
        : error.estado === 404
          ? "No se encontró el pedido."
          : "La transición de estado no es válida.",
    });
    return;
  }
  siguiente(error);
}

export function crearControladorPedidosGestion(servicio: ServicioGestionPedidos) {
  const listar: RequestHandler = async (_solicitud, respuesta, siguiente) => {
    try {
      respuesta.status(200).json({ data: { pedidos: await servicio.listarPedidos(identidad(respuesta)) } });
    } catch (error) {
      responderError(error, respuesta, siguiente);
    }
  };

  const obtener: RequestHandler = async (solicitud, respuesta, siguiente) => {
    const pedidoId = leerId(solicitud.params.pedidoId);
    if (pedidoId === undefined) {
      respuesta.status(400).json({ error: "El identificador del pedido no es válido." });
      return;
    }
    try {
      const pedido = await servicio.obtenerPedido(identidad(respuesta), pedidoId);
      if (!pedido) {
        respuesta.status(404).json({ error: "No se encontró el pedido." });
        return;
      }
      respuesta.status(200).json({ data: { pedido } });
    } catch (error) {
      responderError(error, respuesta, siguiente);
    }
  };

  const actualizarEstado: RequestHandler = async (solicitud, respuesta, siguiente) => {
    const pedidoId = leerId(solicitud.params.pedidoId);
    if (pedidoId === undefined) {
      respuesta.status(400).json({ error: "El identificador del pedido no es válido." });
      return;
    }
    try {
      const pedido = await servicio.actualizarEstado(
        identidad(respuesta),
        pedidoId,
        solicitud.body,
      );
      respuesta.status(200).json({ data: { pedido } });
    } catch (error) {
      responderError(error, respuesta, siguiente);
    }
  };

  return { listar, obtener, actualizarEstado };
}