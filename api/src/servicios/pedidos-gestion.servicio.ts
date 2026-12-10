import type { IdentidadAutenticada } from "../tipos/pedidos.js";
import type {
  EstadoPedido,
  PedidoGestion,
  ServicioGestionPedidos,
} from "../tipos/pedidos-gestion.js";
import type {
  FilaPedidoGestion,
  RepositorioGestionPedidos,
} from "../repositorios/pedidos-gestion.repositorio.js";
import {
  centavosAStringDecimal,
  multiplicarCentavosPorCantidad,
  precioDecimalACentavos,
  sumarCentavos,
} from "../utilidades/importes.js";

export class ErrorGestionPedido extends Error {
  constructor(readonly estado: 400 | 404 | 409) {
    super("ERROR_GESTION_PEDIDO");
  }
}

const TRANSICION: Partial<Record<EstadoPedido, EstadoPedido>> = {
  recibido: "preparado",
  preparado: "entregado",
};

function formarPedidos(filas: FilaPedidoGestion[]): PedidoGestion[] {
  const pedidos = new Map<number, PedidoGestion>();
  for (const fila of filas) {
    let pedido = pedidos.get(fila.id);
    if (!pedido) {
      pedido = {
        id: fila.id,
        compradorId: fila.compradorId,
        cooperativaId: fila.cooperativaId,
        estado: fila.estado,
        confirmadoEn: String(fila.confirmadoEn),
        preparadoEn: fila.preparadoEn === null ? null : String(fila.preparadoEn),
        entregadoEn: fila.entregadoEn === null ? null : String(fila.entregadoEn),
        moneda: "ARS",
        lineas: [],
        total: "0.00",
      };
      pedidos.set(fila.id, pedido);
    }
    if (
      fila.productoId !== null
      && fila.nombre !== null
      && fila.cantidad !== null
      && fila.precioUnitario !== null
    ) {
      const centavos = precioDecimalACentavos(fila.precioUnitario);
      const subtotal = multiplicarCentavosPorCantidad(centavos, fila.cantidad);
      pedido.lineas.push({
        productoId: fila.productoId,
        nombre: fila.nombre,
        cantidad: fila.cantidad,
        precioUnitario: centavosAStringDecimal(centavos),
        subtotal: centavosAStringDecimal(subtotal),
      });
    }
  }
  for (const pedido of pedidos.values()) {
    pedido.total = centavosAStringDecimal(sumarCentavos(
      pedido.lineas.map((linea) => precioDecimalACentavos(linea.subtotal)),
    ));
  }
  return [...pedidos.values()];
}

function validarIdentidad(identidad: IdentidadAutenticada): void {
  if (!identidad || (identidad.rol !== "comprador" && identidad.rol !== "cooperativa")) {
    throw new ErrorGestionPedido(404);
  }
}

function validarEstado(datos: unknown): EstadoPedido {
  if (
    typeof datos !== "object"
    || datos === null
    || Array.isArray(datos)
    || Object.keys(datos).length !== 1
    || !("estado" in datos)
    || (datos.estado !== "recibido" && datos.estado !== "preparado" && datos.estado !== "entregado")
  ) {
    throw new ErrorGestionPedido(400);
  }
  return datos.estado;
}

export function crearServicioGestionPedidos(
  repositorio: RepositorioGestionPedidos,
): ServicioGestionPedidos {
  return {
    async listarPedidos(identidad) {
      validarIdentidad(identidad);
      return formarPedidos(await repositorio.listarPedidos(identidad));
    },
    async obtenerPedido(identidad, pedidoId) {
      validarIdentidad(identidad);
      return formarPedidos(await repositorio.obtenerPedido(identidad, pedidoId))[0] ?? null;
    },
    async actualizarEstado(identidad, pedidoId, datos) {
      validarIdentidad(identidad);
      if (identidad.rol !== "cooperativa") throw new ErrorGestionPedido(404);
      const estadoNuevo = validarEstado(datos);
      const estadoActual = await repositorio.obtenerEstadoCooperativa(pedidoId, identidad.usuarioId);
      if (!estadoActual) throw new ErrorGestionPedido(404);
      if (estadoActual !== estadoNuevo && TRANSICION[estadoActual] !== estadoNuevo) {
        throw new ErrorGestionPedido(409);
      }

      if (estadoActual !== estadoNuevo) {
        const actualizado = await repositorio.avanzarEstado(
          pedidoId,
          identidad.usuarioId,
          estadoActual,
          estadoNuevo,
        );
        if (!actualizado) {
          const estadoConcurrente = await repositorio.obtenerEstadoCooperativa(
            pedidoId,
            identidad.usuarioId,
          );
          if (!estadoConcurrente) throw new ErrorGestionPedido(404);
          if (estadoConcurrente !== estadoNuevo) throw new ErrorGestionPedido(409);
        }
      }

      const pedido = await this.obtenerPedido(identidad, pedidoId);
      if (!pedido) throw new ErrorGestionPedido(404);
      return pedido;
    },
  };
}