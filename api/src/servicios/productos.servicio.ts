import type {
  Producto,
  RepositorioProductos,
  ServicioProductos,
} from "../tipos/productos.js";

/** Coordina la comprobación de la cooperativa y la conversión del catálogo para su visualización. */
export function crearServicioProductos(
  repositorio: RepositorioProductos,
): ServicioProductos {
  return {
    async listarProductos(cooperativaId, pagina): Promise<Producto[] | null> {
      const existeCooperativa = await repositorio.existeCooperativa(cooperativaId);
      if (!existeCooperativa) {
        return null;
      }

      const productos = await repositorio.listarActivos(cooperativaId, pagina);
      return productos.map(({ id, nombre, precio, stock }) => ({
        id,
        nombre,
        precio: Number(precio),
        stock,
      }));
    },
  };
}