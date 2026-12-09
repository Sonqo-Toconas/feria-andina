import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.js";
import { ErrorNegocioPedido } from "../src/errores/pedidos.errores.js";
import type { ResolverIdentidadAutenticada } from "../src/middleware/pedidos.middleware.js";
import type { ServicioPedidos } from "../src/servicios/pedidos.servicio.js";
import type {
  IdentidadAutenticada,
  PedidoConfirmadoDto,
} from "../src/tipos/pedidos.js";
import type { RepositorioProductos } from "../src/tipos/productos.js";

const repositorioProductos: RepositorioProductos = {
  existeCooperativa: async () => true,
  listarActivos: async () => [
    { id: 2, nombre: "Manta", precio: "62000.00", stock: 3 },
  ],
};

const identidadComprador: IdentidadAutenticada = {
  usuarioId: 31,
  rol: "comprador",
};

const pedidosConfirmados: PedidoConfirmadoDto[] = [
  {
    id: 101,
    compradorId: 31,
    cooperativaId: 4,
    estado: "recibido",
    confirmadoEn: "2026-12-09T12:00:00.000Z",
    preparadoEn: null,
    entregadoEn: null,
    moneda: "ARS",
    lineas: [{
      productoId: 2,
      cantidad: 2,
      precioUnitario: "62000.00",
      subtotal: "124000.00",
    }],
    total: "124000.00",
  },
  {
    id: 102,
    compradorId: 31,
    cooperativaId: 8,
    estado: "recibido",
    confirmadoEn: "2026-12-09T12:00:00.000Z",
    preparadoEn: null,
    entregadoEn: null,
    moneda: "ARS",
    lineas: [{
      productoId: 9,
      cantidad: 1,
      precioUnitario: "14500.50",
      subtotal: "14500.50",
    }],
    total: "14500.50",
  },
];

const bodyValido = {
  productos: [
    { productoId: 2, cantidad: 2 },
    { productoId: 9, cantidad: 1 },
  ],
};

function crearServicio(
  confirmarCarrito: ServicioPedidos["confirmarCarrito"] = async () => ({
    pedidos: pedidosConfirmados,
  }),
): { servicio: ServicioPedidos; confirmarCarrito: typeof confirmarCarrito } {
  const confirmarCarritoDoble = vi.fn(confirmarCarrito);
  return {
    servicio: { confirmarCarrito: confirmarCarritoDoble },
    confirmarCarrito: confirmarCarritoDoble,
  };
}

function crearAppPedidos(
  servicio: ServicioPedidos,
  identidad: IdentidadAutenticada | null | undefined,
) {
  const resolverIdentidad: ResolverIdentidadAutenticada = vi.fn(() => identidad);
  return crearApp(repositorioProductos, { servicioPedidos: servicio, resolverIdentidad });
}

function respuestaError(codigo: string, mensaje: string, details: readonly unknown[] = []) {
  return { error: { code: codigo, message: mensaje, details } };
}

