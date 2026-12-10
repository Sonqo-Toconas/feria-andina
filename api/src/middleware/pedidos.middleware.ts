import express, {
  type ErrorRequestHandler,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import type { ParsedQs } from "qs";
import { esErrorNegocioPedido } from "../errores/pedidos.errores.js";
import type { ServicioPedidos } from "../servicios/pedidos.servicio.js";
import type { CodigoErrorPedido, IdentidadAutenticada } from "../tipos/pedidos.js";
import type { ServicioGestionPedidos } from "../tipos/pedidos-gestion.js";

const MAXIMO_ENTERO_POSTGRES = 2_147_483_647;
const LIMITE_BODY_BYTES = 32_768;
const METODO_PEDIDOS = "POST";
const RUTA_PEDIDOS = "/api/pedidos";
const solicitudesConBodyJsonVacio = new WeakSet<object>();

type EventoRechazoAcceso =
  | { evento: "ACCESO_NO_AUTENTICADO"; estado: 401 }
  | { evento: "ACCESO_NO_AUTORIZADO"; estado: 403 };

export interface ContextoPedidos extends Record<string, unknown> {
  identidadAutenticada?: IdentidadAutenticada | null;
}

type SolicitudPedidos = Request<ParamsDictionary, unknown, unknown, ParsedQs>;
type RespuestaPedidos = Response<unknown, ContextoPedidos>;
type ManejadorPedidos = RequestHandler<
  ParamsDictionary,
  unknown,
  unknown,
  ParsedQs,
  ContextoPedidos
>;

export type ResolverIdentidadAutenticada = (
  solicitud: SolicitudPedidos,
) => IdentidadAutenticada | null | undefined | Promise<IdentidadAutenticada | null | undefined>;

export interface DependenciasPedidosHttp {
  servicioPedidos: ServicioPedidos;
  resolverIdentidad: ResolverIdentidadAutenticada;
  servicioGestionPedidos?: ServicioGestionPedidos;
}

const erroresNegocio: Record<
  CodigoErrorPedido,
  { estado: number; mensaje: string; admiteProductoId?: boolean }
> = {
  SOLICITUD_INVALIDA: {
    estado: 400,
    mensaje: "La solicitud no tiene un formato válido.",
  },
  PRODUCTO_DUPLICADO: {
    estado: 400,
    mensaje: "Cada producto debe aparecer una sola vez en el carrito.",
    admiteProductoId: true,
  },
  NO_AUTENTICADO: { estado: 401, mensaje: "Se requiere autenticación." },
  ROL_NO_AUTORIZADO: {
    estado: 403,
    mensaje: "No tienes permiso para realizar esta operación.",
  },
  PRODUCTO_NO_ENCONTRADO: {
    estado: 404,
    mensaje: "No se encontró uno o más productos.",
    admiteProductoId: true,
  },
  PRODUCTO_NO_DISPONIBLE: {
    estado: 409,
    mensaje: "Uno o más productos no están disponibles.",
    admiteProductoId: true,
  },
  STOCK_INSUFICIENTE: {
    estado: 409,
    mensaje: "No hay stock suficiente para confirmar el carrito.",
    admiteProductoId: true,
  },
  CONFLICTO_CONCURRENTE: {
    estado: 409,
    mensaje: "El recurso cambió durante la operación; vuelve a consultar su estado.",
  },
  ERROR_INTERNO: { estado: 500, mensaje: "Ocurrió un error interno." },
};

function responderError(
  respuesta: RespuestaPedidos,
  estado: number,
  codigo: string,
  mensaje: string,
  detalles: unknown[] = [],
): void {
  respuesta.status(estado).json({
    error: { code: codigo, message: mensaje, details: detalles },
  });
}

function registrarEventoRechazoAcceso(evento: EventoRechazoAcceso): void {
  try {
    console.warn(JSON.stringify({
      evento: evento.evento,
      metodo: METODO_PEDIDOS,
      ruta: RUTA_PEDIDOS,
      estado: evento.estado,
      fecha: new Date().toISOString(),
    }));
  } catch {
    // Un fallo del mecanismo de registro no debe alterar el rechazo HTTP.
  }
}

function esIdentidadValida(valor: unknown): valor is IdentidadAutenticada {
  if (typeof valor !== "object" || valor === null) {
    return false;
  }

  const identidad = valor as { usuarioId?: unknown; rol?: unknown };
  return typeof identidad.usuarioId === "number"
    && Number.isInteger(identidad.usuarioId)
    && identidad.usuarioId >= 1
    && identidad.usuarioId <= MAXIMO_ENTERO_POSTGRES
    && (identidad.rol === "comprador" || identidad.rol === "cooperativa");
}

export function crearMiddlewareResolverIdentidad(
  resolverIdentidad?: ResolverIdentidadAutenticada,
): ManejadorPedidos {
  return async (solicitud, respuesta, siguiente) => {
    if (!resolverIdentidad) {
      respuesta.locals.identidadAutenticada = null;
      siguiente();
      return;
    }

    try {
      respuesta.locals.identidadAutenticada = await resolverIdentidad(solicitud);
    } catch {
      respuesta.locals.identidadAutenticada = null;
    }
    siguiente();
  };
}

export const validarIdentidadAutenticada: ManejadorPedidos = (
  _solicitud,
  respuesta,
  siguiente,
) => {
  if (!esIdentidadValida(respuesta.locals.identidadAutenticada)) {
    registrarEventoRechazoAcceso({
      evento: "ACCESO_NO_AUTENTICADO",
      estado: 401,
    });
    responderError(
      respuesta,
      401,
      "NO_AUTENTICADO",
      "Se requiere autenticación.",
    );
    return;
  }
  siguiente();
};

export const autorizarComprador: ManejadorPedidos = (
  _solicitud,
  respuesta,
  siguiente,
) => {
  if (respuesta.locals.identidadAutenticada?.rol !== "comprador") {
    registrarEventoRechazoAcceso({
      evento: "ACCESO_NO_AUTORIZADO",
      estado: 403,
    });
    responderError(
      respuesta,
      403,
      "ROL_NO_AUTORIZADO",
      "No tienes permiso para realizar esta operación.",
    );
    return;
  }
  siguiente();
};

export const autorizarCooperativa: ManejadorPedidos = (
  _solicitud,
  respuesta,
  siguiente,
) => {
  if (respuesta.locals.identidadAutenticada?.rol !== "cooperativa") {
    registrarEventoRechazoAcceso({
      evento: "ACCESO_NO_AUTORIZADO",
      estado: 403,
    });
    responderError(
      respuesta,
      403,
      "ROL_NO_AUTORIZADO",
      "No tienes permiso para realizar esta operación.",
    );
    return;
  }
  siguiente();
};

export const validarTipoContenidoPedidos: ManejadorPedidos = (
  solicitud,
  respuesta,
  siguiente,
) => {
  const tipoContenido = solicitud.get("content-type");
  if (!tipoContenido || !/^application\/json(?:\s*;|$)/i.test(tipoContenido.trim())) {
    responderError(
      respuesta,
      415,
      "TIPO_CONTENIDO_NO_ADMITIDO",
      "Se requiere una solicitud JSON.",
      [{ expected: "application/json" }],
    );
    return;
  }
  siguiente();
};

export const parsearJsonPedidos = express.json({
  limit: LIMITE_BODY_BYTES,
  verify: (solicitud, _respuesta, buffer) => {
    if (buffer.length === 0) {
      solicitudesConBodyJsonVacio.add(solicitud);
    }
  },
});

export const validarBodyJsonPedidos: ManejadorPedidos = (
  solicitud,
  respuesta,
  siguiente,
) => {
  if (solicitud.body === undefined || solicitudesConBodyJsonVacio.has(solicitud)) {
    responderError(
      respuesta,
      400,
      "SOLICITUD_INVALIDA",
      "La solicitud no tiene un formato válido.",
    );
    return;
  }
  siguiente();
};

function obtenerTipoError(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("type" in error)) {
    return undefined;
  }
  return typeof error.type === "string" ? error.type : undefined;
}

