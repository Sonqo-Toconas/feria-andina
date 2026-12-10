import type { RequestHandler } from "express";
import type { IdentidadAutenticada } from "../tipos/pedidos.js";
import type { ServicioVentas } from "../tipos/ventas.js";
import { ErrorConsultaVentas } from "../servicios/ventas.servicio.js";

const PARAMETROS_PERMITIDOS = new Set(["desde", "hasta"]);

export function crearControladorVentas(servicio: ServicioVentas): RequestHandler {
  return async (solicitud, respuesta, siguiente) => {
    const consulta = solicitud.query;
    if (Object.keys(consulta).some((clave) => !PARAMETROS_PERMITIDOS.has(clave))) {
      respuesta.status(400).json({ error: "Parámetros de consulta inválidos." });
      return;
    }
    const identidad = respuesta.locals.identidadAutenticada as IdentidadAutenticada;
    try {
      const resumen = await servicio.obtenerResumen(
        consulta.desde,
        consulta.hasta,
        identidad.usuarioId,
      );
      respuesta.status(200).json({ data: resumen });
    } catch (error) {
      if (error instanceof ErrorConsultaVentas) {
        respuesta.status(400).json({ error: "El rango de fechas no es válido." });
        return;
      }
      siguiente(error);
    }
  };
}