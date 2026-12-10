import type { ParametrosCatalogo, Producto } from "./tipos";

const MAXIMO_INTEGER = 2_147_483_647;

function esEnteroPositivoValido(valor: unknown): valor is number {
  return (
    typeof valor === "number" &&
    Number.isInteger(valor) &&
    valor >= 1 &&
    valor <= MAXIMO_INTEGER
  );
}

function esProducto(valor: unknown): valor is Producto {
  if (typeof valor !== "object" || valor === null) {
    return false;
  }

  const producto = valor as Record<string, unknown>;
  return (
    esEnteroPositivoValido(producto.id) &&
    typeof producto.nombre === "string" &&
    producto.nombre.trim().length > 0 &&
    typeof producto.precio === "number" &&
    Number.isFinite(producto.precio) &&
    producto.precio >= 0 &&
    typeof producto.stock === "number" &&
    Number.isInteger(producto.stock) &&
    producto.stock >= 0
  );
}

function esArregloDeProductos(valor: unknown): valor is Producto[] {
  return Array.isArray(valor) && valor.every((producto: unknown) => esProducto(producto));
}

function obtenerMensajeHttp(estado: number): string {
  if (estado === 400) {
    return "Los parámetros de consulta no son válidos.";
  }
  if (estado === 404) {
    return "No se encontró la cooperativa solicitada.";
  }
  if (estado === 500) {
    return "El catálogo no está disponible en este momento.";
  }
  return "No se pudo cargar el catálogo. Intentá nuevamente.";
}

function esErrorDeCancelacion(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "AbortError"
  );
}

export async function obtenerProductos(
  parametros: ParametrosCatalogo,
  signal?: AbortSignal,
): Promise<Producto[]> {
  if (!esEnteroPositivoValido(parametros.cooperativaId)) {
    throw new Error("El identificador de la cooperativa no es válido.");
  }

  const pagina = parametros.pagina ?? 1;
  if (!esEnteroPositivoValido(pagina)) {
    throw new Error("El número de página no es válido.");
  }

  const consulta = new URLSearchParams({
    cooperativaId: String(parametros.cooperativaId),
    pagina: String(pagina),
  });

  let respuesta: Response;
  try {
    respuesta = await fetch(`/api/productos?${consulta.toString()}`, { signal });
  } catch (error) {
    if (signal?.aborted || esErrorDeCancelacion(error)) {
      throw error;
    }
    throw new Error("No se pudo conectar con el catálogo. Revisá tu conexión.", { cause: error });
  }

  if (!respuesta.ok) {
    throw new Error(obtenerMensajeHttp(respuesta.status));
  }

  let datos: unknown;
  try {
    datos = await respuesta.json();
  } catch (error) {
    if (signal?.aborted || esErrorDeCancelacion(error)) {
      throw error;
    }
    throw new Error("El servidor devolvió una respuesta inválida.", { cause: error });
  }

  if (!esArregloDeProductos(datos)) {
    throw new Error("El servidor devolvió productos con un formato inválido.");
  }

  return datos;
}