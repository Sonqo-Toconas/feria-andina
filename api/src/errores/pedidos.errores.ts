import type { CodigoErrorPedido } from "../tipos/pedidos.js";

export class ErrorNegocioPedido extends Error {
  readonly codigo: CodigoErrorPedido;
  readonly productoId?: number;

  constructor(codigo: CodigoErrorPedido, productoId?: number) {
    super(codigo);
    this.name = "ErrorNegocioPedido";
    this.codigo = codigo;
    this.productoId = productoId;
  }
}

export function esErrorNegocioPedido(error: unknown): error is ErrorNegocioPedido {
  return error instanceof ErrorNegocioPedido;
}