function responderErrorPedido(
  error: unknown,
  _solicitud: SolicitudPedidos,
  respuesta: RespuestaPedidos,
  siguiente: NextFunction,
): void {
  if (respuesta.headersSent) {
    siguiente(error);
    return;
  }

  if (esErrorNegocioPedido(error)) {
    const definicion = erroresNegocio[error.codigo];
    const detalles = definicion.admiteProductoId && error.productoId !== undefined
      ? [{ productoId: error.productoId }]
      : [];
    responderError(
      respuesta,
      definicion.estado,
      error.codigo,
      definicion.mensaje,
      detalles,
    );
    return;
  }

  const tipoError = obtenerTipoError(error);
  if (tipoError === "entity.parse.failed") {
    responderError(
      respuesta,
      400,
      "SOLICITUD_INVALIDA",
      "La solicitud no tiene un formato válido.",
    );
    return;
  }
  if (tipoError === "entity.too.large") {
    responderError(
      respuesta,
      413,
      "CUERPO_DEMASIADO_GRANDE",
      "El contenido de la solicitud supera el límite permitido.",
      [{ limiteBytes: LIMITE_BODY_BYTES }],
    );
    return;
  }
  if (tipoError === "charset.unsupported" || tipoError === "encoding.unsupported") {
    responderError(
      respuesta,
      415,
      "TIPO_CONTENIDO_NO_ADMITIDO",
      "Se requiere una solicitud JSON.",
      [{ expected: "application/json" }],
    );
    return;
  }

  responderError(
    respuesta,
    500,
    "ERROR_INTERNO",
    "Ocurrió un error interno.",
  );
}

export const manejarErroresPedidos: ErrorRequestHandler<
  ParamsDictionary,
  unknown,
  unknown,
  ParsedQs,
  ContextoPedidos
> = responderErrorPedido;

export function enviarErrorServicioAusente(
  _solicitud: SolicitudPedidos,
  respuesta: RespuestaPedidos,
): void {
  responderError(
    respuesta,
    500,
    "ERROR_INTERNO",
    "Ocurrió un error interno.",
  );
}