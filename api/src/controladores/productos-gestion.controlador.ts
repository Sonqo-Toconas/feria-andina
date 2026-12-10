import type { RequestHandler } from "express";
import type { ServicioGestionProductos } from "../tipos/productos-gestion.js";
import type { IdentidadAutenticada } from "../tipos/pedidos.js";

const MAXIMO_INTEGER = 2_147_483_647;

function leerId(valor: unknown): number | undefined {
  if (typeof valor !== "string" || !/^\d+$/.test(valor)) return undefined;
  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 && id <= MAXIMO_INTEGER ? id : undefined;
}

function cooperativa(respuesta: { locals: Record<string, unknown> }): number {
  return (respuesta.locals.identidadAutenticada as IdentidadAutenticada).usuarioId;
}

function esEntradaInvalida(error: unknown): boolean {
  return error instanceof Error && error.message === "PRODUCTO_INVALIDO";
}

export function crearControladorProductosGestion(servicio: ServicioGestionProductos) {
  const listar: RequestHandler = async (_solicitud, respuesta, siguiente) => {
    try {
      respuesta.status(200).json({ data: { productos: await servicio.listarPropios(cooperativa(respuesta)) } });
    } catch (error) {
      siguiente(error);
    }
  };

  const crear: RequestHandler = async (solicitud, respuesta, siguiente) => {
    try {
      const producto = await servicio.crear(cooperativa(respuesta), solicitud.body);
      respuesta.status(201).json({ data: { producto } });
    } catch (error) {
      if (esEntradaInvalida(error)) {
        respuesta.status(400).json({ error: "Los datos del producto no son válidos." });
        return;
      }
      siguiente(error);
    }
  };

  const actualizar: RequestHandler = async (solicitud, respuesta, siguiente) => {
    const productoId = leerId(solicitud.params.productoId);
    if (productoId === undefined) {
      respuesta.status(400).json({ error: "El identificador del producto no es válido." });
      return;
    }
    try {
      const producto = await servicio.actualizar(productoId, cooperativa(respuesta), solicitud.body);
      if (!producto) {
        respuesta.status(404).json({ error: "No se encontró el producto." });
        return;
      }
      respuesta.status(200).json({ data: { producto } });
    } catch (error) {
      if (esEntradaInvalida(error)) {
        respuesta.status(400).json({ error: "Los datos del producto no son válidos." });
        return;
      }
      siguiente(error);
    }
  };

  const desactivar: RequestHandler = async (solicitud, respuesta, siguiente) => {
    const productoId = leerId(solicitud.params.productoId);
    if (productoId === undefined) {
      respuesta.status(400).json({ error: "El identificador del producto no es válido." });
      return;
    }
    try {
      const actualizado = await servicio.desactivar(productoId, cooperativa(respuesta));
      if (!actualizado) {
        respuesta.status(404).json({ error: "No se encontró el producto." });
        return;
      }
      respuesta.status(204).end();
    } catch (error) {
      siguiente(error);
    }
  };

  return { listar, crear, actualizar, desactivar };
}