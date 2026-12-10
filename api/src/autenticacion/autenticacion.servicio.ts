import type {
  RepositorioAutenticacion,
  ServicioAutenticacion,
} from "./tipos.js";
import {
  crearTokenSesion,
  hashearTokenSesion,
  verificarContrasena,
} from "../utilidades/credenciales.js";

const DURACION_SESION_MS = 8 * 60 * 60 * 1000;
const HASH_FICTICIO = `scrypt$${Buffer.alloc(16).toString("base64url")}$${Buffer.alloc(64).toString("base64url")}`;

export function crearServicioAutenticacion(
  repositorio: RepositorioAutenticacion,
): ServicioAutenticacion {
  return {
    async iniciarSesion(datos) {
      if (typeof datos !== "object" || datos === null || Array.isArray(datos)) {
        return null;
      }

      const entrada = datos as Record<string, unknown>;
      if (
        Object.keys(entrada).some((clave) => clave !== "email" && clave !== "contrasena")
        || typeof entrada.email !== "string"
        || typeof entrada.contrasena !== "string"
        || entrada.email.length > 254
        || entrada.contrasena.length < 1
        || entrada.contrasena.length > 256
      ) {
        return null;
      }

      const email = entrada.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return null;
      }

      const usuario = await repositorio.buscarUsuarioPorEmail(email);
      const hash = usuario?.contrasenaHash ?? HASH_FICTICIO;
      const contrasenaValida = await verificarContrasena(entrada.contrasena, hash);
      if (!usuario || !contrasenaValida) {
        return null;
      }

      const token = crearTokenSesion();
      await repositorio.crearSesion(
        usuario.usuarioId,
        hashearTokenSesion(token),
        new Date(Date.now() + DURACION_SESION_MS),
      );

      return {
        token,
        usuario: {
          usuarioId: usuario.usuarioId,
          nombre: usuario.nombre,
          email: usuario.email,
          rol: usuario.rol,
        },
      };
    },

    async resolverSesion(token) {
      if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
        return null;
      }
      return repositorio.buscarSesion(hashearTokenSesion(token));
    },

    async cerrarSesion(token) {
      if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) {
        await repositorio.revocarSesion(hashearTokenSesion(token));
      }
    },
  };
}