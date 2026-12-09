import type { Pool } from "pg";
import type {
  ProductoDesdePostgres,
  RepositorioProductos,
} from "../tipos/productos.js";

const LIMITE_PRODUCTOS = 20;

/** Construye el repositorio de productos a partir del pool compartido de PostgreSQL. */
export function crearRepositorioProductos(pool: Pool): RepositorioProductos {
  return {
    async existeCooperativa(cooperativaId) {
      const resultado = await pool.query<{ existe: boolean }>(
        `SELECT EXISTS (
           SELECT 1
           FROM usuarios
           WHERE id = $1
           AND rol = 'cooperativa'
         ) AS existe`,
        [cooperativaId],
      );

      return resultado.rows[0]?.existe === true;
    },

    async listarActivos(cooperativaId, pagina) {
      const desplazamiento = (pagina - 1) * LIMITE_PRODUCTOS;
      const resultado = await pool.query<ProductoDesdePostgres>(
        `SELECT id, nombre, precio, stock
         FROM productos
         WHERE cooperativa_id = $1
         AND activo = TRUE
         ORDER BY id ASC
         LIMIT $2 OFFSET $3`,
        [cooperativaId, LIMITE_PRODUCTOS, desplazamiento],
      );

      return resultado.rows;
    },
  };
}