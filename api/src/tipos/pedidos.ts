import type { PoolClient } from "pg";

export interface IdentidadAutenticada {
  usuarioId: number;
  rol: "comprador" | "cooperativa";
}

export interface ProductoSolicitado {
  productoId: number;
  cantidad: number;
}

export interface EntradaConfirmacion {
  productos: ProductoSolicitado[];
}

export interface ProductoBloqueado {
  id: number;
  cooperativaId: number;
  precio: string;
  stock: number;
  activo: boolean;
}

export interface PedidoPersistido {
  id: number;
  compradorId: number;
  cooperativaId: number;
  estado: "recibido";
  confirmadoEn: string;
  preparadoEn: null;
  entregadoEn: null;
}

export interface LineaPedidoPersistida {
  productoId: number;
  cantidad: number;
  precioUnitario: string;
}

export interface LineaPedidoConfirmado {
  productoId: number;
  cantidad: number;
  precioUnitario: string;
  subtotal: string;
}

export interface PedidoConfirmadoDto {
  id: number;
  compradorId: number;
  cooperativaId: number;
  estado: "recibido";
  confirmadoEn: string;
  preparadoEn: null;
  entregadoEn: null;
  moneda: "ARS";
  lineas: LineaPedidoConfirmado[];
  total: string;
}

export type CodigoErrorPedido =
  | "NO_AUTENTICADO"
  | "ROL_NO_AUTORIZADO"
  | "SOLICITUD_INVALIDA"
  | "PRODUCTO_DUPLICADO"
  | "PRODUCTO_NO_ENCONTRADO"
  | "PRODUCTO_NO_DISPONIBLE"
  | "STOCK_INSUFICIENTE"
  | "CONFLICTO_CONCURRENTE"
  | "ERROR_INTERNO";

export interface ErrorNegocioPedidos {
  codigo: CodigoErrorPedido;
  productoId?: number;
}

export interface RepositorioPedidos {
  verificarComprador(cliente: PoolClient, compradorId: number): Promise<"comprador" | "otro" | "inexistente">;
  consultarYBloquearProductos(cliente: PoolClient, productoIds: number[]): Promise<ProductoBloqueado[]>;
  verificarCooperativas(cliente: PoolClient, cooperativaIds: number[]): Promise<number[]>;
  insertarPedido(
    cliente: PoolClient,
    compradorId: number,
    cooperativaId: number,
  ): Promise<PedidoPersistido>;
  insertarLineas(
    cliente: PoolClient,
    pedidoId: number,
    cooperativaId: number,
    lineas: LineaPedidoPersistida[],
  ): Promise<void>;
  descontarStock(
    cliente: PoolClient,
    productoId: number,
    cooperativaId: number,
    cantidad: number,
  ): Promise<boolean>;
}

export type ReintentoCommit = "ninguno";
