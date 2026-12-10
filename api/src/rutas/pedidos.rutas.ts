import { Router } from "express";
import { crearControladorPedidos } from "../controladores/pedidos.controlador.js";
import { crearControladorPedidosGestion } from "../controladores/pedidos-gestion.controlador.js";
import {
  autorizarComprador,
  crearMiddlewareResolverIdentidad,
  enviarErrorServicioAusente,
  manejarErroresPedidos,
  parsearJsonPedidos,
  validarBodyJsonPedidos,
  validarIdentidadAutenticada,
  validarTipoContenidoPedidos,
  autorizarCooperativa,
  type DependenciasPedidosHttp,
} from "../middleware/pedidos.middleware.js";
import { validarOrigenSolicitud } from "../autenticacion/autenticacion.middleware.js";

export function crearRutasPedidos(dependencias?: DependenciasPedidosHttp): Router {
  const rutas = Router();

  if (dependencias?.servicioGestionPedidos) {
    const controladorGestion = crearControladorPedidosGestion(dependencias.servicioGestionPedidos);
    const resolverSesion = crearMiddlewareResolverIdentidad(dependencias.resolverIdentidad);
    rutas.get(
      "/pedidos",
      resolverSesion,
      validarIdentidadAutenticada,
      controladorGestion.listar,
    );
    rutas.get(
      "/pedidos/:pedidoId",
      resolverSesion,
      validarIdentidadAutenticada,
      controladorGestion.obtener,
    );
    rutas.patch(
      "/pedidos/:pedidoId/estado",
      validarOrigenSolicitud(),
      resolverSesion,
      validarIdentidadAutenticada,
      autorizarCooperativa,
      validarTipoContenidoPedidos,
      parsearJsonPedidos,
      validarBodyJsonPedidos,
      controladorGestion.actualizarEstado,
    );
  }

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