import { Router } from "express";
import {
  leerTokenSesion,
  NOMBRE_COOKIE_SESION,
  validarOrigenSolicitud,
} from "./autenticacion.middleware.js";
import type { ServicioAutenticacion } from "./tipos.js";

function valorCookie(token: string, secure: boolean): string {
  return `${NOMBRE_COOKIE_SESION}=${token}; Path=/api; Max-Age=28800; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

function cookieEliminada(secure: boolean): string {
  return `${NOMBRE_COOKIE_SESION}=; Path=/api; Max-Age=0; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export function crearRutasAutenticacion(
  servicio: ServicioAutenticacion,
  cookieSecure: boolean,
): Router {
  const rutas = Router();

  rutas.post("/auth/login", validarOrigenSolicitud(), async (solicitud, respuesta) => {
    respuesta.setHeader("Cache-Control", "no-store");
    try {
      const resultado = await servicio.iniciarSesion(solicitud.body);
      if (!resultado) {
        respuesta.status(401).json({ error: "Credenciales inválidas." });
        return;
      }
      respuesta.setHeader("Set-Cookie", valorCookie(resultado.token, cookieSecure));
      respuesta.status(200).json({ data: { usuario: resultado.usuario } });
    } catch {
      respuesta.status(500).json({ error: "Error interno del servidor." });
    }
  });

  rutas.get("/auth/me", async (solicitud, respuesta) => {
    respuesta.setHeader("Cache-Control", "no-store");
    try {
      const usuario = await servicio.resolverSesion(leerTokenSesion(solicitud));
      if (!usuario) {
        respuesta.status(401).json({ error: "Se requiere autenticación." });
        return;
      }
      respuesta.status(200).json({ data: { usuario } });
    } catch {
      respuesta.status(500).json({ error: "Error interno del servidor." });
    }
  });

  rutas.post("/auth/logout", validarOrigenSolicitud(), async (solicitud, respuesta) => {
    try {
      await servicio.cerrarSesion(leerTokenSesion(solicitud));
      respuesta.setHeader("Set-Cookie", cookieEliminada(cookieSecure));
      respuesta.status(204).end();
    } catch {
      respuesta.status(500).json({ error: "Error interno del servidor." });
    }
  });

  return rutas;
}