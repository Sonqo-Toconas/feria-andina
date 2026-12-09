import type { Pool, PoolClient } from "pg";
import { describe, expect, it, vi } from "vitest";
import { esErrorNegocioPedido } from "../src/errores/pedidos.errores.js";
import { crearServicioPedidos } from "../src/servicios/pedidos.servicio.js";
import type {
  IdentidadAutenticada,
  LineaPedidoPersistida,
  RepositorioPedidos,
} from "../src/tipos/pedidos.js";

function crearEntorno(opciones: {
  rol?: "comprador" | "otro" | "inexistente";
  bloques?: Array<{ id: number; cooperativaId: number; precio: string; stock: number; activo: boolean }>;
  cooperativas?: number[];
  connectError?: Error;
  descuentoFallidoEn?: number;
  insertarLineasError?: Error;
  insertarPedidoError?: Error;
  insertarPedidoFallidoEn?: number;
  beginError?: Error;
  commitError?: Error;
  commitCommand?: string;
  rollbackError?: Error;
} = {}) {
  const operaciones: string[] = [];
  const query = vi.fn(async (sql: string) => {
    operaciones.push(sql);
    if (sql === "BEGIN" && opciones.beginError) throw opciones.beginError;
    if (sql === "COMMIT" && opciones.commitError) throw opciones.commitError;
    if (sql === "ROLLBACK" && opciones.rollbackError) throw opciones.rollbackError;
    return {
      command: sql === "COMMIT" ? opciones.commitCommand ?? "COMMIT" : sql,
      rows: [],
      rowCount: 1,
    };
  });
  const release = vi.fn((_destruir?: boolean) => undefined);
  const cliente = { query, release } as unknown as PoolClient;
  const connect = vi.fn(async () => {
    if (opciones.connectError) throw opciones.connectError;
    return cliente;
  });
  const pool = { connect } as unknown as Pool;

  let siguientePedidoId = 100;
  let pedidosInsertados = 0;
  let descuentosIntentados = 0;
  const verificarComprador = vi.fn(async (_cliente: PoolClient, _usuarioId: number) => opciones.rol ?? "comprador");
  const consultarYBloquearProductos = vi.fn(async (_cliente: PoolClient, _productoIds: number[]) => opciones.bloques ?? [
    { id: 1, cooperativaId: 4, precio: "12.50", stock: 10, activo: true },
  ]);
  const verificarCooperativas = vi.fn(async (_cliente: PoolClient, _cooperativaIds: number[]) => opciones.cooperativas ?? [4]);
  const insertarPedido = vi.fn(async (_cliente: PoolClient, compradorId: number, cooperativaId: number) => {
    pedidosInsertados += 1;
    if (opciones.insertarPedidoError && (opciones.insertarPedidoFallidoEn ?? 1) === pedidosInsertados) {
      throw opciones.insertarPedidoError;
    }
    return {
      id: siguientePedidoId++,
      compradorId,
      cooperativaId,
      estado: "recibido" as const,
      confirmadoEn: "2026-12-09T12:00:00.000Z",
      preparadoEn: null,
      entregadoEn: null,
    };
  });
  const insertarLineas = vi.fn(async (
    _cliente: PoolClient,
    _pedidoId: number,
    _cooperativaId: number,
    _lineas: LineaPedidoPersistida[],
  ) => {
    if (opciones.insertarLineasError) throw opciones.insertarLineasError;
  });
  const descontarStock = vi.fn(async (
    _cliente: PoolClient,
    _productoId: number,
    _cooperativaId: number,
    _cantidad: number,
  ) => {
    descuentosIntentados += 1;
    return opciones.descuentoFallidoEn !== descuentosIntentados;
  });
  const repositorio: RepositorioPedidos = {
    verificarComprador,
    consultarYBloquearProductos,
    verificarCooperativas,
    insertarPedido,
    insertarLineas,
    descontarStock,
  };

  const servicio = crearServicioPedidos(pool, repositorio);
  return {
    servicio,
    cliente,
    query,
    release,
    repositorio,
    verificarComprador,
    consultarYBloquearProductos,
    verificarCooperativas,
    insertarPedido,
    insertarLineas,
    descontarStock,
    connect,
    operaciones,
  };
}

const identidadComprador: IdentidadAutenticada = { usuarioId: 3, rol: "comprador" };
const carritoValido = { productos: [{ productoId: 1, cantidad: 1 }] };

