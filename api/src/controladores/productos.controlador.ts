import type { RequestHandler } from "express";
import type { ServicioProductos } from "../tipos/productos.js";

const PARAMETROS_PERMITIDOS = new Set(["cooperativaId", "pagina"]);
const MAXIMO_INTEGER = 2_147_483_647;

function convertirEnteroPositivo(valor: unknown): number | undefined {
  if (typeof valor !== "string" || !/^\d+$/.test(valor)) {
    return undefined;
  }

  const numero = Number(valor);
  if (!Number.isSafeInteger(numero) || numero < 1 || numero > MAXIMO_INTEGER) {
    return undefined;
  }

  return numero;
}

/** Crea el controlador HTTP del listado de productos y valida la query antes del servicio. */
export function crearControladorProductos(
  servicio: ServicioProductos,
): RequestHandler {
  return async (solicitud, respuesta) => {
    const consulta = solicitud.query;
    const parametroDesconocido = Object.keys(consulta).some(
      (clave) => !PARAMETROS_PERMITIDOS.has(clave),
    );

    if (parametroDesconocido) {
      respuesta.status(400).json({ error: "Parámetros de consulta inválidos" });
      return;
    }

    const cooperativaId = convertirEnteroPositivo(consulta.cooperativaId);
    if (cooperativaId === undefined) {
      respuesta.status(400).json({ error: "cooperativaId inválido" });
      return;
    }

    const pagina = consulta.pagina === undefined
      ? 1
      : convertirEnteroPositivo(consulta.pagina);
    if (pagina === undefined) {
      respuesta.status(400).json({ error: "pagina inválida" });
      return;
    }

    const productos = await servicio.listarProductos(cooperativaId, pagina);
    if (productos === null) {
      respuesta.status(404).json({ error: "Cooperativa no encontrada" });
      return;
    }

    respuesta.status(200).json(productos);
  };
}