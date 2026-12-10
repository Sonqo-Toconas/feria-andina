import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import type { Pool, PoolClient } from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { crearApp } from "../../src/app.js";
import { cerrarPool } from "../../src/config/baseDatos.js";
import { cargarEntorno } from "../../src/config/entorno.js";
import { ErrorNegocioPedido } from "../../src/errores/pedidos.errores.js";
import type { ResolverIdentidadAutenticada } from "../../src/middleware/pedidos.middleware.js";
import { crearRepositorioPedidos } from "../../src/repositorios/pedidos.repositorio.js";
import { crearRepositorioGestionPedidos } from "../../src/repositorios/pedidos-gestion.repositorio.js";
import { crearRepositorioProductos } from "../../src/repositorios/productos.repositorio.js";
import { crearRepositorioVentas } from "../../src/repositorios/ventas.repositorio.js";
import { crearServicioPedidos } from "../../src/servicios/pedidos.servicio.js";
import { crearServicioGestionPedidos } from "../../src/servicios/pedidos-gestion.servicio.js";
import { crearServicioVentas } from "../../src/servicios/ventas.servicio.js";
import type {
  IdentidadAutenticada,
  PedidoConfirmadoDto,
  RepositorioPedidos,
} from "../../src/tipos/pedidos.js";
import type { ServicioPedidos } from "../../src/servicios/pedidos.servicio.js";
import { crearPoolIntegracion } from "./poolIntegracion.js";

const directorioTests = dirname(fileURLToPath(import.meta.url));
const rutaEntornoIntegracion = resolve(directorioTests, "../../.env.test");

let pool: Pool | undefined;

const LIMITE_CONSULTA_MS = 5000;
const LIMITE_BARRERA_MS = 5000;
const LIMITE_BARRERA_PRIMERA_MS = 15000;
const LIMITE_SOLICITUD_MS = 30000;
const LIMITE_DRENAJE_MS = 17000;
const limiteHttp = { response: LIMITE_SOLICITUD_MS, deadline: LIMITE_SOLICITUD_MS };

const compradorIds = new Set<number>();
const cooperativaIds = new Set<number>();
const productoIds = new Set<number>();
const operacionesServicioPendientes = new Set<Promise<unknown>>();

function cargarConfiguracionIntegracion() {
  let variables: Readonly<Record<string, string | undefined>>;
  try {
    variables = parseEnv(readFileSync(rutaEntornoIntegracion, "utf8"));
  } catch {
    throw new Error("No se pudo cargar api/.env.test para la integración.");
  }

  let configuracion: ReturnType<typeof cargarEntorno>;
  try {
    configuracion = cargarEntorno(variables);
  } catch {
    throw new Error("La configuración de integración no es válida.");
  }

  if (
    configuracion.nodeEnv !== "test" ||
    configuracion.dbHost !== "127.0.0.1" ||
    configuracion.dbPort !== 5432 ||
    configuracion.dbName !== "feria_andina_test" ||
    configuracion.dbUser !== "feria_test"
  ) {
    throw new Error("La configuración de integración no es válida.");
  }
  return configuracion;
}

function exigir(condicion: boolean, mensaje: string): asserts condicion {
  if (!condicion) throw new Error(mensaje);
}

async function crearCuenta(
  rol: "comprador" | "cooperativa",
  etiqueta: string,
): Promise<number> {
  if (!pool) throw new Error("Pool no preparado.");
  const sufijo = randomUUID();
  const resultado = await pool.query<{ id: number }>(
    `INSERT INTO usuarios (nombre, email, contrasena_hash, rol)
     VALUES ($1, $2, 'hash-solo-prueba', $3)
     RETURNING id`,
    [`Integración ${etiqueta} ${sufijo}`, `integracion.${sufijo}@example.test`, rol],
  );
  const id = resultado.rows[0]?.id;
  exigir(typeof id === "number", "No se obtuvo el ID de la cuenta de prueba.");
  if (rol === "comprador") compradorIds.add(id);
  else cooperativaIds.add(id);
  return id;
}

async function crearProducto(
  cooperativaId: number,
  nombre: string,
  precio: string,
  stock: number,
  activo = true,
): Promise<number> {
  if (!pool) throw new Error("Pool no preparado.");
  const sufijo = randomUUID();
  const resultado = await pool.query<{ id: number }>(
    `INSERT INTO productos
       (cooperativa_id, nombre, descripcion, precio, stock, activo)
     VALUES ($1, $2, 'fixture exclusiva de integración', $3::NUMERIC(12,2), $4, $5)
     RETURNING id`,
    [cooperativaId, `${nombre} ${sufijo}`, precio, stock, activo],
  );
  const id = resultado.rows[0]?.id;
  exigir(typeof id === "number", "No se obtuvo el ID del producto de prueba.");
  productoIds.add(id);
  return id;
}

async function consultarStock(productoId: number): Promise<number> {
  if (!pool) throw new Error("Pool no preparado.");
  const resultado = await pool.query<{ stock: number }>(
    "SELECT stock FROM productos WHERE id = $1",
    [productoId],
  );
  exigir(resultado.rows.length === 1, "El producto de prueba no existe.");
  return resultado.rows[0].stock;
}

async function contarEscriturasFixture(compradoresEscenario: number[]): Promise<{ pedidos: number; detalles: number }> {
  if (!pool) throw new Error("Pool no preparado.");
  if (compradoresEscenario.length === 0) return { pedidos: 0, detalles: 0 };

  const pedidos = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::INTEGER AS total
     FROM pedidos
     WHERE comprador_id = ANY($1::INTEGER[])`,
    [compradoresEscenario],
  );
  const detalles = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::INTEGER AS total
     FROM detalle_pedido d
     JOIN pedidos p ON p.id = d.pedido_id
     WHERE p.comprador_id = ANY($1::INTEGER[])`,
    [compradoresEscenario],
  );
  return { pedidos: pedidos.rows[0]?.total ?? 0, detalles: detalles.rows[0]?.total ?? 0 };
}

async function esperarPromesaAcotada(
  promesa: Promise<void>,
  limiteMs: number,
): Promise<void> {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      promesa,
      new Promise<never>((_resolver, rechazar) => {
        temporizador = setTimeout(() => rechazar(new Error("Barreras concurrentes agotadas.")), limiteMs);
      }),
    ]);
  } finally {
    if (temporizador) clearTimeout(temporizador);
  }
}

async function obtenerPid(cliente: PoolClient): Promise<number> {
  const resultado = await cliente.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
  const pid = resultado.rows[0]?.pid;
  exigir(typeof pid === "number", "No se pudo obtener el PID de PostgreSQL.");
  return pid;
}

async function obtenerAislamiento(cliente: PoolClient): Promise<string> {
  const resultado = await cliente.query<{ aislamiento: string }>(
    "SELECT current_setting('transaction_isolation') AS aislamiento",
  );
  const aislamiento = resultado.rows[0]?.aislamiento;
  exigir(typeof aislamiento === "string", "No se pudo consultar el aislamiento de la transacción.");
  return aislamiento.toUpperCase();
}

function instrumentarServicio(servicio: ServicioPedidos): ServicioPedidos {
  const confirmarCarrito = servicio.confirmarCarrito.bind(servicio);
  servicio.confirmarCarrito = (identidad, datos) => {
    const operacion = confirmarCarrito(identidad, datos);
    operacionesServicioPendientes.add(operacion);
    void operacion.then(
      () => operacionesServicioPendientes.delete(operacion),
      () => operacionesServicioPendientes.delete(operacion),
    );
    return operacion;
  };
  return servicio;
}

async function esperarOperacionesServicio(): Promise<void> {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_resolver, rechazar) => {
    temporizador = setTimeout(
      () => rechazar(new Error("No se pudo garantizar el fin de las operaciones del servicio.")),
      LIMITE_DRENAJE_MS,
    );
  });
  try {
    while (operacionesServicioPendientes.size > 0) {
      await Promise.race([Promise.allSettled([...operacionesServicioPendientes]), limite]);
    }
  } finally {
    if (temporizador) clearTimeout(temporizador);
  }
}

function iniciarSolicitud<T>(
  solicitudes: Promise<unknown>[],
  rechazos: unknown[],
  solicitud: Promise<T>,
): Promise<T> {
  solicitudes.push(solicitud);
  void solicitud.then(undefined, (error) => { rechazos.push(error); });
  return solicitud;
}