async function obtenerCodigo(promesa: Promise<unknown>): Promise<string | undefined> {
  try {
    await promesa;
  } catch (error) {
    if (esErrorNegocioPedido(error)) return error.codigo;
  }
  return undefined;
}

describe("servicio transaccional de pedidos", () => {
  it("confirma un pedido, devuelve importes exactos y libera después del commit", async () => {
    const entorno = crearEntorno();
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, {
      productos: [{ productoId: 1, cantidad: 2 }],
    })).resolves.toMatchObject({
      pedidos: [{ id: 100, compradorId: 3, cooperativaId: 4, total: "25.00", moneda: "ARS" }],
    });
    expect(entorno.query.mock.calls.map(([sql]) => sql)).toEqual(["BEGIN", "COMMIT"]);
    expect(entorno.release).toHaveBeenCalledWith(false);
    expect(entorno.release.mock.invocationCallOrder[0]).toBeGreaterThan(
      entorno.query.mock.invocationCallOrder[1],
    );
  });

  it("confirma una compra con stock exacto", async () => {
    const entorno = crearEntorno({
      bloques: [{ id: 1, cooperativaId: 4, precio: "12.50", stock: 3, activo: true }],
    });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, {
      productos: [{ productoId: 1, cantidad: 3 }],
    })).resolves.toEqual({ pedidos: [{
      id: 100,
      compradorId: 3,
      cooperativaId: 4,
      estado: "recibido",
      confirmadoEn: "2026-12-09T12:00:00.000Z",
      preparadoEn: null,
      entregadoEn: null,
      moneda: "ARS",
      lineas: [{ productoId: 1, cantidad: 3, precioUnitario: "12.50", subtotal: "37.50" }],
      total: "37.50",
    }] });
    expect(entorno.insertarPedido).toHaveBeenCalledOnce();
    expect(entorno.insertarLineas).toHaveBeenCalledWith(entorno.cliente, 100, 4, [
      { productoId: 1, cantidad: 3, precioUnitario: "12.50" },
    ]);
    expect(entorno.descontarStock).toHaveBeenCalledWith(entorno.cliente, 1, 4, 3);
    expect(entorno.descontarStock).toHaveBeenCalledOnce();
    expect(entorno.operaciones).toEqual(["BEGIN", "COMMIT"]);
    expect(entorno.release).toHaveBeenCalledWith(false);
  });

  it("CB01: rechaza stock cero y no intenta escrituras", async () => {
    const entorno = crearEntorno({
      bloques: [{ id: 1, cooperativaId: 4, precio: "12.50", stock: 0, activo: true }],
    });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "STOCK_INSUFICIENTE", productoId: 1 });
    expect(entorno.insertarPedido).not.toHaveBeenCalled();
    expect(entorno.insertarLineas).not.toHaveBeenCalled();
    expect(entorno.descontarStock).not.toHaveBeenCalled();
    expect(entorno.operaciones).toEqual(["BEGIN", "ROLLBACK"]);
    expect(entorno.operaciones).not.toContain("COMMIT");
  });

  it("CB03: rechaza una unidad por encima del stock sin escribir", async () => {
    const entorno = crearEntorno({
      bloques: [{ id: 1, cooperativaId: 4, precio: "12.50", stock: 3, activo: true }],
    });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, {
      productos: [{ productoId: 1, cantidad: 4 }],
    })).rejects.toMatchObject({ codigo: "STOCK_INSUFICIENTE", productoId: 1 });
    expect(entorno.insertarPedido).not.toHaveBeenCalled();
    expect(entorno.insertarLineas).not.toHaveBeenCalled();
    expect(entorno.descontarStock).not.toHaveBeenCalled();
    expect(entorno.operaciones).toEqual(["BEGIN", "ROLLBACK"]);
    expect(entorno.operaciones).not.toContain("COMMIT");
  });

  it("CB04: rechaza una segunda línea insuficiente antes de escribir la primera", async () => {
    const entorno = crearEntorno({
      bloques: [
        { id: 1, cooperativaId: 4, precio: "1.00", stock: 5, activo: true },
        { id: 2, cooperativaId: 4, precio: "2.00", stock: 0, activo: true },
      ],
    });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, {
      productos: [{ productoId: 1, cantidad: 1 }, { productoId: 2, cantidad: 1 }],
    })).rejects.toMatchObject({ codigo: "STOCK_INSUFICIENTE", productoId: 2 });
    expect(entorno.insertarPedido).not.toHaveBeenCalled();
    expect(entorno.insertarLineas).not.toHaveBeenCalled();
    expect(entorno.descontarStock).not.toHaveBeenCalled();
    expect(entorno.operaciones).toEqual(["BEGIN", "ROLLBACK"]);
  });

  it("CB05: stock insuficiente en otra cooperativa impide todas las escrituras", async () => {
    const entorno = crearEntorno({
      bloques: [
        { id: 1, cooperativaId: 4, precio: "1.00", stock: 5, activo: true },
        { id: 2, cooperativaId: 8, precio: "2.00", stock: 0, activo: true },
      ],
      cooperativas: [4, 8],
    });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, {
      productos: [{ productoId: 1, cantidad: 1 }, { productoId: 2, cantidad: 1 }],
    })).rejects.toMatchObject({ codigo: "STOCK_INSUFICIENTE", productoId: 2 });
    expect(entorno.insertarPedido).not.toHaveBeenCalled();
    expect(entorno.insertarLineas).not.toHaveBeenCalled();
    expect(entorno.descontarStock).not.toHaveBeenCalled();
    expect(entorno.operaciones).toEqual(["BEGIN", "ROLLBACK"]);
  });

  it("CB06: identifica el ID faltante en una respuesta parcial sin escribir", async () => {
    const entorno = crearEntorno({
      bloques: [{ id: 1, cooperativaId: 4, precio: "1.00", stock: 5, activo: true }],
    });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, {
      productos: [{ productoId: 1, cantidad: 1 }, { productoId: 2, cantidad: 1 }],
    })).rejects.toMatchObject({ codigo: "PRODUCTO_NO_ENCONTRADO", productoId: 2 });
    expect(entorno.insertarPedido).not.toHaveBeenCalled();
    expect(entorno.insertarLineas).not.toHaveBeenCalled();
    expect(entorno.descontarStock).not.toHaveBeenCalled();
    expect(entorno.operaciones).toEqual(["BEGIN", "ROLLBACK"]);
  });

  it("CB07: rechaza producto inactivo con stock sin intentar escrituras", async () => {
    const entorno = crearEntorno({
      bloques: [{ id: 1, cooperativaId: 4, precio: "12.50", stock: 5, activo: false }],
    });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "PRODUCTO_NO_DISPONIBLE", productoId: 1 });
    expect(entorno.insertarPedido).not.toHaveBeenCalled();
    expect(entorno.insertarLineas).not.toHaveBeenCalled();
    expect(entorno.descontarStock).not.toHaveBeenCalled();
    expect(entorno.operaciones).toEqual(["BEGIN", "ROLLBACK"]);
  });

  it("confirma varias cooperativas en orden estable", async () => {
    const entorno = crearEntorno({
      bloques: [
        { id: 2, cooperativaId: 8, precio: "1.00", stock: 5, activo: true },
        { id: 1, cooperativaId: 4, precio: "2.00", stock: 5, activo: true },
      ],
      cooperativas: [4, 8],
    });
    const respuesta = await entorno.servicio.confirmarCarrito(identidadComprador, {
      productos: [{ productoId: 2, cantidad: 1 }, { productoId: 1, cantidad: 3 }],
    });
    expect(respuesta.pedidos.map((pedido) => pedido.cooperativaId)).toEqual([4, 8]);
    expect(respuesta.pedidos).toMatchObject([
      {
        id: 100,
        cooperativaId: 4,
        lineas: [{ productoId: 1, cantidad: 3, precioUnitario: "2.00", subtotal: "6.00" }],
        total: "6.00",
      },
      {
        id: 101,
        cooperativaId: 8,
        lineas: [{ productoId: 2, cantidad: 1, precioUnitario: "1.00", subtotal: "1.00" }],
        total: "1.00",
      },
    ]);
    expect(entorno.insertarPedido).toHaveBeenCalledTimes(2);
    expect(entorno.insertarLineas).toHaveBeenNthCalledWith(1,
      entorno.cliente, 100, 4, [{ productoId: 1, cantidad: 3, precioUnitario: "2.00" }]);
    expect(entorno.insertarLineas).toHaveBeenNthCalledWith(2,
      entorno.cliente, 101, 8, [{ productoId: 2, cantidad: 1, precioUnitario: "1.00" }]);
    expect(entorno.descontarStock).toHaveBeenNthCalledWith(1,
      entorno.cliente, 1, 4, 3);
    expect(entorno.descontarStock).toHaveBeenNthCalledWith(2,
      entorno.cliente, 2, 8, 1);
    expect(entorno.descontarStock).toHaveBeenCalledTimes(2);
    expect(entorno.connect).toHaveBeenCalledOnce();
    expect(entorno.operaciones).toEqual(["BEGIN", "COMMIT"]);
    expect(entorno.release).toHaveBeenCalledWith(false);
  });

  it("CB11: confirma precio cero con subtotal cero y descuenta stock", async () => {
    const entorno = crearEntorno({
      bloques: [{ id: 1, cooperativaId: 4, precio: "0.00", stock: 2, activo: true }],
    });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .resolves.toMatchObject({
        pedidos: [{ total: "0.00", lineas: [{ subtotal: "0.00", precioUnitario: "0.00" }] }],
      });
    expect(entorno.insertarLineas).toHaveBeenCalledWith(entorno.cliente, 100, 4, [
      { productoId: 1, cantidad: 1, precioUnitario: "0.00" },
    ]);
    expect(entorno.descontarStock).toHaveBeenCalledWith(entorno.cliente, 1, 4, 1);
    expect(entorno.descontarStock).toHaveBeenCalledOnce();
    expect(entorno.operaciones).toEqual(["BEGIN", "COMMIT"]);
  });

  it("CB12: rechaza producto duplicado antes de adquirir conexión", async () => {
    const entorno = crearEntorno();
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, {
      productos: [{ productoId: 1, cantidad: 1 }, { productoId: 1, cantidad: 2 }],
    })).rejects.toMatchObject({ codigo: "PRODUCTO_DUPLICADO", productoId: 1 });
    expect(entorno.connect).not.toHaveBeenCalled();
    expect(entorno.insertarPedido).not.toHaveBeenCalled();
    expect(entorno.insertarLineas).not.toHaveBeenCalled();
    expect(entorno.descontarStock).not.toHaveBeenCalled();
  });

  it("CB20: consume solo una unidad cuando queda stock parcial", async () => {
    const entorno = crearEntorno({
      bloques: [{ id: 1, cooperativaId: 4, precio: "12.50", stock: 2, activo: true }],
    });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .resolves.toMatchObject({ pedidos: [{ lineas: [{ productoId: 1, cantidad: 1 }] }] });
    expect(entorno.descontarStock).toHaveBeenCalledWith(entorno.cliente, 1, 4, 1);
    expect(entorno.descontarStock).toHaveBeenCalledOnce();
    expect(entorno.operaciones).toEqual(["BEGIN", "COMMIT"]);
  });

  it.each([-1, 1.5])("CB21: rechaza cantidad inválida %s antes de conectar", async (cantidad) => {
    const entorno = crearEntorno();
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, {
      productos: [{ productoId: 1, cantidad }],
    })).rejects.toMatchObject({ codigo: "SOLICITUD_INVALIDA" });
    expect(entorno.connect).not.toHaveBeenCalled();
    expect(entorno.insertarPedido).not.toHaveBeenCalled();
    expect(entorno.insertarLineas).not.toHaveBeenCalled();
    expect(entorno.descontarStock).not.toHaveBeenCalled();
  });

  it("rechaza productos inexistentes, inactivos y con stock insuficiente", async () => {
    await expect(crearEntorno({ bloques: [] }).servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "PRODUCTO_NO_ENCONTRADO" });
    await expect(crearEntorno({
      bloques: [{ id: 1, cooperativaId: 4, precio: "1.00", stock: 2, activo: false }],
    }).servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "PRODUCTO_NO_DISPONIBLE" });
    await expect(crearEntorno({
      bloques: [{ id: 1, cooperativaId: 4, precio: "1.00", stock: 0, activo: true }],
    }).servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "STOCK_INSUFICIENTE" });
  });

  it("verifica comprador y rol real en PostgreSQL", async () => {
    await expect(crearEntorno({ rol: "inexistente" }).servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "NO_AUTENTICADO" });
    await expect(crearEntorno({ rol: "otro" }).servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "ROL_NO_AUTORIZADO" });
  });

  it("rechaza identidad ausente, inválida o fuera de INTEGER antes de conectar", async () => {
    const entorno = crearEntorno();
    await expect(obtenerCodigo(entorno.servicio.confirmarCarrito(null, carritoValido)))
      .resolves.toBe("NO_AUTENTICADO");
    const identidadFueraDeRango = { usuarioId: 2_147_483_648, rol: "comprador" } as IdentidadAutenticada;
    await expect(obtenerCodigo(entorno.servicio.confirmarCarrito(identidadFueraDeRango, carritoValido)))
      .resolves.toBe("NO_AUTENTICADO");
    const identidadMalformada = { usuarioId: 3, rol: "desconocido" } as unknown as IdentidadAutenticada;
    await expect(obtenerCodigo(entorno.servicio.confirmarCarrito(identidadMalformada, carritoValido)))
      .resolves.toBe("NO_AUTENTICADO");
    expect(entorno.connect).not.toHaveBeenCalled();
  });

  it("rechaza rol cooperativa antes de validar el carrito o adquirir conexión", async () => {
    const entorno = crearEntorno();
    await expect(entorno.servicio.confirmarCarrito(
      { usuarioId: 3, rol: "cooperativa" },
      { productos: [] },
    )).rejects.toMatchObject({ codigo: "ROL_NO_AUTORIZADO" });
    expect(entorno.connect).not.toHaveBeenCalled();
  });

  it("rechaza una cooperativa propietaria con rol incorrecto", async () => {
    const entorno = crearEntorno({ cooperativas: [] });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "ROL_NO_AUTORIZADO" });
    expect(entorno.query.mock.calls.map(([sql]) => sql)).toEqual(["BEGIN", "ROLLBACK"]);
    expect(entorno.release).toHaveBeenCalledWith(false);
  });

  it("no adquiere conexión si pool.connect falla", async () => {
    const entorno = crearEntorno({ connectError: new Error("pool no disponible") });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "ERROR_INTERNO" });
    expect(entorno.query).not.toHaveBeenCalled();
    expect(entorno.release).not.toHaveBeenCalled();
  });

  it("destruye el cliente si falla BEGIN", async () => {
    const entorno = crearEntorno({ beginError: new Error("begin roto") });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "ERROR_INTERNO" });
    expect(entorno.query.mock.calls.map(([sql]) => sql)).toEqual(["BEGIN"]);
    expect(entorno.release).toHaveBeenCalledWith(true);
  });

  it("hace rollback ante fallo al insertar líneas y no responde exitosamente", async () => {
    const entorno = crearEntorno({ insertarLineasError: new Error("fallo SQL") });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "ERROR_INTERNO" });
    expect(entorno.operaciones).toEqual(["BEGIN", "ROLLBACK"]);
    expect(entorno.release).toHaveBeenCalledWith(false);
  });

  it("hace rollback y libera normalmente si falla la primera inserción de pedido", async () => {
    const entorno = crearEntorno({ insertarPedidoError: new Error("fallo inesperado") });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "ERROR_INTERNO" });
    expect(entorno.operaciones).toEqual(["BEGIN", "ROLLBACK"]);
    expect(entorno.operaciones).not.toContain("COMMIT");
    expect(entorno.insertarPedido).toHaveBeenCalledTimes(1);
    expect(entorno.insertarLineas).not.toHaveBeenCalled();
    expect(entorno.descontarStock).not.toHaveBeenCalled();
    expect(entorno.release).toHaveBeenCalledWith(false);
  });

  it("hace rollback si falla el segundo pedido de un carrito con varias cooperativas", async () => {
    const entorno = crearEntorno({
      bloques: [
        { id: 1, cooperativaId: 4, precio: "1.00", stock: 2, activo: true },
        { id: 2, cooperativaId: 8, precio: "2.00", stock: 2, activo: true },
      ],
      cooperativas: [4, 8],
      insertarPedidoError: new Error("segundo pedido falla"),
      insertarPedidoFallidoEn: 2,
    });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, {
      productos: [{ productoId: 1, cantidad: 1 }, { productoId: 2, cantidad: 1 }],
    })).rejects.toMatchObject({ codigo: "ERROR_INTERNO" });
    expect(entorno.insertarPedido).toHaveBeenCalledTimes(2);
    expect(entorno.operaciones).toEqual(["BEGIN", "ROLLBACK"]);
    expect(entorno.release).toHaveBeenCalledWith(false);
  });

  it("hace rollback si falla el segundo descuento después del primero", async () => {
    const entorno = crearEntorno({
      bloques: [
        { id: 1, cooperativaId: 4, precio: "1.00", stock: 2, activo: true },
        { id: 2, cooperativaId: 4, precio: "2.00", stock: 2, activo: true },
      ],
      descuentoFallidoEn: 2,
    });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, {
      productos: [{ productoId: 1, cantidad: 1 }, { productoId: 2, cantidad: 1 }],
    })).rejects.toMatchObject({ codigo: "CONFLICTO_CONCURRENTE" });
    expect(entorno.repositorio.descontarStock).toHaveBeenCalledTimes(2);
    expect(entorno.operaciones).toEqual(["BEGIN", "ROLLBACK"]);
    expect(entorno.release).toHaveBeenCalledWith(false);
  });

  it("destruye el cliente si COMMIT falla aunque ROLLBACK responda", async () => {
    const entorno = crearEntorno({ commitError: new Error("commit incierto") });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "ERROR_INTERNO" });
    expect(entorno.operaciones).toEqual(["BEGIN", "COMMIT", "ROLLBACK"]);
    expect(entorno.release).toHaveBeenCalledWith(true);
  });

  it("no considera confirmado un COMMIT cuyo resultado indica ROLLBACK", async () => {
    const entorno = crearEntorno({ commitCommand: "ROLLBACK" });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "ERROR_INTERNO" });
    expect(entorno.operaciones).toEqual(["BEGIN", "COMMIT", "ROLLBACK"]);
    expect(entorno.release).toHaveBeenCalledWith(true);
  });

  it("conserva el error de negocio si también falla ROLLBACK", async () => {
    const entorno = crearEntorno({ descuentoFallidoEn: 1, rollbackError: new Error("rollback roto") });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "CONFLICTO_CONCURRENTE" });
    expect(entorno.release).toHaveBeenCalledWith(true);
  });

  it("usa exactamente el mismo cliente en todas las operaciones del repositorio", async () => {
    const entorno = crearEntorno();
    await entorno.servicio.confirmarCarrito(identidadComprador, carritoValido);
    expect(entorno.verificarComprador).toHaveBeenCalledOnce();
    expect(entorno.consultarYBloquearProductos).toHaveBeenCalledOnce();
    expect(entorno.verificarCooperativas).toHaveBeenCalledOnce();
    expect(entorno.insertarPedido).toHaveBeenCalledOnce();
    expect(entorno.insertarLineas).toHaveBeenCalledOnce();
    expect(entorno.descontarStock).toHaveBeenCalledOnce();
    expect(entorno.connect).toHaveBeenCalledOnce();
    const clientesUsados = [
      ...entorno.verificarComprador.mock.calls.map(([cliente]) => cliente),
      ...entorno.consultarYBloquearProductos.mock.calls.map(([cliente]) => cliente),
      ...entorno.verificarCooperativas.mock.calls.map(([cliente]) => cliente),
      ...entorno.insertarPedido.mock.calls.map(([cliente]) => cliente),
      ...entorno.insertarLineas.mock.calls.map(([cliente]) => cliente),
      ...entorno.descontarStock.mock.calls.map(([cliente]) => cliente),
    ];
    expect(clientesUsados.length).toBeGreaterThan(0);
    expect(clientesUsados.every((cliente) => cliente === entorno.cliente)).toBe(true);
  });

  it("no ejecuta COMMIT ni devuelve respuesta exitosa cuando falla una operación previa", async () => {
    const entorno = crearEntorno({ insertarLineasError: new Error("fallo previo al commit") });
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, carritoValido))
      .rejects.toMatchObject({ codigo: "ERROR_INTERNO" });
    expect(entorno.operaciones).not.toContain("COMMIT");
    expect(entorno.operaciones).toEqual(["BEGIN", "ROLLBACK"]);
  });

  it("rechaza entrada inválida antes de adquirir conexión", async () => {
    const entorno = crearEntorno();
    await expect(entorno.servicio.confirmarCarrito(identidadComprador, { productos: [] }))
      .rejects.toMatchObject({ codigo: "SOLICITUD_INVALIDA" });
    expect(entorno.connect).not.toHaveBeenCalled();
  });
});