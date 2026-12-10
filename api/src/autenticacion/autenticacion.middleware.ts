import type { Request, RequestHandler } from "express";
import type { IdentidadAutenticada } from "../tipos/pedidos.js";
import type { ServicioAutenticacion } from "./tipos.js";

export const NOMBRE_COOKIE_SESION = "feria.sid";

export function leerTokenSesion(solicitud: Request): string | undefined {
  const cookies = solicitud.get("cookie")?.split(";") ?? [];
  const prefijo = `${NOMBRE_COOKIE_SESION}=`;
  const cookie = cookies.map((valor) => valor.trim()).find((valor) => valor.startsWith(prefijo));
  return cookie?.slice(prefijo.length);
}

export function crearResolvedorIdentidad(servicio: ServicioAutenticacion) {
  return async (solicitud: Request): Promise<IdentidadAutenticada | null> => {
    const usuario = await servicio.resolverSesion(leerTokenSesion(solicitud));
    return usuario
      ? { usuarioId: usuario.usuarioId, rol: usuario.rol }
      : null;
  };
}

export function validarOrigenSolicitud(): RequestHandler {
  return (solicitud, respuesta, siguiente) => {
    const origen = solicitud.get("origin");
    const sitioFetch = solicitud.get("sec-fetch-site");
    if (sitioFetch === "cross-site") {
      respuesta.status(403).json({ error: "Origen de solicitud no permitido." });
      return;
    }

    if (origen) {
      try {
        if (new URL(origen).host !== solicitud.get("host")) {
          respuesta.status(403).json({ error: "Origen de solicitud no permitido." });
          return;
        }
      } catch {
        respuesta.status(403).json({ error: "Origen de solicitud no permitido." });
        return;
      }
    }
    siguiente();
  };
}