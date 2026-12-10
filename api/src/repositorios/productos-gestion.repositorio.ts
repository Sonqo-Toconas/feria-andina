import type { Pool } from "pg";
import type {
  DatosProductoGestion,
  ProductoGestion,
  RepositorioGestionProductos,
} from "../tipos/productos-gestion.js";

const CAMPOS_ACTUALIZABLES = {
  nombre: "nombre",
  descripcion: "descripcion",
  precio: "precio",
  stock: "stock",
} as const;

export function crearRepositorioGestionProductos(pool: Pool): RepositorioGestionProductos {
  return {
    async listarPropios(cooperativaId) {
      const resultado = await pool.query<ProductoGestion>(
        `SELECT id, nombre, descripcion, precio::text AS precio, stock, activo
         FROM productos
         WHERE cooperativa_id = $1
         ORDER BY id ASC`,
        [cooperativaId],
      );
      return resultado.rows;
    },

    async crear(cooperativaId, datos) {
      const resultado = await pool.query<ProductoGestion>(
        `INSERT INTO productos (cooperativa_id, nombre, descripcion, precio, stock)
         VALUES ($1, $2, $3, $4::NUMERIC(12,2), $5)
         RETURNING id, nombre, descripcion, precio::text AS precio, stock, activo`,
        [cooperativaId, datos.nombre, datos.descripcion, datos.precio, datos.stock],
      );
      const producto = resultado.rows[0];
      if (!producto) throw new Error("PostgreSQL no devolvió el producto creado");
      return producto;
    },

    async actualizar(productoId, cooperativaId, datos) {
      const campos = Object.entries(datos) as Array<[keyof DatosProductoGestion, string | number]>;
      const asignaciones = campos.map(([campo], indice) => {
        const columna = CAMPOS_ACTUALIZABLES[campo];
        return `${columna} = $${indice + 3}${campo === "precio" ? "::NUMERIC(12,2)" : ""}`;
      });
      const parametros = [productoId, cooperativaId, ...campos.map(([, valor]) => valor)];
      const resultado = await pool.query<ProductoGestion>(
        `UPDATE productos
         SET ${asignaciones.join(", ")}, actualizado_en = CURRENT_TIMESTAMP
         WHERE id = $1 AND cooperativa_id = $2
         RETURNING id, nombre, descripcion, precio::text AS precio, stock, activo`,
        parametros,
      );
      return resultado.rows[0] ?? null;
    },

    async desactivar(productoId, cooperativaId) {
      const resultado = await pool.query(
        `UPDATE productos
         SET activo = FALSE, actualizado_en = CURRENT_TIMESTAMP
         WHERE id = $1 AND cooperativa_id = $2`,
        [productoId, cooperativaId],
      );
      return resultado.rowCount === 1;
    },
  };
}