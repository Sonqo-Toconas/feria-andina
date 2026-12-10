export interface UsuarioSesion {
  usuarioId: number;
  nombre: string;
  email: string;
  rol: "cooperativa" | "comprador";
}

export interface LineaPedido {
  productoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: string;
  subtotal: string;
}

export interface Pedido {
  id: number;
  compradorId: number;
  cooperativaId: number;
  estado: "recibido" | "preparado" | "entregado";
  confirmadoEn: string;
  preparadoEn: string | null;
  entregadoEn: string | null;
  moneda: "ARS";
  lineas: LineaPedido[];
  total: string;
}

export interface ProductoGestion {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: string;
  stock: number;
  activo: boolean;
}

export interface DatosProducto {
  nombre: string;
  descripcion: string;
  precio: string;
  stock: number;
}

export interface ResumenVentas {
  unidadesVendidas: string;
  importeTotal: string;
  productos: Array<{ productoId: number; nombre: string; unidades: string; importe: string }>;
  meses: Array<{ mes: string; unidades: string; importe: string }>;
}

export class ErrorApi extends Error {
  constructor(mensaje: string, readonly estado: number) {
    super(mensaje);
  }
}

async function solicitar<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(ruta, {
      ...opciones,
      credentials: "same-origin",
      headers: {
        ...(opciones.body ? { "Content-Type": "application/json" } : {}),
        ...opciones.headers,
      },
    });
  } catch (error) {
    throw new Error("No se pudo conectar con Feria Andina.", { cause: error });
  }

  if (respuesta.status === 204) return undefined as T;
  let cuerpo: unknown;
  try {
    cuerpo = await respuesta.json();
  } catch (error) {
    throw new Error("El servidor devolvió una respuesta inválida.", { cause: error });
  }

  if (!respuesta.ok) {
    let mensaje = "La operación no pudo completarse.";
    if (typeof cuerpo === "object" && cuerpo !== null && "error" in cuerpo) {
      const error = cuerpo.error;
      if (typeof error === "string") mensaje = error;
      if (typeof error === "object" && error !== null && "message" in error
        && typeof error.message === "string") mensaje = error.message;
    }
    throw new ErrorApi(mensaje, respuesta.status);
  }
  return cuerpo as T;
}

export async function obtenerSesion(): Promise<UsuarioSesion | null> {
  try {
    const respuesta = await solicitar<{ data: { usuario: UsuarioSesion } }>("/api/auth/me");
    return respuesta.data.usuario;
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === 401) return null;
    throw error;
  }
}

export async function iniciarSesion(email: string, contrasena: string): Promise<UsuarioSesion> {
  const respuesta = await solicitar<{ data: { usuario: UsuarioSesion } }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, contrasena }),
  });
  return respuesta.data.usuario;
}

export function cerrarSesion(): Promise<void> {
  return solicitar<void>("/api/auth/logout", { method: "POST" });
}

export async function listarProductosPropios(): Promise<ProductoGestion[]> {
  const respuesta = await solicitar<{ data: { productos: ProductoGestion[] } }>("/api/productos/propios");
  return respuesta.data.productos;
}

export async function guardarProducto(datos: DatosProducto, productoId?: number): Promise<ProductoGestion> {
  const ruta = productoId === undefined ? "/api/productos" : `/api/productos/${productoId}`;
  const metodo = productoId === undefined ? "POST" : "PATCH";
  const respuesta = await solicitar<{ data: { producto: ProductoGestion } }>(ruta, {
    method: metodo,
    body: JSON.stringify(datos),
  });
  return respuesta.data.producto;
}

export function desactivarProducto(productoId: number): Promise<void> {
  return solicitar<void>(`/api/productos/${productoId}`, { method: "DELETE" });
}

export async function listarPedidos(): Promise<Pedido[]> {
  const respuesta = await solicitar<{ data: { pedidos: Pedido[] } }>("/api/pedidos");
  return respuesta.data.pedidos;
}

export async function actualizarEstadoPedido(
  pedidoId: number,
  estado: Pedido["estado"],
): Promise<Pedido> {
  const respuesta = await solicitar<{ data: { pedido: Pedido } }>(`/api/pedidos/${pedidoId}/estado`, {
    method: "PATCH",
    body: JSON.stringify({ estado }),
  });
  return respuesta.data.pedido;
}

export async function obtenerVentas(desde: string, hasta: string): Promise<ResumenVentas> {
  const parametros = new URLSearchParams({ desde, hasta });
  const respuesta = await solicitar<{ data: ResumenVentas }>(`/api/ventas?${parametros}`);
  return respuesta.data;
}

export async function confirmarPedido(
  productos: Array<{ productoId: number; cantidad: number }>,
): Promise<Pedido[]> {
  const respuesta = await solicitar<{ data: { pedidos: Pedido[] } }>("/api/pedidos", {
    method: "POST",
    body: JSON.stringify({ productos }),
  });
  return respuesta.data.pedidos;
}