async function esperarSolicitudes(
  solicitudes: Promise<unknown>[],
  rechazos: unknown[],
): Promise<void> {
  const resultados = await Promise.allSettled(solicitudes);
  const errores: unknown[] = [];
  if (rechazos.length > 0) {
    errores.push(new AggregateError(
      rechazos,
      "Una o más solicitudes HTTP iniciadas fallaron.",
    ));
  }
  if (!resultados.every((resultado) => resultado.status === "fulfilled")) {
    errores.push(new Error("Falló una solicitud HTTP iniciada."));
  }
  try {
    await esperarOperacionesServicio();
  } catch (error) {
    errores.push(error);
  }
  if (errores.length > 0) {
    throw new AggregateError(errores, "No se pudo completar de forma segura el drenaje HTTP/servicio.");
  }
}

async function ejecutarTransaccionPrueba<T>(
  operacion: (cliente: PoolClient) => Promise<T>,
): Promise<T> {
  if (!pool) throw new Error("Pool no preparado.");
  const cliente = await pool.connect();
  let liberarCliente = true;
  let transaccionIniciada = false;
  let errorPrincipal: unknown;
  let hayErrorPrincipal = false;
  let errorRollbackSecundario: unknown;
  let hayErrorRollbackSecundario = false;
  let resultado: T | undefined;

  try {
    try {
      const inicio = await cliente.query("BEGIN");
      if (inicio.command !== "BEGIN") {
        throw new Error("La transacción de prueba no inició con BEGIN.");
      }
      transaccionIniciada = true;
    } catch (error) {
      liberarCliente = false;
      throw error;
    }
    resultado = await operacion(cliente);
  } catch (error) {
    errorPrincipal = error;
    hayErrorPrincipal = true;
  } finally {
    try {
      if (transaccionIniciada) {
        try {
          const rollback = await cliente.query("ROLLBACK");
          if (rollback.command !== "ROLLBACK") {
            liberarCliente = false;
            errorRollbackSecundario = new Error("La transacción de prueba no finalizó con ROLLBACK.");
            hayErrorRollbackSecundario = true;
          }
        } catch (errorRollback) {
          liberarCliente = false;
          errorRollbackSecundario = errorRollback;
          hayErrorRollbackSecundario = true;
        }
      }
    } finally {
      cliente.release(!liberarCliente);
    }
  }
  if (hayErrorPrincipal) {
    if (hayErrorRollbackSecundario) {
      console.error("Falló el ROLLBACK secundario de una transacción de prueba.", errorRollbackSecundario);
    }
    throw errorPrincipal;
  }
  if (hayErrorRollbackSecundario) {
    throw errorRollbackSecundario;
  }
  return resultado as T;
}

async function exigirRestriccion(
  operacion: () => Promise<unknown>,
  codigo: string,
  restriccion: string,
  mensajeSinError: string,
): Promise<void> {
  try {
    await operacion();
  } catch (error) {
    exigir(error !== null && typeof error === "object", "PostgreSQL no devolvió un error estructurado.");
    const errorPostgres = error as { code?: unknown; constraint?: unknown };
    expect(errorPostgres.code).toBe(codigo);
    expect(errorPostgres.constraint).toBe(restriccion);
    return;
  }
  throw new Error(mensajeSinError);
}

async function esperarBloqueoEspecifico(
  observadora: PoolClient,
  pidEsperada: number,
  pidBloqueadora: number,
  limiteMs = LIMITE_CONSULTA_MS,
): Promise<void> {
  const inicio = Date.now();
  while (Date.now() - inicio < limiteMs) {
    const resultado = await observadora.query<{ bloqueadores: number[] }>(
      "SELECT pg_blocking_pids($1::INTEGER) AS bloqueadores",
      [pidEsperada],
    );
    const bloqueadores = resultado.rows[0]?.bloqueadores ?? [];
    if (bloqueadores.includes(pidBloqueadora)) return;
    await new Promise<void>((resolver) => setTimeout(resolver, 20));
  }
  throw new Error("La sesión observada no espera específicamente a la sesión bloqueadora.");
}

function crearAplicacion(identidad: IdentidadAutenticada) {
  if (!pool) throw new Error("Pool no preparado.");
  const resolverIdentidad: ResolverIdentidadAutenticada = () => identidad;
  const servicio = instrumentarServicio(crearServicioPedidos(pool, crearRepositorioPedidos()));
  return crearApp(crearRepositorioProductos(pool), {
    servicioPedidos: servicio,
    resolverIdentidad,
  });
}

function crearAplicacionGestion(identidad: IdentidadAutenticada) {
  if (!pool) throw new Error("Pool no preparado.");
  const resolverIdentidad: ResolverIdentidadAutenticada = () => identidad;
  const repositorioGestionPedidos = crearRepositorioGestionPedidos(pool);
  const servicioGestionPedidos = crearServicioGestionPedidos(repositorioGestionPedidos);
  const servicioVentas = crearServicioVentas(crearRepositorioVentas(pool));
  return crearApp(crearRepositorioProductos(pool), {
    servicioPedidos: crearServicioPedidos(pool, crearRepositorioPedidos()),
    resolverIdentidad,
    servicioGestionPedidos,
  }, undefined, undefined, {
    servicio: servicioVentas,
    resolverIdentidad,
  });
}

function crearAplicacionConRepositorio(
  identidad: IdentidadAutenticada,
  repositorio: RepositorioPedidos,
) {
  if (!pool) throw new Error("Pool no preparado.");
  const resolverIdentidad: ResolverIdentidadAutenticada = () => identidad;
  const servicio = instrumentarServicio(crearServicioPedidos(pool, repositorio));
  return crearApp(crearRepositorioProductos(pool), {
    servicioPedidos: servicio,
    resolverIdentidad,
  });
}

async function encontrarIdInexistente(): Promise<number> {
  if (!pool) throw new Error("Pool no preparado.");
  for (let id = 2_147_483_647; id >= 2_147_483_600; id -= 1) {
    const resultado = await pool.query<{ existe: number }>(
      "SELECT EXISTS(SELECT 1 FROM productos WHERE id = $1)::INTEGER AS existe",
      [id],
    );
    if (resultado.rows[0]?.existe === 0) return id;
  }
  throw new Error("No se encontró un ID inexistente comprobable.");
}

async function limpiarFixtures(): Promise<void> {
  if (!pool) throw new Error("Pool no preparado.");
  const cliente = await pool.connect();
  let transaccionActiva = false;
  let destruirCliente = false;
  const compradores = [...compradorIds];
  const productos = [...productoIds];
  const usuarios = [...compradorIds, ...cooperativaIds];
  try {
    try {
      const inicio = await cliente.query("BEGIN");
      if (inicio.command !== "BEGIN") {
        destruirCliente = true;
        throw new Error("La limpieza no inició con BEGIN.");
      }
      transaccionActiva = true;
    } catch (error) {
      destruirCliente = true;
      throw error;
    }

    const pedidosPropios = compradores.length > 0
      ? await cliente.query<{ id: number }>(
        "SELECT id FROM pedidos WHERE comprador_id = ANY($1::INTEGER[])",
        [compradores],
      )
      : { rows: [] };
    const pedidoIds = pedidosPropios.rows.map((pedido) => pedido.id);

    if (pedidoIds.length > 0) {
      await cliente.query(
        "DELETE FROM detalle_pedido WHERE pedido_id = ANY($1::INTEGER[])",
        [pedidoIds],
      );
    }
    if (compradores.length > 0) {
      await cliente.query("DELETE FROM pedidos WHERE comprador_id = ANY($1::INTEGER[])", [compradores]);
    }
    if (productos.length > 0) {
      await cliente.query(
        "DELETE FROM productos WHERE id = ANY($1::INTEGER[])",
        [productos],
      );
    }

    if (usuarios.length > 0) {
      await cliente.query(
        "DELETE FROM usuarios WHERE id = ANY($1::INTEGER[])",
        [usuarios],
      );
    }

    try {
      const commit = await cliente.query<{ command: string }>("COMMIT");
      if (commit.command !== "COMMIT") {
        throw new Error("La limpieza no confirmó el COMMIT.");
      }
    } catch (error) {
      destruirCliente = true;
      throw error;
    }
    transaccionActiva = false;

    if (compradores.length > 0) {
      const pedidos = await pool.query<{ total: number }>(
        "SELECT COUNT(*)::INTEGER AS total FROM pedidos WHERE comprador_id = ANY($1::INTEGER[])",
        [compradores],
      );
      exigir(pedidos.rows[0]?.total === 0, "La limpieza no eliminó los pedidos propios.");
    }
    if (productos.length > 0) {
      const restantes = await pool.query<{ total: number }>(
        "SELECT COUNT(*)::INTEGER AS total FROM productos WHERE id = ANY($1::INTEGER[])",
        [productos],
      );
      exigir(restantes.rows[0]?.total === 0, "La limpieza no eliminó los productos propios.");
    }
    const usuariosRestantes = await pool.query<{ total: number }>(
      "SELECT COUNT(*)::INTEGER AS total FROM usuarios WHERE id = ANY($1::INTEGER[])",
      [usuarios],
    );
    exigir(usuariosRestantes.rows[0]?.total === 0, "La limpieza no eliminó las cuentas propias.");
    if (pedidoIds.length > 0) {
      const detalles = await pool.query<{ total: number }>(
        "SELECT COUNT(*)::INTEGER AS total FROM detalle_pedido WHERE pedido_id = ANY($1::INTEGER[])",
        [pedidoIds],
      );
      exigir(detalles.rows[0]?.total === 0, "La limpieza no eliminó los detalles propios.");
    }
  } catch (error) {
    if (transaccionActiva) {
      try {
        const rollback = await cliente.query<{ command: string }>("ROLLBACK");
        transaccionActiva = false;
        if (rollback.command !== "ROLLBACK") {
          destruirCliente = true;
          throw new Error("La limpieza no revirtió la transacción fallida.", { cause: error });
        }
      } catch (errorRollback) {
        destruirCliente = true;
        console.error("Falló el ROLLBACK secundario de limpiarFixtures.", errorRollback);
      }
    }
    throw error;
  } finally {
    cliente.release(destruirCliente);
  }
}

