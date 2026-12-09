import type { RequestHandler } from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import type { ParsedQs } from "qs";
import type { ContextoPedidos } from "../middleware/pedidos.middleware.js";
import type { ServicioPedidos } from "../servicios/pedidos.servicio.js";

export function crearControladorPedidos(
  servicio: ServicioPedidos,
): RequestHandler<ParamsDictionary, unknown, unknown, ParsedQs, ContextoPedidos> {
  return async (solicitud, respuesta, siguiente) => {
    try {
      const resultado = await servicio.confirmarCarrito(
        respuesta.locals.identidadAutenticada,
        solicitud.body,
      );
      respuesta.status(201).json({ data: resultado });
    } catch (error) {
      siguiente(error);
    }
  };
}