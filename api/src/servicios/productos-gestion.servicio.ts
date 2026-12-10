import type {
  DatosProductoGestion,
  ProductoGestion,
  RepositorioGestionProductos,
  ServicioGestionProductos,
} from "../tipos/productos-gestion.js";

const CAMPOS_PRODUCTO = new Set(["nombre", "descripcion", "precio", "stock"]);
const MAXIMO_STOCK = 2_147_483_647;

function validarDatos(datos: unknown, parcial: boolean): DatosProductoGestion {
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) {
    throw new Error("PRODUCTO_INVALIDO");
  }
  const entrada = datos as Record<string, unknown>;
  const campos = Object.keys(entrada);
  if (
    campos.length === 0
    || campos.some((campo) => !CAMPOS_PRODUCTO.has(campo))
    || (!parcial && ["nombre", "precio", "stock"].some((campo) => !(campo in entrada)))
  ) {
    throw new Error("PRODUCTO_INVALIDO");
  }

  const validado: DatosProductoGestion = {};
  if ("nombre" in entrada) {
    if (typeof entrada.nombre !== "string" || !entrada.nombre.trim() || entrada.nombre.trim().length > 150) {
      throw new Error("PRODUCTO_INVALIDO");
    }
    validado.nombre = entrada.nombre.trim();
  }
  if ("descripcion" in entrada) {
    if (typeof entrada.descripcion !== "string" || entrada.descripcion.length > 3000) {
      throw new Error("PRODUCTO_INVALIDO");
    }
    validado.descripcion = entrada.descripcion.trim();
  }
  if ("precio" in entrada) {
    if (
      typeof entrada.precio !== "string"
      || !/^\d{1,10}(?:\.\d{1,2})?$/.test(entrada.precio)
    ) {
      throw new Error("PRODUCTO_INVALIDO");
    }
    validado.precio = entrada.precio;
  }
  if ("stock" in entrada) {
    if (
      typeof entrada.stock !== "number"
      || !Number.isInteger(entrada.stock)
      || entrada.stock < 0
      || entrada.stock > MAXIMO_STOCK
    ) {
      throw new Error("PRODUCTO_INVALIDO");
    }
    validado.stock = entrada.stock;
  }
  return validado;
}

export function crearServicioGestionProductos(
  repositorio: RepositorioGestionProductos,
): ServicioGestionProductos {
  return {
    listarPropios: (cooperativaId) => repositorio.listarPropios(cooperativaId),
    async crear(cooperativaId, datos): Promise<ProductoGestion> {
      const validado = validarDatos(datos, false);
      return repositorio.crear(cooperativaId, {
        nombre: validado.nombre!,
        descripcion: validado.descripcion ?? "",
        precio: validado.precio!,
        stock: validado.stock!,
      });
    },
    actualizar(productoId, cooperativaId, datos) {
      return repositorio.actualizar(productoId, cooperativaId, validarDatos(datos, true));
    },
    desactivar: (productoId, cooperativaId) => repositorio.desactivar(productoId, cooperativaId),
  };
}