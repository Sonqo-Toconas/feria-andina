import { Router, type RequestHandler } from "express";
import { crearControladorProductos } from "../controladores/productos.controlador.js";
import { crearControladorProductosGestion } from "../controladores/productos-gestion.controlador.js";
import { crearServicioProductos } from "../servicios/productos.servicio.js";
import type { RepositorioProductos } from "../tipos/productos.js";
import type { IdentidadAutenticada } from "../tipos/pedidos.js";
import type { ResolverIdentidadAutenticada } from "../middleware/pedidos.middleware.js";
import type { ServicioGestionProductos } from "../tipos/productos-gestion.js";
import { validarOrigenSolicitud } from "../autenticacion/autenticacion.middleware.js";

interface DependenciasGestionProductos {
  servicio: ServicioGestionProductos;
  resolverIdentidad: ResolverIdentidadAutenticada;
}

/** Declara la ruta interna /productos y conecta el controlador con el servicio. */
export function crearRutasProductos(
  repositorio: RepositorioProductos,
  gestion?: DependenciasGestionProductos,
): Router {
  const rutas = Router();
  rutas.get("/productos", crearControladorProductos(crearServicioProductos(repositorio)));

  if (gestion) {
    const controlador = crearControladorProductosGestion(gestion.servicio);
    const autenticarCooperativa: RequestHandler = async (solicitud, respuesta, siguiente) => {
      try {
        const identidad = await gestion.resolverIdentidad(solicitud);
        if (!identidad) {
          respuesta.status(401).json({ error: "Se requiere autenticación." });
          return;
        }
        if (identidad.rol !== "cooperativa") {
          respuesta.status(403).json({ error: "No tienes permiso para esta operación." });
          return;
        }
        respuesta.locals.identidadAutenticada = identidad satisfies IdentidadAutenticada;
        siguiente();
      } catch {
        respuesta.status(401).json({ error: "Se requiere autenticación." });
      }
    };

    rutas.get("/productos/propios", autenticarCooperativa, controlador.listar);
    rutas.post(
      "/productos",
      validarOrigenSolicitud(),
      autenticarCooperativa,
      controlador.crear,
    );
    rutas.patch(
      "/productos/:productoId",
      validarOrigenSolicitud(),
      autenticarCooperativa,
      controlador.actualizar,
    );
    rutas.delete(
      "/productos/:productoId",
      validarOrigenSolicitud(),
      autenticarCooperativa,
      controlador.desactivar,
    );
  }
  return rutas;
}