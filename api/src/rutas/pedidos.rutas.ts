import { Router } from "express";
import { crearControladorPedidos } from "../controladores/pedidos.controlador.js";
import {
  autorizarComprador,
  crearMiddlewareResolverIdentidad,
  enviarErrorServicioAusente,
  manejarErroresPedidos,
  parsearJsonPedidos,
  validarBodyJsonPedidos,
  validarIdentidadAutenticada,
  validarTipoContenidoPedidos,
  type DependenciasPedidosHttp,
} from "../middleware/pedidos.middleware.js";

export function crearRutasPedidos(dependencias?: DependenciasPedidosHttp): Router {
  const rutas = Router();

  rutas.post(
    "/pedidos",
    crearMiddlewareResolverIdentidad(dependencias?.resolverIdentidad),
    validarIdentidadAutenticada,
    autorizarComprador,
    validarTipoContenidoPedidos,
    parsearJsonPedidos,
    validarBodyJsonPedidos,
    dependencias
      ? crearControladorPedidos(dependencias.servicioPedidos)
      : enviarErrorServicioAusente,
  );

  rutas.use(manejarErroresPedidos);
  return rutas;
}