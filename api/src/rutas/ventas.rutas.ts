import { Router } from "express";
import { crearControladorVentas } from "../controladores/ventas.controlador.js";
import {
  autorizarCooperativa,
  crearMiddlewareResolverIdentidad,
  validarIdentidadAutenticada,
  type ResolverIdentidadAutenticada,
} from "../middleware/pedidos.middleware.js";
import type { ServicioVentas } from "../tipos/ventas.js";

export function crearRutasVentas(
  servicio: ServicioVentas,
  resolverIdentidad: ResolverIdentidadAutenticada,
): Router {
  const rutas = Router();
  rutas.get(
    "/ventas",
    crearMiddlewareResolverIdentidad(resolverIdentidad),
    validarIdentidadAutenticada,
    autorizarCooperativa,
    crearControladorVentas(servicio),
  );
  return rutas;
}