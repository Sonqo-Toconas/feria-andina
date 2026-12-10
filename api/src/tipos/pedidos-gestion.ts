import type { IdentidadAutenticada } from "./pedidos.js";

export type EstadoPedido = "recibido" | "preparado" | "entregado";

export interface LineaPedidoGestion {
  productoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: string;
  subtotal: string;
}

export interface PedidoGestion {
  id: number;
  compradorId: number;
  cooperativaId: number;
  estado: EstadoPedido;
  confirmadoEn: string;
  preparadoEn: string | null;
  entregadoEn: string | null;
  moneda: "ARS";
  lineas: LineaPedidoGestion[];
  total: string;
}

export interface ServicioGestionPedidos {
  listarPedidos(identidad: IdentidadAutenticada): Promise<PedidoGestion[]>;
  obtenerPedido(identidad: IdentidadAutenticada, pedidoId: number): Promise<PedidoGestion | null>;
  actualizarEstado(
    identidad: IdentidadAutenticada,
    pedidoId: number,
    datos: unknown,
  ): Promise<PedidoGestion>;
}