beforeAll(async () => {
  const configuracion = cargarConfiguracionIntegracion();
  pool = crearPoolIntegracion(configuracion);

  try {
    const identidad = await pool.query<{ base: string; usuario: string }>(
      "SELECT current_database() AS base, current_user AS usuario",
    );
    exigir(
      identidad.rows[0]?.base === "feria_andina_test" &&
      identidad.rows[0]?.usuario === "feria_test",
      "La integración no está conectada a feria_andina_test como feria_test.",
    );

    const tablas = await pool.query<{ tabla: string }>(
      `SELECT table_name AS tabla
       FROM information_schema.tables
       WHERE table_schema='public'
       AND table_name=ANY($1::TEXT[])`,
      [["usuarios", "productos", "pedidos", "detalle_pedido"]],
    );
    const nombres = tablas.rows.map((fila) => fila.tabla).sort();
    exigir(
      nombres.length === 4
        && nombres.join("|") === "detalle_pedido|pedidos|productos|usuarios",
      "No están disponibles exactamente las cuatro tablas requeridas.",
    );

    const aislamiento = await pool.query<{ nivel: string }>(
      "SELECT current_setting('default_transaction_isolation') AS nivel",
    );
    exigir(
      aislamiento.rows[0]?.nivel?.toUpperCase() === "READ COMMITTED",
      "Las pruebas concurrentes requieren READ COMMITTED.",
    );
  } catch (error) {
    try {
      await cerrarPool(pool);
    } catch (errorCierre) {
      pool = undefined;
      throw new AggregateError(
        [error, errorCierre],
        "Fallaron la preparación de integración y el cierre del pool.",
        { cause: errorCierre },
      );
    }
    pool = undefined;
    throw error instanceof Error
      ? new Error(`Preparación de integración abortada: ${error.message}`)
      : new Error("Preparación de integración abortada.");
  }
});

afterAll(async () => {
  if (!pool) return;
  const poolParaCerrar = pool;
  let errorPrincipal: unknown;
  let hayErrorPrincipal = false;
  try {
    await esperarOperacionesServicio();
    await limpiarFixtures();
  } catch (error) {
    errorPrincipal = error;
    hayErrorPrincipal = true;
  }
  pool = undefined;
  try {
    await cerrarPool(poolParaCerrar);
  } catch (errorCierre) {
    if (hayErrorPrincipal) {
      throw new AggregateError(
        [errorPrincipal, errorCierre],
        "Fallaron la limpieza y el cierre del pool de integración.",
        { cause: errorCierre },
      );
    }
    throw errorCierre;
  }
  if (hayErrorPrincipal) {
    throw errorPrincipal;
  }
});