describe("POST /api/pedidos", () => {
  it("confirma el carrito y devuelve exactamente pedidos de varias cooperativas", async () => {
    const servicioDoble = crearServicio();
    const app = crearAppPedidos(servicioDoble.servicio, identidadComprador);

    const respuesta = await request(app)
      .post("/api/pedidos")
      .send(bodyValido);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toEqual({ data: { pedidos: pedidosConfirmados } });
    expect(respuesta.body.data.pedidos[0].total).toBe("124000.00");
    expect(respuesta.body.data.pedidos[1].lineas[0].precioUnitario).toBe("14500.50");
    expect(servicioDoble.confirmarCarrito).toHaveBeenCalledOnce();
    expect(servicioDoble.confirmarCarrito).toHaveBeenCalledWith(identidadComprador, bodyValido);
  });

  it("falla cerrado con 401 si no se inyecta un resolvedor", async () => {
    const respuesta = await request(crearApp(repositorioProductos))
      .post("/api/pedidos")
      .send(bodyValido);

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual(respuestaError("NO_AUTENTICADO", "Se requiere autenticación."));
  });

  it("falla cerrado si el resolvedor de identidad produce un error", async () => {
    const servicioDoble = crearServicio();
    const resolverIdentidad: ResolverIdentidadAutenticada = async () => {
      throw new Error("detalle privado del contexto de autenticación");
    };
    const respuesta = await request(crearApp(repositorioProductos, {
      servicioPedidos: servicioDoble.servicio,
      resolverIdentidad,
    })).post("/api/pedidos").send(bodyValido);

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual(respuestaError("NO_AUTENTICADO", "Se requiere autenticación."));
    expect(JSON.stringify(respuesta.body)).not.toContain("privado");
    expect(servicioDoble.confirmarCarrito).not.toHaveBeenCalled();
  });

  it.each([
    ["identidad ausente", null],
    ["identidad inválida", { usuarioId: 0, rol: "comprador" }],
    ["rol inválido", { usuarioId: 31, rol: "admin" }],
  ])("rechaza con 401 una %s", async (_caso, identidad) => {
    const servicioDoble = crearServicio();
    const respuesta = await request(crearAppPedidos(
      servicioDoble.servicio,
      identidad as IdentidadAutenticada | null,
    )).post("/api/pedidos").send(bodyValido);

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.error.code).toBe("NO_AUTENTICADO");
    expect(servicioDoble.confirmarCarrito).not.toHaveBeenCalled();
  });

  it("rechaza cooperativas con 403 antes de parsear JSON", async () => {
    const servicioDoble = crearServicio();
    const respuesta = await request(crearAppPedidos(
      servicioDoble.servicio,
      { usuarioId: 4, rol: "cooperativa" },
    ))
      .post("/api/pedidos")
      .set("Content-Type", "application/json")
      .send('{"productos":');

    expect(respuesta.status).toBe(403);
    expect(respuesta.body).toEqual(respuestaError(
      "ROL_NO_AUTORIZADO",
      "No tienes permiso para realizar esta operación.",
    ));
    expect(servicioDoble.confirmarCarrito).not.toHaveBeenCalled();
  });

  it("no permite suplantar comprador con cabeceras arbitrarias", async () => {
    const respuesta = await request(crearApp(repositorioProductos))
      .post("/api/pedidos")
      .set("X-User-Id", "31")
      .set("X-Role", "comprador")
      .send(bodyValido);

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.error.code).toBe("NO_AUTENTICADO");
  });

  it("responde 401 a JSON malformado anónimo antes de procesar el body", async () => {
    const respuesta = await request(crearApp(repositorioProductos))
      .post("/api/pedidos")
      .set("Content-Type", "application/json")
      .send('{"productos":');

    expect(respuesta.status).toBe(401);
  });

  it("rechaza el tipo de contenido ausente o no JSON", async () => {
    const servicioDoble = crearServicio();
    const app = crearAppPedidos(servicioDoble.servicio, identidadComprador);

    const respuestaSinTipo = await request(app).post("/api/pedidos");
    const respuestaTexto = await request(app)
      .post("/api/pedidos")
      .set("Content-Type", "text/plain")
      .send(JSON.stringify(bodyValido));

    for (const respuesta of [respuestaSinTipo, respuestaTexto]) {
      expect(respuesta.status).toBe(415);
      expect(respuesta.body).toEqual(respuestaError(
        "TIPO_CONTENIDO_NO_ADMITIDO",
        "Se requiere una solicitud JSON.",
        [{ expected: "application/json" }],
      ));
    }
    expect(servicioDoble.confirmarCarrito).not.toHaveBeenCalled();
  });

  it("admite application/json con charset UTF-8", async () => {
    const servicioDoble = crearServicio();
    const respuesta = await request(crearAppPedidos(
      servicioDoble.servicio,
      identidadComprador,
    ))
      .post("/api/pedidos")
      .set("Content-Type", "application/json; charset=utf-8")
      .send(bodyValido);

    expect(respuesta.status).toBe(201);
    expect(servicioDoble.confirmarCarrito).toHaveBeenCalledOnce();
  });

  it("mapea JSON malformado y body vacío a 400 sin invocar el servicio", async () => {
    const servicioDoble = crearServicio();
    const app = crearAppPedidos(servicioDoble.servicio, identidadComprador);
    const malformado = await request(app)
      .post("/api/pedidos")
      .set("Content-Type", "application/json")
      .send('{"productos":');
    const vacio = await request(app)
      .post("/api/pedidos")
      .set("Content-Type", "application/json")
      .send("");

    for (const respuesta of [malformado, vacio]) {
      expect(respuesta.status).toBe(400);
      expect(respuesta.body).toEqual(respuestaError(
        "SOLICITUD_INVALIDA",
        "La solicitud no tiene un formato válido.",
      ));
    }
    expect(servicioDoble.confirmarCarrito).not.toHaveBeenCalled();
  });

  it("rechaza bodies mayores a 32768 bytes y no filtra errores de charset", async () => {
    const servicioDoble = crearServicio();
    const app = crearAppPedidos(servicioDoble.servicio, identidadComprador);
    const demasiadoGrande = await request(app)
      .post("/api/pedidos")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ valor: "x".repeat(33 * 1024) }));
    const charsetInvalido = await request(app)
      .post("/api/pedidos")
      .set("Content-Type", "application/json; charset=iso-8859-1")
      .send(JSON.stringify(bodyValido));
    const codificacionInvalida = await request(app)
      .post("/api/pedidos")
      .set("Content-Type", "application/json")
      .set("Content-Encoding", "compress")
      .send(JSON.stringify(bodyValido));

    expect(demasiadoGrande.status).toBe(413);
    expect(demasiadoGrande.body).toEqual(respuestaError(
      "CUERPO_DEMASIADO_GRANDE",
      "El contenido de la solicitud supera el límite permitido.",
      [{ limiteBytes: 32768 }],
    ));
    expect(charsetInvalido.status).toBe(415);
    expect(charsetInvalido.body).toEqual(respuestaError(
      "TIPO_CONTENIDO_NO_ADMITIDO",
      "Se requiere una solicitud JSON.",
      [{ expected: "application/json" }],
    ));
    expect(JSON.stringify(charsetInvalido.body)).not.toContain("iso-8859-1");
    expect(codificacionInvalida.status).toBe(415);
    expect(codificacionInvalida.body).toEqual(respuestaError(
      "TIPO_CONTENIDO_NO_ADMITIDO",
      "Se requiere una solicitud JSON.",
      [{ expected: "application/json" }],
    ));
    expect(JSON.stringify(codificacionInvalida.body)).not.toContain("compress");
    expect(servicioDoble.confirmarCarrito).not.toHaveBeenCalled();
  });

  it.each([
    ["SOLICITUD_INVALIDA", 400, "La solicitud no tiene un formato válido.", []],
    ["PRODUCTO_DUPLICADO", 400, "Cada producto debe aparecer una sola vez en el carrito.", [{ productoId: 7 }]],
    ["NO_AUTENTICADO", 401, "Se requiere autenticación.", []],
    ["ROL_NO_AUTORIZADO", 403, "No tienes permiso para realizar esta operación.", []],
    ["PRODUCTO_NO_ENCONTRADO", 404, "No se encontró uno o más productos.", [{ productoId: 7 }]],
    ["PRODUCTO_NO_DISPONIBLE", 409, "Uno o más productos no están disponibles.", [{ productoId: 7 }]],
    ["STOCK_INSUFICIENTE", 409, "No hay stock suficiente para confirmar el carrito.", [{ productoId: 7 }]],
    ["CONFLICTO_CONCURRENTE", 409, "El recurso cambió durante la operación; vuelve a consultar su estado.", []],
    ["ERROR_INTERNO", 500, "Ocurrió un error interno.", []],
  ] as const)("mapea el error de servicio %s", async (codigo, estado, mensaje, detalles) => {
    const codigoConProducto = codigo === "PRODUCTO_DUPLICADO"
      || codigo === "PRODUCTO_NO_ENCONTRADO"
      || codigo === "PRODUCTO_NO_DISPONIBLE"
      || codigo === "STOCK_INSUFICIENTE";
    const servicioDoble = crearServicio(async () => {
      throw new ErrorNegocioPedido(codigo, codigoConProducto ? 7 : undefined);
    });
    const respuesta = await request(crearAppPedidos(
      servicioDoble.servicio,
      identidadComprador,
    )).post("/api/pedidos").send(bodyValido);

    expect(respuesta.status).toBe(estado);
    expect(respuesta.body).toEqual(respuestaError(codigo, mensaje, detalles));
  });

  it("convierte errores inesperados a 500 sin filtrar detalles internos", async () => {
    const servicioDoble = crearServicio(async () => {
      throw new Error("SQLSTATE 23505: constraint usuarios_secretos stack trace");
    });
    const respuesta = await request(crearAppPedidos(
      servicioDoble.servicio,
      identidadComprador,
    )).post("/api/pedidos").send(bodyValido);

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual(respuestaError("ERROR_INTERNO", "Ocurrió un error interno."));
    expect(JSON.stringify(respuesta.body)).not.toMatch(/SQLSTATE|constraint|stack trace/);
  });

  it("conserva health check, catálogo y 404 de rutas desconocidas", async () => {
    const app = crearApp(repositorioProductos);
    const health = await request(app).get("/api/health");
    const catalogo = await request(app).get("/api/productos?cooperativaId=4");
    const desconocida = await request(app).get("/api/no-existe");

    expect(health.status).toBe(200);
    expect(health.body).toEqual({ status: "ok" });
    expect(catalogo.status).toBe(200);
    expect(catalogo.body).toEqual([
      { id: 2, nombre: "Manta", precio: 62000, stock: 3 },
    ]);
    expect(desconocida.status).toBe(404);
    expect(desconocida.body).toEqual({ error: "Ruta no encontrada" });
  });
});