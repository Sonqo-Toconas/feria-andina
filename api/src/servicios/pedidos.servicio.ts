import type { Pool, PoolClient } from "pg";
import { ErrorNegocioPedido, esErrorNegocioPedido } from "../errores/pedidos.errores.js";
import type {
  EntradaConfirmacion,
  IdentidadAutenticada,
  LineaPedidoConfirmado,
  PedidoConfirmadoDto,
  RepositorioPedidos,
  ProductoBloqueado,
} from "../tipos/pedidos.js";
import { validarEntradaConfirmacion } from "../validaciones/pedidos.validacion.js";
import {
  centavosAStringDecimal,
  multiplicarCentavosPorCantidad,
  precioDecimalACentavos,
  sumarCentavos,
} from "../utilidades/importes.js";

const MAXIMO_ENTERO_POSTGRES = 2_147_483_647;

export interface ServicioPedidos {
  confirmarCarrito(
    identidad: IdentidadAutenticada | null | undefined,
    datos: unknown,
  ): Promise<{ pedidos: PedidoConfirmadoDto[] }>;
}

export function crearServicioPedidos(
  pool: Pool,
  repositorio: RepositorioPedidos,
): ServicioPedidos {
  return {
    async confirmarCarrito(identidad, datos) {
      if (
        identidad === null
        || identidad === undefined
        || typeof identidad !== "object"
        || !Number.isInteger(identidad.usuarioId)
        || !Number.isFinite(identidad.usuarioId)
        || identidad.usuarioId < 1
        || identidad.usuarioId > MAXIMO_ENTERO_POSTGRES
        || (identidad.rol !== "comprador" && identidad.rol !== "cooperativa")
      ) {
        throw new ErrorNegocioPedido("NO_AUTENTICADO");
      }
      if (identidad.rol !== "comprador") {
        throw new ErrorNegocioPedido("ROL_NO_AUTORIZADO");
      }

      let entrada: EntradaConfirmacion;
      try {
        entrada = validarEntradaConfirmacion(datos);
      } catch (error) {
        throw error;
      }

      let cliente: PoolClient | null = null;
      let transaccionIniciada = false;
      let commitConfirmado = false;
      let commitIntentado = false;
      let destruirCliente = false;

      try {
        cliente = await pool.connect();

        try {
          await cliente.query("BEGIN");
          transaccionIniciada = true;
        } catch (error) {
          destruirCliente = true;
          throw error;
        }

        const rolComprador = await repositorio.verificarComprador(
          cliente,
          identidad.usuarioId,
        );
        if (rolComprador === "inexistente") {
          throw new ErrorNegocioPedido("NO_AUTENTICADO");
        }
        if (rolComprador !== "comprador") {
          throw new ErrorNegocioPedido("ROL_NO_AUTORIZADO");
        }

        const idsOrdenados = entrada.productos
          .map((producto) => producto.productoId)
          .sort((a, b) => a - b);
        const bloques = await repositorio.consultarYBloquearProductos(cliente, idsOrdenados);

        const bloquesPorId = new Map<number, ProductoBloqueado>();
        for (const bloque of bloques) {
          bloquesPorId.set(bloque.id, bloque);
        }

        for (const solicitado of entrada.productos) {
          const bloque = bloquesPorId.get(solicitado.productoId);
          if (!bloque) {
            throw new ErrorNegocioPedido("PRODUCTO_NO_ENCONTRADO", solicitado.productoId);
          }
          if (!bloque.activo) {
            throw new ErrorNegocioPedido("PRODUCTO_NO_DISPONIBLE", solicitado.productoId);
          }
        }

        const cooperativaIds = [...new Set(
          entrada.productos.map((producto) => {
            const bloque = bloquesPorId.get(producto.productoId);
            return bloque?.cooperativaId;
          }).filter((id): id is number => id !== undefined),
        )].sort((a, b) => a - b);

        const cooperativasValidas = await repositorio.verificarCooperativas(cliente, cooperativaIds);
        const cooperativasValidasSet = new Set(cooperativasValidas);
        for (const cooperativaId of cooperativaIds) {
          if (!cooperativasValidasSet.has(cooperativaId)) {
            throw new ErrorNegocioPedido("ROL_NO_AUTORIZADO");
          }
        }

        for (const solicitado of entrada.productos) {
          const bloque = bloquesPorId.get(solicitado.productoId);
          if (bloque && solicitado.cantidad > bloque.stock) {
            throw new ErrorNegocioPedido("STOCK_INSUFICIENTE", solicitado.productoId);
          }
        }

        const pedidosConfirmados: PedidoConfirmadoDto[] = [];
        const operacionesPendientes: Array<{
          pedidoId: number;
          cooperativaId: number;
          lineas: Array<{ productoId: number; cantidad: number }>;
        }> = [];

        for (const cooperativaId of cooperativaIds) {
          const solicitadosDeCooperativa = entrada.productos
            .filter((solicitado) => {
              const bloque = bloquesPorId.get(solicitado.productoId);
              return bloque?.cooperativaId === cooperativaId;
            })
            .sort((a, b) => a.productoId - b.productoId);

          const pedido = await repositorio.insertarPedido(
            cliente,
            identidad.usuarioId,
            cooperativaId,
          );

          const lineasConImportes: LineaPedidoConfirmado[] = [];
          const subtotales: bigint[] = [];

          for (const solicitado of solicitadosDeCooperativa) {
            const bloque = bloquesPorId.get(solicitado.productoId);
            if (!bloque) {
              throw new ErrorNegocioPedido("PRODUCTO_NO_ENCONTRADO", solicitado.productoId);
            }

            const centavos = precioDecimalACentavos(bloque.precio);
            const subtotal = multiplicarCentavosPorCantidad(centavos, solicitado.cantidad);
            subtotales.push(subtotal);
            lineasConImportes.push({
              productoId: solicitado.productoId,
              cantidad: solicitado.cantidad,
              precioUnitario: centavosAStringDecimal(centavos),
              subtotal: centavosAStringDecimal(subtotal),
            });
          }

          await repositorio.insertarLineas(
            cliente,
            pedido.id,
            cooperativaId,
            lineasConImportes.map((linea) => ({
              productoId: linea.productoId,
              cantidad: linea.cantidad,
              precioUnitario: linea.precioUnitario,
            })),
          );

          pedidosConfirmados.push({
            id: pedido.id,
            compradorId: pedido.compradorId,
            cooperativaId: pedido.cooperativaId,
            estado: "recibido",
            confirmadoEn: pedido.confirmadoEn,
            preparadoEn: null,
            entregadoEn: null,
            moneda: "ARS",
            lineas: lineasConImportes,
            total: centavosAStringDecimal(sumarCentavos(subtotales)),
          });

          operacionesPendientes.push({
            pedidoId: pedido.id,
            cooperativaId,
            lineas: solicitadosDeCooperativa.map((solicitado) => ({
              productoId: solicitado.productoId,
              cantidad: solicitado.cantidad,
            })),
          });
        }

        for (const operacion of operacionesPendientes) {
          for (const linea of operacion.lineas.sort((a, b) => a.productoId - b.productoId)) {
            const actualizado = await repositorio.descontarStock(
              cliente,
              linea.productoId,
              operacion.cooperativaId,
              linea.cantidad,
            );
            if (!actualizado) {
              throw new ErrorNegocioPedido("CONFLICTO_CONCURRENTE", linea.productoId);
            }
          }
        }

        commitIntentado = true;
        const resultadoCommit = await cliente.query("COMMIT");
        if (resultadoCommit.command !== "COMMIT") {
          destruirCliente = true;
          throw new Error("PostgreSQL no confirmó el COMMIT");
        }
        commitConfirmado = true;
        return { pedidos: pedidosConfirmados };
      } catch (error) {
        if (commitIntentado && !commitConfirmado) {
          destruirCliente = true;
        }
        if (transaccionIniciada && !commitConfirmado) {
          try {
            const resultadoRollback = await cliente?.query("ROLLBACK");
            if (resultadoRollback?.command !== "ROLLBACK") {
              destruirCliente = true;
            }
          } catch {
            destruirCliente = true;
          }
        }

        if (esErrorNegocioPedido(error)) {
          throw error;
        }
        throw new ErrorNegocioPedido("ERROR_INTERNO");
      } finally {
        if (cliente) {
          cliente.release(destruirCliente);
        }
      }
    },
  };
}