describe("POST /api/pedidos con PostgreSQL real", () => {
  it("I01 — confirma stock exacto, línea, importes e histórico", async () => {
    const comprador = await crearCuenta("comprador", "I01");
    const cooperativa = await crearCuenta("cooperativa", "I01");
    const producto = await crearProducto(cooperativa, "Stock exacto", "12.50", 3);

    const respuesta = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
      .post("/api/pedidos")
      .send({ productos: [{ productoId: producto, cantidad: 3 }] })
      .timeout(limiteHttp);

    expect(respuesta.status).toBe(201);
    const pedidos = respuesta.body.data.pedidos as PedidoConfirmadoDto[];
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].compradorId).toBe(comprador);
    expect(pedidos[0].cooperativaId).toBe(cooperativa);
    expect(pedidos[0].estado).toBe("recibido");
    expect(pedidos[0].confirmadoEn).toBeTruthy();
    expect(pedidos[0].moneda).toBe("ARS");
    expect(pedidos[0].preparadoEn).toBeNull();
    expect(pedidos[0].entregadoEn).toBeNull();
    expect(pedidos[0].lineas).toEqual([{
      productoId: producto,
      cantidad: 3,
      precioUnitario: "12.50",
      subtotal: "37.50",
    }]);
    expect(pedidos[0].total).toBe("37.50");

    const persistido = await pool?.query<{
      pedidos: number;
      detalles: number;
      pedidoId: number;
      compradorId: number;
      cooperativaId: number;
      estado: string;
      confirmadoEn: Date;
      preparadoEn: string | null;
      entregadoEn: string | null;
      cantidad: number;
      precio: string;
      stock: number;
    }>(
      `SELECT
         (SELECT COUNT(*)::INTEGER FROM pedidos WHERE comprador_id=$1) AS pedidos,
         (SELECT COUNT(*)::INTEGER FROM detalle_pedido d JOIN pedidos p ON p.id=d.pedido_id
          WHERE p.comprador_id=$1) AS detalles,
         p.id AS "pedidoId",
         p.comprador_id AS "compradorId",
         p.cooperativa_id AS "cooperativaId",
         p.estado,
         p.confirmado_en AS "confirmadoEn",
         p.preparado_en::TEXT AS "preparadoEn",
         p.entregado_en::TEXT AS "entregadoEn",
         d.cantidad,
         d.precio_unitario::TEXT AS precio,
         pr.stock
       FROM pedidos p
       JOIN detalle_pedido d ON d.pedido_id=p.id
       JOIN productos pr ON pr.id=d.producto_id
       WHERE p.comprador_id=$1 AND d.producto_id=$2`,
      [comprador, producto],
    );
    expect(persistido?.rows[0]).toMatchObject({
      pedidos: 1,
      detalles: 1,
      compradorId: comprador,
      cooperativaId: cooperativa,
      estado: "recibido",
      preparadoEn: null,
      entregadoEn: null,
      cantidad: 3,
      precio: "12.50",
      stock: 0,
    });
    const filaPersistida = persistido?.rows[0];
    expect(filaPersistida?.pedidoId).toBe(pedidos[0].id);
    expect(filaPersistida?.confirmadoEn.getTime()).toBe(new Date(pedidos[0].confirmadoEn).getTime());
  });

  it("I02 — confirma consumo parcial y conserva una unidad", async () => {
    const comprador = await crearCuenta("comprador", "I02");
    const cooperativa = await crearCuenta("cooperativa", "I02");
    const producto = await crearProducto(cooperativa, "Consumo parcial", "8.25", 2);

    const respuesta = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
      .post("/api/pedidos")
      .send({ productos: [{ productoId: producto, cantidad: 1 }] })
      .timeout(limiteHttp);

    expect(respuesta.status).toBe(201);
    expect(await consultarStock(producto)).toBe(1);
  });

  it("I03 — agrupa por cooperativa sin líneas duplicadas ni importes incorrectos", async () => {
    const comprador = await crearCuenta("comprador", "I03");
    const coopA = await crearCuenta("cooperativa", "I03A");
    const coopB = await crearCuenta("cooperativa", "I03B");
    const productoA = await crearProducto(coopA, "Manta I03", "10.50", 5);
    const productoB = await crearProducto(coopB, "Cerámica I03", "4.25", 5);

    const respuesta = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
      .post("/api/pedidos")
      .send({ productos: [
        { productoId: productoB, cantidad: 2 },
        { productoId: productoA, cantidad: 3 },
      ] })
      .timeout(limiteHttp);

    expect(respuesta.status).toBe(201);
    const pedidos = respuesta.body.data.pedidos as PedidoConfirmadoDto[];
    expect(pedidos).toHaveLength(2);
    expect(new Set(pedidos.map((pedido) => pedido.cooperativaId))).toEqual(new Set([coopA, coopB]));
    expect(pedidos.every((pedido) => pedido.compradorId === comprador)).toBe(true);
    const totalesPorCooperativa = new Map(
      pedidos.map((pedido) => [pedido.cooperativaId, pedido.total] as const),
    );
    expect(totalesPorCooperativa.get(coopA)).toBe("31.50");
    expect(totalesPorCooperativa.get(coopB)).toBe("8.50");
    const idsLineas = pedidos.flatMap((pedido) => pedido.lineas.map((linea) => linea.productoId));
    expect(idsLineas.sort((a, b) => a - b)).toEqual([productoA, productoB].sort((a, b) => a - b));
    expect(new Set(idsLineas).size).toBe(2);

    const porProducto = new Map(pedidos.flatMap((pedido) =>
      pedido.lineas.map((linea) => [linea.productoId, linea] as const)));
    expect(porProducto.get(productoA)?.subtotal).toBe("31.50");
    expect(porProducto.get(productoB)?.subtotal).toBe("8.50");

    const persistido = await pool!.query<{
      pedidoId: number;
      compradorId: number;
      cooperativaId: number;
      productoId: number;
      cantidad: number;
      precio: string;
      subtotal: string;
    }>(
      `SELECT p.id AS "pedidoId", p.comprador_id AS "compradorId",
              p.cooperativa_id AS "cooperativaId", d.producto_id AS "productoId",
              d.cantidad, d.precio_unitario::TEXT AS precio,
              (d.cantidad * d.precio_unitario)::TEXT AS subtotal
       FROM pedidos p JOIN detalle_pedido d ON d.pedido_id=p.id
       WHERE p.comprador_id=$1 AND d.producto_id=ANY($2::INTEGER[])
       ORDER BY p.cooperativa_id`,
      [comprador, [productoA, productoB]],
    );
    expect(persistido.rows).toHaveLength(2);
    expect(persistido.rows.find((fila) => fila.cooperativaId === coopA)).toMatchObject({ cantidad: 3, precio: "10.50" });
    expect(await contarEscriturasFixture([comprador])).toEqual({ pedidos: 2, detalles: 2 });
    const filaA = persistido.rows.find((fila) => fila.productoId === productoA);
    const filaB = persistido.rows.find((fila) => fila.productoId === productoB);
    expect(filaA).toMatchObject({ compradorId: comprador, cooperativaId: coopA, cantidad: 3, precio: "10.50", subtotal: "31.50" });
    expect(filaB).toMatchObject({ compradorId: comprador, cooperativaId: coopB, cantidad: 2, precio: "4.25", subtotal: "8.50" });
    expect(filaA?.pedidoId).toBe(pedidos.find((pedido) => pedido.cooperativaId === coopA)?.id);
    expect(filaB?.pedidoId).toBe(pedidos.find((pedido) => pedido.cooperativaId === coopB)?.id);
    expect(porProducto.get(productoA)?.subtotal).toBe(filaA?.subtotal);
    expect(porProducto.get(productoB)?.subtotal).toBe(filaB?.subtotal);
    expect(await consultarStock(productoA)).toBe(2);
    expect(await consultarStock(productoB)).toBe(3);
  });

  it("I04 — permite precio cero, conserva descuento real y total 0.00", async () => {
    const comprador = await crearCuenta("comprador", "I04");
    const cooperativa = await crearCuenta("cooperativa", "I04");
    const producto = await crearProducto(cooperativa, "Producto cero", "0.00", 4);

    const respuesta = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
      .post("/api/pedidos")
      .send({ productos: [{ productoId: producto, cantidad: 2 }] })
      .timeout(limiteHttp);

    expect(respuesta.status).toBe(201);
    const pedido = respuesta.body.data.pedidos[0] as PedidoConfirmadoDto;
    expect(pedido.total).toBe("0.00");
    expect(pedido.lineas[0]).toMatchObject({
      productoId: producto,
      cantidad: 2,
      precioUnitario: "0.00",
      subtotal: "0.00",
    });
    expect(await consultarStock(producto)).toBe(2);
    const detalle = await pool!.query<{ cantidad: number; precio: string }>(
      `SELECT d.cantidad, d.precio_unitario::TEXT AS precio
       FROM detalle_pedido d JOIN pedidos p ON p.id=d.pedido_id
       WHERE p.comprador_id=$1 AND d.producto_id=$2`,
      [comprador, producto],
    );
    expect(detalle.rows[0]).toEqual({ cantidad: 2, precio: "0.00" });
  });

  it("I05 — rechaza cantidades cero, negativas, decimales y superiores a INTEGER", async () => {
    const comprador = await crearCuenta("comprador", "I05");
    const cooperativa = await crearCuenta("cooperativa", "I05");
    const producto = await crearProducto(cooperativa, "Entrada inválida", "5.00", 10);

    for (const cantidad of [0, -1, 1.5, 2_147_483_648]) {
      const respuesta = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
        .post("/api/pedidos")
        .send({ productos: [{ productoId: producto, cantidad }] })
        .timeout(limiteHttp);
      expect(respuesta.status).toBe(400);
      expect(respuesta.body.error.code).toBe("SOLICITUD_INVALIDA");
    }

    expect(await contarEscriturasFixture([comprador])).toEqual({ pedidos: 0, detalles: 0 });
    expect(await consultarStock(producto)).toBe(10);
  });

  it("I06 — rechaza producto duplicado sin cambios persistidos", async () => {
    const comprador = await crearCuenta("comprador", "I06");
    const cooperativa = await crearCuenta("cooperativa", "I06");
    const producto = await crearProducto(cooperativa, "Duplicado", "3.00", 5);

    const respuesta = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
      .post("/api/pedidos")
      .send({ productos: [{ productoId: producto, cantidad: 1 }, { productoId: producto, cantidad: 1 }] })
      .timeout(limiteHttp);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.code).toBe("PRODUCTO_DUPLICADO");
    expect(await contarEscriturasFixture([comprador])).toEqual({ pedidos: 0, detalles: 0 });
    expect(await consultarStock(producto)).toBe(5);
  });

  it("I07 — rechaza stock cero y exceso por una unidad", async () => {
    const comprador = await crearCuenta("comprador", "I07");
    const cooperativa = await crearCuenta("cooperativa", "I07");
    const sinStock = await crearProducto(cooperativa, "Stock cero", "2.00", 0);
    const porUna = await crearProducto(cooperativa, "Exceso uno", "2.00", 3);

    for (const [producto, cantidad] of [[sinStock, 1], [porUna, 4]] as const) {
      const respuesta = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
        .post("/api/pedidos")
        .send({ productos: [{ productoId: producto, cantidad }] })
        .timeout(limiteHttp);
      expect(respuesta.status).toBe(409);
      expect(respuesta.body.error.code).toBe("STOCK_INSUFICIENTE");
    }

    expect(await consultarStock(sinStock)).toBe(0);
    expect(await consultarStock(porUna)).toBe(3);
    expect(await contarEscriturasFixture([comprador])).toEqual({ pedidos: 0, detalles: 0 });
  });

  it("I08 — rechaza líneas posteriores insuficientes con una o varias cooperativas", async () => {
    const comprador = await crearCuenta("comprador", "I08");
    const coopA = await crearCuenta("cooperativa", "I08A");
    const coopB = await crearCuenta("cooperativa", "I08B");
    const disponibleA = await crearProducto(coopA, "Disponible A", "2.00", 5);
    const insuficienteA = await crearProducto(coopA, "Insuficiente A", "3.00", 1);
    const disponibleB = await crearProducto(coopB, "Disponible B", "4.00", 5);

    for (const productosSolicitados of [
      [{ productoId: disponibleA, cantidad: 1 }, { productoId: insuficienteA, cantidad: 2 }],
      [{ productoId: disponibleA, cantidad: 1 }, { productoId: disponibleB, cantidad: 6 }],
    ]) {
      const respuesta = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
        .post("/api/pedidos")
        .send({ productos: productosSolicitados })
        .timeout(limiteHttp);
      expect(respuesta.status).toBe(409);
      expect(respuesta.body.error.code).toBe("STOCK_INSUFICIENTE");
    }

    expect(await consultarStock(disponibleA)).toBe(5);
    expect(await consultarStock(insuficienteA)).toBe(1);
    expect(await consultarStock(disponibleB)).toBe(5);
    expect(await contarEscriturasFixture([comprador])).toEqual({ pedidos: 0, detalles: 0 });
  });

  it("I09 — rechaza producto inexistente junto a uno válido", async () => {
    const comprador = await crearCuenta("comprador", "I09");
    const cooperativa = await crearCuenta("cooperativa", "I09");
    const valido = await crearProducto(cooperativa, "Válido I09", "6.00", 3);
    const inexistente = await encontrarIdInexistente();

    const respuesta = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
      .post("/api/pedidos")
      .send({ productos: [{ productoId: valido, cantidad: 1 }, { productoId: inexistente, cantidad: 1 }] })
      .timeout(limiteHttp);

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.error.code).toBe("PRODUCTO_NO_ENCONTRADO");
    expect(await consultarStock(valido)).toBe(3);
    expect(await contarEscriturasFixture([comprador])).toEqual({ pedidos: 0, detalles: 0 });
  });

  it("I10 — rechaza producto inactivo con stock suficiente", async () => {
    const comprador = await crearCuenta("comprador", "I10");
    const cooperativa = await crearCuenta("cooperativa", "I10");
    const producto = await crearProducto(cooperativa, "Inactivo I10", "7.00", 10, false);

    const respuesta = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
      .post("/api/pedidos")
      .send({ productos: [{ productoId: producto, cantidad: 1 }] })
      .timeout(limiteHttp);

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.error.code).toBe("PRODUCTO_NO_DISPONIBLE");
    expect(await consultarStock(producto)).toBe(10);
    expect(await contarEscriturasFixture([comprador])).toEqual({ pedidos: 0, detalles: 0 });
  });

  it("I11 — persiste cantidad y precio máximos con aritmética exacta", async () => {
    const comprador = await crearCuenta("comprador", "I11");
    const cooperativa = await crearCuenta("cooperativa", "I11");
    const producto = await crearProducto(cooperativa, "Máximo I11", "9999999999.99", 2_147_483_647);

    const respuesta = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
      .post("/api/pedidos")
      .send({ productos: [{ productoId: producto, cantidad: 2_147_483_647 }] })
      .timeout(limiteHttp);

    expect(respuesta.status).toBe(201);
    const pedido = respuesta.body.data.pedidos[0] as PedidoConfirmadoDto;
    expect(pedido.lineas[0].cantidad).toBe(2_147_483_647);
    expect(pedido.lineas[0].precioUnitario).toBe("9999999999.99");
    expect(pedido.total).toBe("21474836469978525163.53");
    expect(typeof pedido.total).toBe("string");
    const detalle = await pool!.query<{ cantidad: number; precio: string }>(
      `SELECT d.cantidad, d.precio_unitario::TEXT AS precio
       FROM detalle_pedido d JOIN pedidos p ON p.id=d.pedido_id
       WHERE p.comprador_id=$1 AND d.producto_id=$2`,
      [comprador, producto],
    );
    expect(detalle.rows[0]).toEqual({ cantidad: 2147483647, precio: "9999999999.99" });
    expect(await consultarStock(producto)).toBe(0);
  });

  it("I12 — rechaza propietario comprador con 403", async () => {
    const comprador = await crearCuenta("comprador", "I12");
    const propietarioIncorrecto = await crearCuenta("comprador", "I12Propietario");
    const producto = await crearProducto(propietarioIncorrecto, "Propietario incorrecto", "5.00", 3);

    const respuesta = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
      .post("/api/pedidos")
      .send({ productos: [{ productoId: producto, cantidad: 1 }] })
      .timeout(limiteHttp);

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.error.code).toBe("ROL_NO_AUTORIZADO");
    expect(await consultarStock(producto)).toBe(3);
    expect(await contarEscriturasFixture([comprador])).toEqual({ pedidos: 0, detalles: 0 });
  });

  it("I13 — revierte pedidos, detalles y stock tras un fallo controlado real", async () => {
    const comprador = await crearCuenta("comprador", "I13");
    const cooperativa = await crearCuenta("cooperativa", "I13");
    const productoA = await crearProducto(cooperativa, "Rollback A I13", "9.99", 5);
    const productoB = await crearProducto(cooperativa, "Rollback B I13", "4.50", 4);
    const real = crearRepositorioPedidos();
    let cantidadDescuentos = 0;
    let escriturasInternasConfirmadas = false;
    const repositorio: RepositorioPedidos = {
      ...real,
      async descontarStock(cliente: PoolClient, productoId: number, cooperativaId: number, cantidad: number) {
        const actualizado = await real.descontarStock(cliente, productoId, cooperativaId, cantidad);
        if (!actualizado) throw new Error("El descuento real no fue aplicado.");
        cantidadDescuentos += 1;

        if (cantidadDescuentos === 2) {
          const estadoInterno = await cliente.query<{ pedidos: number; detalles: number }>(
            `SELECT
               (SELECT COUNT(*)::INTEGER FROM pedidos WHERE comprador_id=$1) AS pedidos,
               (SELECT COUNT(*)::INTEGER FROM detalle_pedido d JOIN pedidos p ON p.id=d.pedido_id
                WHERE p.comprador_id=$1) AS detalles`,
            [comprador],
          );
          const stockInterno = await cliente.query<{ stock_a: number; stock_b: number }>(
            `SELECT
               (SELECT stock FROM productos WHERE id=$1) AS stock_a,
               (SELECT stock FROM productos WHERE id=$2) AS stock_b`,
            [productoA, productoB],
          );
          const fila = estadoInterno.rows[0];
          const stocks = stockInterno.rows[0];
          escriturasInternasConfirmadas = fila?.pedidos === 1
            && fila.detalles === 2
            && stocks?.stock_a === 3
            && stocks.stock_b === 3;
          throw new Error("Fallo controlado durante el segundo descuento real.");
        }
        return actualizado;
      },
    };

    const respuesta = await request(crearAplicacionConRepositorio(
      { usuarioId: comprador, rol: "comprador" },
      repositorio,
    ))
      .post("/api/pedidos")
      .send({ productos: [
        { productoId: productoA, cantidad: 2 },
        { productoId: productoB, cantidad: 1 },
      ] })
      .timeout(limiteHttp);

    expect(cantidadDescuentos).toBe(2);
    expect(escriturasInternasConfirmadas).toBe(true);
    expect(respuesta.status).toBe(500);
    expect(respuesta.body.error.code).toBe("ERROR_INTERNO");
    expect(await contarEscriturasFixture([comprador])).toEqual({ pedidos: 0, detalles: 0 });
    expect(await consultarStock(productoA)).toBe(5);
    expect(await consultarStock(productoB)).toBe(4);
  });

  it("I14 — dos compradores disputan la última unidad mediante sesiones distintas", async () => {
    const compradorA = await crearCuenta("comprador", "I14A");
    const compradorB = await crearCuenta("comprador", "I14B");
    const cooperativa = await crearCuenta("cooperativa", "I14");
    const producto = await crearProducto(cooperativa, "Última unidad I14", "11.11", 1);
    const real = crearRepositorioPedidos();
    let pidA: number | undefined;
    let pidB: number | undefined;
    let aislamientoA: string | undefined;
    let aislamientoB: string | undefined;
    let resolverBloqueoA!: () => void;
    let resolverAEnRevision!: () => void;
    let resolverPidB!: () => void;
    const bloqueoA = new Promise<void>((resolver) => { resolverBloqueoA = resolver; });
    const revisionA = new Promise<void>((resolver) => { resolverAEnRevision = resolver; });
    const pidBDisponible = new Promise<void>((resolver) => { resolverPidB = resolver; });

    const repositorioA: RepositorioPedidos = {
      ...real,
      async consultarYBloquearProductos(cliente, productoIdsBloqueados) {
        pidA = await obtenerPid(cliente);
        aislamientoA = await obtenerAislamiento(cliente);
        const bloques = await real.consultarYBloquearProductos(cliente, productoIdsBloqueados);
        resolverAEnRevision();
        await esperarPromesaAcotada(bloqueoA, LIMITE_BARRERA_PRIMERA_MS);
        return bloques;
      },
    };
    const repositorioB: RepositorioPedidos = {
      ...real,
      async consultarYBloquearProductos(cliente, productoIdsBloqueados) {
        pidB = await obtenerPid(cliente);
        aislamientoB = await obtenerAislamiento(cliente);
        resolverPidB();
        return real.consultarYBloquearProductos(cliente, productoIdsBloqueados);
      },
    };

    const solicitudes: Promise<unknown>[] = [];
    const rechazosSolicitudes: unknown[] = [];
    const erroresFinalizacion: unknown[] = [];
    let observadora: PoolClient | undefined;
    let falloPrincipal = false;
    try {
      observadora = await pool!.connect();
      const primera = iniciarSolicitud(solicitudes, rechazosSolicitudes, request(crearAplicacionConRepositorio(
        { usuarioId: compradorA, rol: "comprador" }, repositorioA,
      )).post("/api/pedidos").send({ productos: [{ productoId: producto, cantidad: 1 }] })
        .timeout(limiteHttp)
        .then((respuesta) => respuesta));

      await esperarPromesaAcotada(revisionA, LIMITE_BARRERA_MS);
      exigir(typeof pidA === "number", "No se registró el PID de la primera compra.");

      const segunda = iniciarSolicitud(solicitudes, rechazosSolicitudes, request(crearAplicacionConRepositorio(
        { usuarioId: compradorB, rol: "comprador" }, repositorioB,
      )).post("/api/pedidos").send({ productos: [{ productoId: producto, cantidad: 1 }] })
        .timeout(limiteHttp)
        .then((respuesta) => respuesta));

      await esperarPromesaAcotada(pidBDisponible, LIMITE_BARRERA_MS);
      exigir(typeof pidB === "number", "No se registró el PID de la segunda compra.");
      exigir(pidA !== pidB, "Las solicitudes concurrentes compartieron el mismo PID.");
      await esperarBloqueoEspecifico(observadora, pidB, pidA);

      resolverBloqueoA();
      const [respuestaA, respuestaB] = await Promise.all([primera, segunda]);

      expect(respuestaA.status).toBe(201);
      expect(respuestaB.status).toBe(409);
      expect(respuestaB.body.error.code).toBe("STOCK_INSUFICIENTE");

      const persistencia = await pool!.query<{ pedidos: number; detalles: number }>(
        `SELECT
           (SELECT COUNT(*)::INTEGER FROM pedidos WHERE comprador_id=$1) AS pedidos,
           (SELECT COUNT(*)::INTEGER FROM detalle_pedido d JOIN pedidos p ON p.id=d.pedido_id
            WHERE p.comprador_id=$1) AS detalles`,
        [compradorA],
      );
      expect(persistencia.rows[0]).toEqual({ pedidos: 1, detalles: 1 });
      expect(await contarEscriturasFixture([compradorB])).toEqual({ pedidos: 0, detalles: 0 });
      expect(await consultarStock(producto)).toBe(0);
      expect(aislamientoA).toBe("READ COMMITTED");
      expect(aislamientoB).toBe("READ COMMITTED");
    } catch (error) {
      falloPrincipal = true;
      throw error;
    } finally {
      resolverBloqueoA();
      try {
        await esperarSolicitudes(solicitudes, rechazosSolicitudes);
      } catch (error) {
        erroresFinalizacion.push(error);
      }
      observadora?.release();
      if (erroresFinalizacion.length > 0 && falloPrincipal) {
        console.error(
          "Error secundario al finalizar I14.",
          new AggregateError(erroresFinalizacion, "Falló el drenaje de I14."),
        );
      }
    }
    if (!falloPrincipal && erroresFinalizacion.length > 0) {
      throw new AggregateError(erroresFinalizacion, "Falló el drenaje de I14.");
    }
  });

  it("I15 — desactivación confirmada bloquea la compra pendiente", async () => {
    const comprador = await crearCuenta("comprador", "I15");
    const cooperativa = await crearCuenta("cooperativa", "I15");
    const producto = await crearProducto(cooperativa, "Desactivación I15", "13.00", 2);
    const real = crearRepositorioPedidos();
    let pidServicio: number | undefined;
    let aislamientoServicio: string | undefined;
    let aislamientoDesactivacion: string | undefined;
    let resolverServicio!: () => void;
    const servicioConectado = new Promise<void>((resolver) => { resolverServicio = resolver; });
    const repositorio: RepositorioPedidos = {
      ...real,
      async consultarYBloquearProductos(cliente, productoIdsBloqueados) {
        pidServicio = await obtenerPid(cliente);
        aislamientoServicio = await obtenerAislamiento(cliente);
        resolverServicio();
        return real.consultarYBloquearProductos(cliente, productoIdsBloqueados);
      },
    };

    const solicitudes: Promise<unknown>[] = [];
    const rechazosSolicitudes: unknown[] = [];
    const erroresFinalizacion: unknown[] = [];
    let bloqueadora: PoolClient | undefined;
    let observadora: PoolClient | undefined;
    let transaccionActiva = false;
    let destruirBloqueadora = false;
    let falloPrincipal = false;
    try {
      bloqueadora = await pool!.connect();
      observadora = await pool!.connect();
      try {
        const inicio = await bloqueadora.query("BEGIN");
        if (inicio.command !== "BEGIN") {
          destruirBloqueadora = true;
          throw new Error("I15 no inició la transacción bloqueadora.");
        }
        transaccionActiva = true;
      } catch (error) {
        destruirBloqueadora = true;
        throw error;
      }
      const pidDesactivacion = await obtenerPid(bloqueadora);
      aislamientoDesactivacion = await obtenerAislamiento(bloqueadora);
      await bloqueadora.query(
        "UPDATE productos SET activo=false, actualizado_en=CURRENT_TIMESTAMP WHERE id=$1",
        [producto],
      );

      const compra = iniciarSolicitud(solicitudes, rechazosSolicitudes, request(crearAplicacionConRepositorio(
        { usuarioId: comprador, rol: "comprador" }, repositorio,
      )).post("/api/pedidos").send({ productos: [{ productoId: producto, cantidad: 1 }] })
        .timeout(limiteHttp)
        .then((valor) => valor));

      await esperarPromesaAcotada(servicioConectado, LIMITE_BARRERA_MS);
      exigir(typeof pidServicio === "number", "No se registró el PID del servicio en I15.");
      exigir(pidServicio !== pidDesactivacion, "I15 no utilizó sesiones PostgreSQL distintas.");
      await esperarBloqueoEspecifico(observadora, pidServicio, pidDesactivacion);

      try {
        const commit = await bloqueadora.query("COMMIT");
        if (commit.command !== "COMMIT") {
          destruirBloqueadora = true;
          throw new Error("I15 no confirmó la transacción de desactivación.");
        }
        transaccionActiva = false;
      } catch (error) {
        destruirBloqueadora = true;
        throw error;
      }
      const respuesta = await compra;

      expect(respuesta.status).toBe(409);
      expect(respuesta.body.error.code).toBe("PRODUCTO_NO_DISPONIBLE");
      expect(await contarEscriturasFixture([comprador])).toEqual({ pedidos: 0, detalles: 0 });
      const persistido = await pool!.query<{ activo: boolean; stock: number }>(
        "SELECT activo, stock FROM productos WHERE id=$1",
        [producto],
      );
      expect(persistido.rows[0]).toEqual({ activo: false, stock: 2 });
      expect(aislamientoServicio).toBe("READ COMMITTED");
      expect(aislamientoDesactivacion).toBe("READ COMMITTED");
    } catch (error) {
      falloPrincipal = true;
      throw error;
    } finally {
      if (transaccionActiva) {
        try {
          const rollback = await bloqueadora!.query("ROLLBACK");
          if (rollback.command !== "ROLLBACK") {
            destruirBloqueadora = true;
            erroresFinalizacion.push(new Error("I15 no revirtió la transacción bloqueadora."));
          }
        } catch (error) {
          destruirBloqueadora = true;
          erroresFinalizacion.push(error);
          const clienteDescartado = bloqueadora;
          bloqueadora = undefined;
          try {
            clienteDescartado?.release(true);
          } catch (errorLiberacion) {
            erroresFinalizacion.push(errorLiberacion);
          }
        }
      }
      try {
        await esperarSolicitudes(solicitudes, rechazosSolicitudes);
      } catch (error) {
        erroresFinalizacion.push(error);
      }
      if (bloqueadora) bloqueadora.release(destruirBloqueadora);
      observadora?.release();
      if (erroresFinalizacion.length > 0 && falloPrincipal) {
        console.error(
          "Error secundario al finalizar I15.",
          new AggregateError(erroresFinalizacion, "Falló el drenaje de I15."),
        );
      }
    }
    if (!falloPrincipal && erroresFinalizacion.length > 0) {
      throw new AggregateError(erroresFinalizacion, "Falló el drenaje de I15.");
    }
  });

  it("I16 — una primera compra revertida libera bloqueo y la segunda confirma", async () => {
    const compradorA = await crearCuenta("comprador", "I16A");
    const compradorB = await crearCuenta("comprador", "I16B");
    const cooperativa = await crearCuenta("cooperativa", "I16");
    const producto = await crearProducto(cooperativa, "Última unidad I16", "15.00", 1);
    const real = crearRepositorioPedidos();
    let pidPrimera: number | undefined;
    let pidSegunda: number | undefined;
    let aislamientoPrimera: string | undefined;
    let aislamientoSegunda: string | undefined;
    let primeraEscritura = false;
    let resolverEscritura!: () => void;
    let resolverPidSegunda!: () => void;
    let liberarPrimera!: () => void;
    const escrituraCompletada = new Promise<void>((resolver) => { resolverEscritura = resolver; });
    const pidSegundaDisponible = new Promise<void>((resolver) => { resolverPidSegunda = resolver; });
    const falloPrimera = new Promise<void>((resolver) => { liberarPrimera = resolver; });

    const repositorioPrimero: RepositorioPedidos = {
      ...real,
      async descontarStock(cliente: PoolClient, productoId: number, cooperativaId: number, cantidad: number) {
        pidPrimera = await obtenerPid(cliente);
        aislamientoPrimera = await obtenerAislamiento(cliente);
        const actualizado = await real.descontarStock(cliente, productoId, cooperativaId, cantidad);
        primeraEscritura = actualizado;
        resolverEscritura();
        await esperarPromesaAcotada(falloPrimera, LIMITE_BARRERA_PRIMERA_MS);
        throw new Error("Fallo controlado antes del COMMIT de la primera compra.");
      },
    };
    const repositorioSegundo: RepositorioPedidos = {
      ...real,
      async consultarYBloquearProductos(cliente, productoIdsBloqueados) {
        pidSegunda = await obtenerPid(cliente);
        aislamientoSegunda = await obtenerAislamiento(cliente);
        resolverPidSegunda();
        return real.consultarYBloquearProductos(cliente, productoIdsBloqueados);
      },
    };

    const solicitudes: Promise<unknown>[] = [];
    const rechazosSolicitudes: unknown[] = [];
    const erroresFinalizacion: unknown[] = [];
    let observadora: PoolClient | undefined;
    let falloPrincipal = false;
    try {
      observadora = await pool!.connect();
      const primera = iniciarSolicitud(solicitudes, rechazosSolicitudes, request(crearAplicacionConRepositorio(
        { usuarioId: compradorA, rol: "comprador" }, repositorioPrimero,
      )).post("/api/pedidos").send({ productos: [{ productoId: producto, cantidad: 1 }] })
        .timeout(limiteHttp)
        .then((respuesta) => respuesta));

      await esperarPromesaAcotada(escrituraCompletada, LIMITE_BARRERA_MS);
      exigir(typeof pidPrimera === "number", "No se registró el PID de la primera compra.");

      const segunda = iniciarSolicitud(solicitudes, rechazosSolicitudes, request(crearAplicacionConRepositorio(
        { usuarioId: compradorB, rol: "comprador" }, repositorioSegundo,
      )).post("/api/pedidos").send({ productos: [{ productoId: producto, cantidad: 1 }] })
        .timeout(limiteHttp)
        .then((respuesta) => respuesta));

      await esperarPromesaAcotada(pidSegundaDisponible, LIMITE_BARRERA_MS);
      exigir(typeof pidSegunda === "number", "No se registró el PID de la segunda compra.");
      exigir(pidPrimera !== pidSegunda, "Las solicitudes I16 compartieron el mismo PID.");
      await esperarBloqueoEspecifico(observadora, pidSegunda, pidPrimera);

      liberarPrimera();
      const [respuestaPrimera, respuestaSegunda] = await Promise.all([primera, segunda]);

      expect(primeraEscritura).toBe(true);
      expect(respuestaPrimera.status).toBe(500);
      expect(respuestaPrimera.body.error.code).toBe("ERROR_INTERNO");
      expect(respuestaSegunda.status).toBe(201);

      expect(await contarEscriturasFixture([compradorA])).toEqual({ pedidos: 0, detalles: 0 });
      const segundoEstado = await contarEscriturasFixture([compradorB]);
      expect(segundoEstado).toEqual({ pedidos: 1, detalles: 1 });
      expect(await consultarStock(producto)).toBe(0);
      expect(aislamientoPrimera).toBe("READ COMMITTED");
      expect(aislamientoSegunda).toBe("READ COMMITTED");
      const detallePersistido = await pool!.query<{
        pedidoId: number;
        compradorId: number;
        productoId: number;
      }>(
        `SELECT p.id AS "pedidoId", p.comprador_id AS "compradorId", d.producto_id AS "productoId"
         FROM pedidos p JOIN detalle_pedido d ON d.pedido_id=p.id
         WHERE p.comprador_id=ANY($1::INTEGER[])`,
        [[compradorA, compradorB]],
      );
      expect(detallePersistido.rows).toEqual([{
        pedidoId: (respuestaSegunda.body.data.pedidos as PedidoConfirmadoDto[])[0].id,
        compradorId: compradorB,
        productoId: producto,
      }]);
    } catch (error) {
      falloPrincipal = true;
      throw error;
    } finally {
      liberarPrimera();
      try {
        await esperarSolicitudes(solicitudes, rechazosSolicitudes);
      } catch (error) {
        erroresFinalizacion.push(error);
      }
      observadora?.release();
      if (erroresFinalizacion.length > 0 && falloPrincipal) {
        console.error(
          "Error secundario al finalizar I16.",
          new AggregateError(erroresFinalizacion, "Falló el drenaje de I16."),
        );
      }
    }
    if (!falloPrincipal && erroresFinalizacion.length > 0) {
      throw new AggregateError(erroresFinalizacion, "Falló el drenaje de I16.");
    }
  });

  it("I restricción — pedido válido puede insertarse y revertirse", async () => {
    const comprador = await crearCuenta("comprador", "Restricción válido");
    const cooperativa = await crearCuenta("cooperativa", "Restricción válido");
    const producto = await crearProducto(cooperativa, "Restricción válida", "0.00", 1);
    await ejecutarTransaccionPrueba(async (cliente) => {
      const pedido = await cliente.query<{ id: number }>(
        "INSERT INTO pedidos (comprador_id, cooperativa_id, estado) VALUES ($1,$2,'recibido') RETURNING id",
        [comprador, cooperativa],
      );
      expect(pedido.rows).toHaveLength(1);
      const detalle = await cliente.query<{ pedido_id: number; producto_id: number }>(
        "INSERT INTO detalle_pedido (pedido_id, producto_id, cooperativa_id, cantidad, precio_unitario) VALUES ($1,$2,$3,1,0) RETURNING pedido_id, producto_id",
        [pedido.rows[0].id, producto, cooperativa],
      );
      expect(detalle.rows).toEqual([{ pedido_id: pedido.rows[0].id, producto_id: producto }]);
    });
  });

  it("I restricción — cantidad cero rechazada con detalle_pedido_cantidad_positiva_ck", async () => {
    const comprador = await crearCuenta("comprador", "Restricción cero");
    const cooperativa = await crearCuenta("cooperativa", "Restricción cero");
    const producto = await crearProducto(cooperativa, "Cantidad cero", "5.00", 5);
    await ejecutarTransaccionPrueba(async (cliente) => {
      const pedido = await cliente.query<{ id: number }>("INSERT INTO pedidos (comprador_id, cooperativa_id) VALUES ($1,$2) RETURNING id", [comprador, cooperativa]);
      await exigirRestriccion(
        () => cliente.query("INSERT INTO detalle_pedido (pedido_id, producto_id, cooperativa_id, cantidad, precio_unitario) VALUES ($1,$2,$3,0,5)", [pedido.rows[0].id, producto, cooperativa]),
        "23514",
        "detalle_pedido_cantidad_positiva_ck",
        "La cantidad cero no fue rechazada.",
      );
    });
  });

  it("I restricción — precio cero permitido", async () => {
    const comprador = await crearCuenta("comprador", "Restricción precio");
    const cooperativa = await crearCuenta("cooperativa", "Restricción precio");
    const producto = await crearProducto(cooperativa, "Precio cero restricción", "0.00", 1);
    await ejecutarTransaccionPrueba(async (cliente) => {
      const pedido = await cliente.query<{ id: number }>("INSERT INTO pedidos (comprador_id, cooperativa_id) VALUES ($1,$2) RETURNING id", [comprador, cooperativa]);
      const detalle = await cliente.query<{ pedido_id: number; producto_id: number; precio_unitario: string }>(
        "INSERT INTO detalle_pedido (pedido_id, producto_id, cooperativa_id, cantidad, precio_unitario) VALUES ($1,$2,$3,1,0) RETURNING pedido_id, producto_id, precio_unitario::TEXT AS precio_unitario",
        [pedido.rows[0].id, producto, cooperativa],
      );
      expect(detalle.rows).toEqual([{ pedido_id: pedido.rows[0].id, producto_id: producto, precio_unitario: "0.00" }]);
    });
  });

  it("I restricción — FK compuesta rechaza producto de otra cooperativa", async () => {
    const comprador = await crearCuenta("comprador", "Restricción FK");
    const coopA = await crearCuenta("cooperativa", "Restricción FK A");
    const coopB = await crearCuenta("cooperativa", "Restricción FK B");
    const productoB = await crearProducto(coopB, "Producto B restricción", "5.00", 1);
    await ejecutarTransaccionPrueba(async (cliente) => {
      const pedido = await cliente.query<{ id: number }>("INSERT INTO pedidos (comprador_id, cooperativa_id) VALUES ($1,$2) RETURNING id", [comprador, coopA]);
      await exigirRestriccion(
        () => cliente.query("INSERT INTO detalle_pedido (pedido_id, producto_id, cooperativa_id, cantidad, precio_unitario) VALUES ($1,$2,$3,1,5)", [pedido.rows[0].id, productoB, coopA]),
        "23503",
        "detalle_pedido_producto_cooperativa_fk",
        "La FK compuesta no rechazó la cooperativa incorrecta.",
      );
    });
  });

  it("I restricción — estado incoherente con fechas rechazado", async () => {
    const comprador = await crearCuenta("comprador", "Restricción estado");
    const cooperativa = await crearCuenta("cooperativa", "Restricción estado");
    await ejecutarTransaccionPrueba(async (cliente) => {
      await exigirRestriccion(
        () => cliente.query(
          "INSERT INTO pedidos (comprador_id, cooperativa_id, estado, preparado_en) VALUES ($1,$2,'recibido',CURRENT_TIMESTAMP)",
          [comprador, cooperativa],
        ),
        "23514",
        "pedidos_fechas_estado_coherentes_ck",
        "El estado incoherente no fue rechazado.",
      );
    });
  });

  it("I restricción — stock negativo rechazado con productos_stock_no_negativo", async () => {
    const cooperativa = await crearCuenta("cooperativa", "Restricción stock");
    await ejecutarTransaccionPrueba(async (cliente) => {
      await exigirRestriccion(
        () => cliente.query(
          "INSERT INTO productos (cooperativa_id,nombre,precio,stock,activo) VALUES ($1,$2,1,-1,true)",
          [cooperativa, `Stock negativo ${randomUUID()}`],
        ),
        "23514",
        "productos_stock_no_negativo",
        "El stock negativo no fue rechazado.",
      );
    });
  });
});

