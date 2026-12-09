import { ErrorNegocioPedido } from "../errores/pedidos.errores.js";
import type { EntradaConfirmacion, ProductoSolicitado } from "../tipos/pedidos.js";

const MAXIMO_ENTERO_POSTGRES = 2_147_483_647;

function esEnteroValido(valor: unknown): valor is number {
  return typeof valor === "number"
    && Number.isInteger(valor)
    && Number.isFinite(valor)
    && valor >= 1
    && valor <= MAXIMO_ENTERO_POSTGRES;
}

function tienenSoloPropiedades(objeto: object, permitidas: readonly string[]): boolean {
  return Object.keys(objeto).every((propiedad) => permitidas.includes(propiedad));
}

export function validarEntradaConfirmacion(datos: unknown): EntradaConfirmacion {
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) {
    throw new ErrorNegocioPedido("SOLICITUD_INVALIDA");
  }

  if (
    !Object.prototype.hasOwnProperty.call(datos, "productos")
    || !tienenSoloPropiedades(datos, ["productos"])
  ) {
    throw new ErrorNegocioPedido("SOLICITUD_INVALIDA");
  }

  const raiz = datos as Record<string, unknown>;
  if (!Array.isArray(raiz.productos) || raiz.productos.length === 0) {
    throw new ErrorNegocioPedido("SOLICITUD_INVALIDA");
  }
  if (raiz.productos.length > 100) {
    throw new ErrorNegocioPedido("SOLICITUD_INVALIDA");
  }

  const vistos = new Set<number>();
  const productos: ProductoSolicitado[] = [];

  for (const elemento of raiz.productos) {
    if (typeof elemento !== "object" || elemento === null || Array.isArray(elemento)) {
      throw new ErrorNegocioPedido("SOLICITUD_INVALIDA");
    }

    if (!tienenSoloPropiedades(elemento, ["productoId", "cantidad"])) {
      throw new ErrorNegocioPedido("SOLICITUD_INVALIDA");
    }

    const producto = elemento as Record<string, unknown>;
    if (
      !Object.prototype.hasOwnProperty.call(producto, "productoId")
      || !Object.prototype.hasOwnProperty.call(producto, "cantidad")
      || !esEnteroValido(producto.productoId)
      || !esEnteroValido(producto.cantidad)
    ) {
      throw new ErrorNegocioPedido("SOLICITUD_INVALIDA");
    }

    if (vistos.has(producto.productoId)) {
      throw new ErrorNegocioPedido("PRODUCTO_DUPLICADO", producto.productoId);
    }

    vistos.add(producto.productoId);
    productos.push({
      productoId: producto.productoId,
      cantidad: producto.cantidad,
    });
  }

  return { productos };
}
