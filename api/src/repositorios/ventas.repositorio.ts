import type { Pool } from "pg";
import type { RepositorioVentas, VentaPorMes, VentaPorProducto } from "../tipos/ventas.js";

const INICIO_JUJUY = "($1::date::timestamp AT TIME ZONE 'America/Argentina/Jujuy')";
const FIN_JUJUY = "($2::date::timestamp AT TIME ZONE 'America/Argentina/Jujuy')";

export function crearRepositorioVentas(pool: Pool): RepositorioVentas {
  return {
    async listarPorProducto(desde, hasta, cooperativaId) {
      const resultado = await pool.query<VentaPorProducto>(
        `SELECT dp.producto_id AS "productoId",
                pr.nombre,
                SUM(dp.cantidad)::bigint::text AS unidades,
                SUM(dp.cantidad::numeric * dp.precio_unitario)::numeric(30, 2)::text AS importe
         FROM pedidos AS p
         JOIN detalle_pedido AS dp
           ON dp.pedido_id = p.id AND dp.cooperativa_id = p.cooperativa_id
         JOIN productos AS pr
           ON pr.id = dp.producto_id AND pr.cooperativa_id = dp.cooperativa_id
         WHERE p.cooperativa_id = $3
           AND p.estado = 'entregado'
           AND p.entregado_en >= ${INICIO_JUJUY}
           AND p.entregado_en < ${FIN_JUJUY}
         GROUP BY dp.producto_id, pr.nombre
         ORDER BY dp.producto_id`,
        [desde, hasta, cooperativaId],
      );
      return resultado.rows;
    },

    async listarPorMes(desde, hasta, cooperativaId) {
      const resultado = await pool.query<VentaPorMes>(
        `SELECT to_char(
                  date_trunc('month', p.entregado_en AT TIME ZONE 'America/Argentina/Jujuy'),
                  'YYYY-MM-DD'
                ) AS mes,
                SUM(dp.cantidad)::bigint::text AS unidades,
                SUM(dp.cantidad::numeric * dp.precio_unitario)::numeric(30, 2)::text AS importe
         FROM pedidos AS p
         JOIN detalle_pedido AS dp
           ON dp.pedido_id = p.id AND dp.cooperativa_id = p.cooperativa_id
         WHERE p.cooperativa_id = $3
           AND p.estado = 'entregado'
           AND p.entregado_en >= ${INICIO_JUJUY}
           AND p.entregado_en < ${FIN_JUJUY}
         GROUP BY date_trunc('month', p.entregado_en AT TIME ZONE 'America/Argentina/Jujuy')
         ORDER BY mes`,
        [desde, hasta, cooperativaId],
      );
      return resultado.rows;
    },
  };
}