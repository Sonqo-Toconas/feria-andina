import type { PoolClient } from "pg";
import type {
  LineaPedidoPersistida,
  PedidoPersistido,
  ProductoBloqueado,
  RepositorioPedidos,
} from "../tipos/pedidos.js";

function convertirTimestamp(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "string") {
    const fecha = new Date(value);
    if (!Number.isNaN(fecha.getTime())) {
      return fecha.toISOString();
    }
  }
  throw new Error("Timestamp inválido de PostgreSQL");
}

export function crearRepositorioPedidos(): RepositorioPedidos {
  return {
    async verificarComprador(cliente, compradorId) {
      const resultado = await cliente.query<{ rol: string }>(
        `SELECT rol
         FROM usuarios
         WHERE id = $1
         FOR SHARE`,
        [compradorId],
      );

      if (resultado.rows.length === 0) {
        return "inexistente";
      }
      return resultado.rows[0].rol === "comprador" ? "comprador" : "otro";
    },

    async consultarYBloquearProductos(cliente, productoIds) {
      const resultado = await cliente.query<{
        id: number;
        cooperativaId: number;
        precio: string;
        stock: number;
        activo: boolean;
      }>(
        `SELECT id,
                cooperativa_id AS "cooperativaId",
                precio::text AS precio,
                stock,
                activo
         FROM productos
         WHERE id = ANY($1::INTEGER[])
         ORDER BY id ASC
         FOR UPDATE`,
        [productoIds],
      );

      return resultado.rows.map((fila) => ({
        id: fila.id,
        cooperativaId: fila.cooperativaId,
        precio: fila.precio,
        stock: fila.stock,
        activo: fila.activo,
      }));
    },

    async verificarCooperativas(cliente, cooperativaIds) {
      const resultado = await cliente.query<{ id: number }>(
        `SELECT id
         FROM usuarios
         WHERE id = ANY($1::INTEGER[])
         AND rol = 'cooperativa'
         ORDER BY id ASC
         FOR SHARE`,
        [cooperativaIds],
      );
      return resultado.rows.map((fila) => fila.id);
    },

    async insertarPedido(cliente, compradorId, cooperativaId) {
      const resultado = await cliente.query<{
        id: number;
        compradorId: number;
        cooperativaId: number;
        estado: "recibido";
        confirmadoEn: unknown;
      }>(
        `INSERT INTO pedidos (comprador_id, cooperativa_id, estado)
         VALUES ($1, $2, 'recibido')
         RETURNING id,
                   comprador_id AS "compradorId",
                   cooperativa_id AS "cooperativaId",
                   estado,
                   confirmado_en AS "confirmadoEn"`,
        [compradorId, cooperativaId],
      );

      const fila = resultado.rows[0];
      if (!fila) {
        throw new Error("PostgreSQL no devolvió el pedido insertado");
      }

      const pedido: PedidoPersistido = {
        id: fila.id,
        compradorId: fila.compradorId,
        cooperativaId: fila.cooperativaId,
        estado: "recibido",
        confirmadoEn: convertirTimestamp(fila.confirmadoEn),
        preparadoEn: null,
        entregadoEn: null,
      };
      return pedido;
    },

    async insertarLineas(cliente, pedidoId, cooperativaId, lineas) {
      for (const linea of lineas) {
        await cliente.query(
          `INSERT INTO detalle_pedido
             (pedido_id, producto_id, cooperativa_id, cantidad, precio_unitario)
           VALUES ($1, $2, $3, $4, $5::NUMERIC(12,2))`,
          [
            pedidoId,
            linea.productoId,
            cooperativaId,
            linea.cantidad,
            linea.precioUnitario,
          ],
        );
      }
    },

    async descontarStock(cliente, productoId, cooperativaId, cantidad) {
      const resultado = await cliente.query(
        `UPDATE productos
         SET stock = stock - $3,
             actualizado_en = CURRENT_TIMESTAMP
         WHERE id = $1
         AND cooperativa_id = $2
         AND stock >= $3`,
        [productoId, cooperativaId, cantidad],
      );
      return resultado.rowCount === 1;
    },
  };
}
