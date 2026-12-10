import type { Pool } from "pg";
import type { IdentidadAutenticada } from "../tipos/pedidos.js";
import type { EstadoPedido } from "../tipos/pedidos-gestion.js";

export interface FilaPedidoGestion {
  id: number;
  compradorId: number;
  cooperativaId: number;
  estado: EstadoPedido;
  confirmadoEn: unknown;
  preparadoEn: unknown;
  entregadoEn: unknown;
  productoId: number | null;
  nombre: string | null;
  cantidad: number | null;
  precioUnitario: string | null;
}

export interface RepositorioGestionPedidos {
  listarPedidos(identidad: IdentidadAutenticada): Promise<FilaPedidoGestion[]>;
  obtenerPedido(identidad: IdentidadAutenticada, pedidoId: number): Promise<FilaPedidoGestion[]>;
  obtenerEstadoCooperativa(pedidoId: number, cooperativaId: number): Promise<EstadoPedido | null>;
  avanzarEstado(
    pedidoId: number,
    cooperativaId: number,
    estadoActual: EstadoPedido,
    estadoNuevo: EstadoPedido,
  ): Promise<boolean>;
}

function convertirFecha(valor: unknown): string | null {
  if (valor === null) return null;
  const fecha = valor instanceof Date ? valor : new Date(String(valor));
  if (Number.isNaN(fecha.getTime())) throw new Error("Fecha inválida de PostgreSQL");
  return fecha.toISOString();
}

const SELECT_PEDIDO = `SELECT p.id,
                              p.comprador_id AS "compradorId",
                              p.cooperativa_id AS "cooperativaId",
                              p.estado,
                              p.confirmado_en AS "confirmadoEn",
                              p.preparado_en AS "preparadoEn",
                              p.entregado_en AS "entregadoEn",
                              dp.producto_id AS "productoId",
                              pr.nombre,
                              dp.cantidad,
                              dp.precio_unitario::text AS "precioUnitario"
                       FROM pedidos AS p
                       LEFT JOIN detalle_pedido AS dp ON dp.pedido_id = p.id
                       LEFT JOIN productos AS pr ON pr.id = dp.producto_id`;

function normalizarFilas(filas: FilaPedidoGestion[]): FilaPedidoGestion[] {
  return filas.map((fila) => ({
    ...fila,
    confirmadoEn: convertirFecha(fila.confirmadoEn),
    preparadoEn: convertirFecha(fila.preparadoEn),
    entregadoEn: convertirFecha(fila.entregadoEn),
  }));
}

export function crearRepositorioGestionPedidos(pool: Pool): RepositorioGestionPedidos {
  return {
    async listarPedidos(identidad) {
      const columna = identidad.rol === "comprador" ? "comprador_id" : "cooperativa_id";
      const resultado = await pool.query<FilaPedidoGestion>(
        `${SELECT_PEDIDO}
         WHERE p.${columna} = $1
         ORDER BY p.confirmado_en DESC, p.id DESC, dp.producto_id ASC`,
        [identidad.usuarioId],
      );
      return normalizarFilas(resultado.rows);
    },

    async obtenerPedido(identidad, pedidoId) {
      const columna = identidad.rol === "comprador" ? "comprador_id" : "cooperativa_id";
      const resultado = await pool.query<FilaPedidoGestion>(
        `${SELECT_PEDIDO}
         WHERE p.id = $1 AND p.${columna} = $2
         ORDER BY dp.producto_id ASC`,
        [pedidoId, identidad.usuarioId],
      );
      return normalizarFilas(resultado.rows);
    },

    async obtenerEstadoCooperativa(pedidoId, cooperativaId) {
      const resultado = await pool.query<{ estado: EstadoPedido }>(
        `SELECT estado FROM pedidos WHERE id = $1 AND cooperativa_id = $2`,
        [pedidoId, cooperativaId],
      );
      return resultado.rows[0]?.estado ?? null;
    },

    async avanzarEstado(pedidoId, cooperativaId, estadoActual, estadoNuevo) {
      const resultado = await pool.query(
        `UPDATE pedidos
         SET estado = $4::VARCHAR(20),
           preparado_en = CASE WHEN $4::VARCHAR(20) = 'preparado' THEN CURRENT_TIMESTAMP ELSE preparado_en END,
           entregado_en = CASE WHEN $4::VARCHAR(20) = 'entregado' THEN CURRENT_TIMESTAMP ELSE entregado_en END
         WHERE id = $1 AND cooperativa_id = $2 AND estado = $3`,
        [pedidoId, cooperativaId, estadoActual, estadoNuevo],
      );
      return resultado.rowCount === 1;
    },
  };
}