describe("PATCH /api/pedidos/:id/estado con PostgreSQL real", () => {
  it("avanza estados, registra fechas y actualiza las ventas de la cooperativa propietaria", async () => {
    const comprador = await crearCuenta("comprador", "Estado pedido");
    const cooperativa = await crearCuenta("cooperativa", "Estado pedido propietaria");
    const otraCooperativa = await crearCuenta("cooperativa", "Estado pedido ajena");
    const producto = await crearProducto(cooperativa, "Producto para entrega", "12.50", 2);

    const confirmacion = await request(crearAplicacion({ usuarioId: comprador, rol: "comprador" }))
      .post("/api/pedidos")
      .send({ productos: [{ productoId: producto, cantidad: 2 }] })
      .timeout(limiteHttp);

    expect(confirmacion.status).toBe(201);
    const pedidoId = (confirmacion.body.data.pedidos as PedidoConfirmadoDto[])[0]?.id;
    expect(pedidoId).toBeTypeOf("number");

    const appPropietaria = crearAplicacionGestion({ usuarioId: cooperativa, rol: "cooperativa" });
    const appAjena = crearAplicacionGestion({ usuarioId: otraCooperativa, rol: "cooperativa" });
    const ajena = await request(appAjena)
      .patch(`/api/pedidos/${pedidoId}/estado`)
      .send({ estado: "preparado" })
      .timeout(limiteHttp);
    expect(ajena.status).toBe(404);

    const saltoInvalido = await request(appPropietaria)
      .patch(`/api/pedidos/${pedidoId}/estado`)
      .send({ estado: "entregado" })
      .timeout(limiteHttp);
    expect(saltoInvalido.status).toBe(409);

    const preparado = await request(appPropietaria)
      .patch(`/api/pedidos/${pedidoId}/estado`)
      .send({ estado: "preparado" })
      .timeout(limiteHttp);
    expect(preparado.status).toBe(200);
    expect(preparado.body.data.pedido).toMatchObject({
      id: pedidoId,
      cooperativaId: cooperativa,
      estado: "preparado",
    });
    expect(preparado.body.data.pedido.preparadoEn).toBeTypeOf("string");
    expect(preparado.body.data.pedido.entregadoEn).toBeNull();

    const retrocesoInvalido = await request(appPropietaria)
      .patch(`/api/pedidos/${pedidoId}/estado`)
      .send({ estado: "recibido" })
      .timeout(limiteHttp);
    expect(retrocesoInvalido.status).toBe(409);

    const entregado = await request(appPropietaria)
      .patch(`/api/pedidos/${pedidoId}/estado`)
      .send({ estado: "entregado" })
      .timeout(limiteHttp);
    expect(entregado.status).toBe(200);
    expect(entregado.body.data.pedido).toMatchObject({
      id: pedidoId,
      estado: "entregado",
    });
    expect(entregado.body.data.pedido.preparadoEn).toBe(preparado.body.data.pedido.preparadoEn);
    expect(entregado.body.data.pedido.entregadoEn).toBeTypeOf("string");

    const persistido = await pool?.query<{
      estado: string;
      preparadoEn: Date;
      entregadoEn: Date;
    }>(
      `SELECT estado,
              preparado_en AS "preparadoEn",
              entregado_en AS "entregadoEn"
       FROM pedidos
       WHERE id = $1 AND cooperativa_id = $2`,
      [pedidoId, cooperativa],
    );
    expect(persistido?.rows[0]).toMatchObject({
      estado: "entregado",
      preparadoEn: new Date(entregado.body.data.pedido.preparadoEn),
      entregadoEn: new Date(entregado.body.data.pedido.entregadoEn),
    });

    const ventas = await request(appPropietaria)
      .get("/api/ventas?desde=2000-01-01&hasta=2100-01-01")
      .timeout(limiteHttp);
    expect(ventas.status).toBe(200);
    expect(ventas.body.data).toMatchObject({
      unidadesVendidas: "2",
      importeTotal: "25.00",
      productos: [{ productoId: producto, unidades: "2", importe: "25.00" }],
      meses: [{ unidades: "2", importe: "25.00" }],
    });
  });
});
