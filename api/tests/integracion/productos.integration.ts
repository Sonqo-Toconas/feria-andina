import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import type { Pool } from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { crearApp } from "../../src/app.js";
import { cerrarPool } from "../../src/config/baseDatos.js";
import { cargarEntorno } from "../../src/config/entorno.js";
import { crearRepositorioProductos } from "../../src/repositorios/productos.repositorio.js";
import { crearPoolIntegracion } from "./poolIntegracion.js";

type ProductoRespuesta = {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
};

type CuentaSeed = {
  id: number;
  nombre: string;
  email: string;
  rol: string;
};

const correosSeed = {
  puna: "cooperativa.puna@example.test",
  quebrada: "cooperativa.quebrada@example.test",
  comprador: "comprador.demo@example.test",
} as const;

const nombresProductosPuna = [
  "Poncho tejido en telar",
  "Manta de lana de llama",
  "Bufanda de lana natural",
  "Chullo con guarda andina",
  "Camino de mesa puneño",
  "Alfombra de lana",
  "Guantes tejidos",
  "Faja con diseño ancestral",
  "Tapiz Cerro de Siete Colores",
  "Bolsa de telar",
  "Chal de lana de oveja",
  "Medias de lana",
  "Set de individuales tejidos",
  "Muñeca vestida con ropa puneña",
  "Cinto de lana",
  "Gorra de lana",
  "Mantel de telar",
  "Ponchito infantil",
  "Tapiz de cardones",
  "Bolso matero de telar",
  "Aguayo multicolor",
  "Manta para cuna",
  "Canasto de fibras naturales",
  "Muñeco de llama tejido",
  "Pan casero de maíz",
] as const;

const nombresProductosQuebrada = [
  "Vasija de cerámica de Tilcara",
  "Cuenco de cerámica esmaltada",
  "Máscara ceremonial decorativa",
  "Lámpara de cerámica",
] as const;

const nombresProductosInactivos = [
  "Muestra de tejido fuera de catálogo",
  "Pieza de cerámica fuera de catálogo",
] as const;

const directorioTests = dirname(fileURLToPath(import.meta.url));
const rutaEntornoIntegracion = resolve(directorioTests, "../../.env.test");
let pool: Pool | undefined;
let aplicacion: ReturnType<typeof crearApp>;
let idPuna: number;
let idQuebrada: number;
let idComprador: number;
const limiteHttp = { response: 20000, deadline: 20000 };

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

function exigirDatosSeed(
  condicion: boolean,
): asserts condicion {
  if (!condicion) {
    throw new Error("La base de integración no contiene los datos esperados del seed.");
  }
}

async function consultarPagina(
  cooperativaId: number,
  pagina?: number,
): Promise<{ status: number; productos: ProductoRespuesta[] }> {
  const consulta = request(aplicacion).get("/api/productos")
    .query({ cooperativaId });
  const respuesta = await (pagina === undefined ? consulta : consulta.query({ pagina }))
    .timeout(limiteHttp);

  return {
    status: respuesta.status,
    productos: respuesta.body as ProductoRespuesta[],
  };
}

beforeAll(async () => {
  const configuracion = cargarConfiguracionIntegracion();
  pool = crearPoolIntegracion(configuracion);

  try {
    const identidad = await pool.query<{ base: string; usuario: string }>(
      "SELECT current_database() AS base, current_user AS usuario",
    );
    exigirDatosSeed(
      identidad.rows[0]?.base === "feria_andina_test" &&
      identidad.rows[0]?.usuario === "feria_test",
    );

    const cuentas = await pool.query<CuentaSeed>(
      `SELECT id, nombre, email, rol
       FROM usuarios
       WHERE email = ANY($1::text[])`,
      [Object.values(correosSeed)],
    );
    const cuentaPuna = cuentas.rows.find((cuenta) => cuenta.email === correosSeed.puna);
    const cuentaQuebrada = cuentas.rows.find((cuenta) => cuenta.email === correosSeed.quebrada);
    const cuentaComprador = cuentas.rows.find((cuenta) => cuenta.email === correosSeed.comprador);

    exigirDatosSeed(
      cuentas.rows.length === 3 &&
      cuentaPuna?.nombre === "Cooperativa Textil Puna Clara" &&
      cuentaPuna.rol === "cooperativa" &&
      cuentaQuebrada?.nombre === "Cooperativa Artesanal Quebrada Viva" &&
      cuentaQuebrada.rol === "cooperativa" &&
      cuentaComprador?.nombre === "Comprador Demo" &&
      cuentaComprador.rol === "comprador",
    );

    idPuna = cuentaPuna.id;
    idQuebrada = cuentaQuebrada.id;
    idComprador = cuentaComprador.id;

    const resumenProductos = await pool.query<{
      cooperativa_id: number;
      total: number;
      activos: number;
      inactivos: number;
      activos_sin_stock: number;
    }>(
      `SELECT cooperativa_id,
              COUNT(*)::INTEGER AS total,
              COUNT(*) FILTER (WHERE activo)::INTEGER AS activos,
              COUNT(*) FILTER (WHERE NOT activo)::INTEGER AS inactivos,
              COUNT(*) FILTER (WHERE activo AND stock = 0)::INTEGER AS activos_sin_stock
       FROM productos
       WHERE cooperativa_id = ANY($1::INTEGER[])
       GROUP BY cooperativa_id`,
      [[idPuna, idQuebrada]],
    );
    const resumenPuna = resumenProductos.rows.find((fila) => fila.cooperativa_id === idPuna);
    const resumenQuebrada = resumenProductos.rows.find(
      (fila) => fila.cooperativa_id === idQuebrada,
    );

    exigirDatosSeed(
      resumenPuna?.total === 26 &&
      resumenPuna.activos === 25 &&
      resumenPuna.inactivos === 1 &&
      resumenPuna.activos_sin_stock === 2 &&
      resumenQuebrada?.total === 5 &&
      resumenQuebrada.activos === 4 &&
      resumenQuebrada.inactivos === 1 &&
      resumenQuebrada.activos_sin_stock === 1,
    );

    aplicacion = crearApp(crearRepositorioProductos(pool));
  } catch (error) {
    try {
      await cerrarPool(pool);
    } catch (errorCierre) {
      pool = undefined;
      throw new AggregateError(
        [error, errorCierre],
        "Fallaron la preparación de catálogo y el cierre del pool.",
        { cause: errorCierre },
      );
    }
    pool = undefined;
    throw new Error(
      "No se pudo preparar la integración; verificar PostgreSQL, la identidad de la base y el seed.",
      { cause: error },
    );
  }
});

afterAll(async () => {
  if (pool) {
    await cerrarPool(pool);
    pool = undefined;
  }
});

describe("GET /api/productos con PostgreSQL real", () => {
  it("devuelve las dos páginas de Puna Clara y una tercera vacía", async () => {
    const primera = await consultarPagina(idPuna, 1);
    const segunda = await consultarPagina(idPuna, 2);
    const tercera = await consultarPagina(idPuna, 3);

    expect(primera.status).toBe(200);
    expect(primera.productos).toHaveLength(20);
    expect(segunda.status).toBe(200);
    expect(segunda.productos).toHaveLength(5);
    expect([
      ...primera.productos.map((producto) => producto.nombre),
      ...segunda.productos.map((producto) => producto.nombre),
    ].sort()).toEqual([...nombresProductosPuna].sort());
    expect(tercera).toEqual({ status: 200, productos: [] });
  });

  it("usa la primera página cuando pagina está ausente", async () => {
    const primera = await consultarPagina(idPuna, 1);
    const predeterminada = await consultarPagina(idPuna);

    expect(predeterminada).toEqual(primera);
  });

  it("devuelve los cuatro productos activos de Quebrada Viva y luego una página vacía", async () => {
    const primera = await consultarPagina(idQuebrada, 1);
    const segunda = await consultarPagina(idQuebrada, 2);

    expect(primera.status).toBe(200);
    expect(primera.productos).toHaveLength(4);
    expect(primera.productos.map((producto) => producto.nombre).sort())
      .toEqual([...nombresProductosQuebrada].sort());
    expect(segunda).toEqual({ status: 200, productos: [] });
  });

  it("mantiene IDs únicos y ascendentes entre páginas, sin mezclar cooperativas", async () => {
    const puna = [
      ...(await consultarPagina(idPuna, 1)).productos,
      ...(await consultarPagina(idPuna, 2)).productos,
    ];
    const quebrada = (await consultarPagina(idQuebrada, 1)).productos;
    const idsPuna = puna.map((producto) => producto.id);
    const idsQuebrada = quebrada.map((producto) => producto.id);

    expect(new Set(idsPuna).size).toBe(idsPuna.length);
    expect(idsPuna).toEqual([...idsPuna].sort((a, b) => a - b));
    expect(new Set(idsQuebrada).size).toBe(idsQuebrada.length);
    expect(idsQuebrada).toEqual([...idsQuebrada].sort((a, b) => a - b));
    expect(puna.every((producto) => nombresProductosPuna.includes(
      producto.nombre as (typeof nombresProductosPuna)[number],
    ))).toBe(true);
    expect(quebrada.every((producto) => nombresProductosQuebrada.includes(
      producto.nombre as (typeof nombresProductosQuebrada)[number],
    ))).toBe(true);
    expect(puna.some((producto) => nombresProductosQuebrada.includes(
      producto.nombre as (typeof nombresProductosQuebrada)[number],
    ))).toBe(false);
    expect(quebrada.some((producto) => nombresProductosPuna.includes(
      producto.nombre as (typeof nombresProductosPuna)[number],
    ))).toBe(false);
  });

  it("excluye los productos inactivos del seed", async () => {
    const visibles = [
      ...(await consultarPagina(idPuna, 1)).productos,
      ...(await consultarPagina(idPuna, 2)).productos,
      ...(await consultarPagina(idQuebrada, 1)).productos,
    ];

    expect(nombresProductosInactivos.some((nombre) =>
      visibles.some((producto) => producto.nombre === nombre),
    )).toBe(false);
  });

  it("conserva los productos activos sin stock de ambas cooperativas", async () => {
    const puna = [
      ...(await consultarPagina(idPuna, 1)).productos,
      ...(await consultarPagina(idPuna, 2)).productos,
    ];
    const quebrada = (await consultarPagina(idQuebrada, 1)).productos;

    expect(puna).toContainEqual(expect.objectContaining({
      nombre: "Manta de lana de llama",
      precio: 62000,
      stock: 0,
    }));
    expect(puna).toContainEqual(expect.objectContaining({
      nombre: "Pan casero de maíz",
      precio: 3500,
      stock: 0,
    }));
    expect(quebrada).toContainEqual(expect.objectContaining({
      nombre: "Cuenco de cerámica esmaltada",
      precio: 12500,
      stock: 0,
    }));
  });

  it("devuelve exclusivamente el DTO y precios numéricos finitos no negativos", async () => {
    const primeraPuna = await consultarPagina(idPuna, 1);
    const segundaPuna = await consultarPagina(idPuna, 2);
    const primeraQuebrada = await consultarPagina(idQuebrada, 1);

    expect(primeraPuna.status).toBe(200);
    expect(segundaPuna.status).toBe(200);
    expect(primeraQuebrada.status).toBe(200);

    const productos = [
      ...primeraPuna.productos,
      ...segundaPuna.productos,
      ...primeraQuebrada.productos,
    ];

    expect(productos).toHaveLength(29);

    for (const producto of productos) {
      expect(Object.keys(producto).sort()).toEqual(["id", "nombre", "precio", "stock"]);
      expect(typeof producto.precio).toBe("number");
      expect(Number.isFinite(producto.precio)).toBe(true);
      expect(producto.precio).toBeGreaterThanOrEqual(0);
    }
  });

  it("responde 404 para el comprador y para un ID de cooperativa inexistente", async () => {
    const comprador = await request(aplicacion)
      .get("/api/productos")
      .query({ cooperativaId: idComprador })
      .timeout(limiteHttp);
    const inexistente = await request(aplicacion)
      .get("/api/productos")
      .query({ cooperativaId: 2_147_483_647 })
      .timeout(limiteHttp);

    expect(comprador.status).toBe(404);
    expect(comprador.body).toEqual({ error: "Cooperativa no encontrada" });
    expect(inexistente.status).toBe(404);
    expect(inexistente.body).toEqual({ error: "Cooperativa no encontrada" });
  });

  it("responde 400 sin cooperativaId o con página negativa", async () => {
    const sinCooperativa = await request(aplicacion).get("/api/productos").timeout(limiteHttp);
    const paginaNegativa = await request(aplicacion)
      .get("/api/productos")
      .query({ cooperativaId: idPuna, pagina: -1 })
      .timeout(limiteHttp);

    expect(sinCooperativa.status).toBe(400);
    expect(sinCooperativa.body).toEqual({ error: "cooperativaId inválido" });
    expect(paginaNegativa.status).toBe(400);
    expect(paginaNegativa.body).toEqual({ error: "pagina inválida" });
  });

  it("acepta la página INTEGER máxima como arreglo vacío para una cooperativa existente", async () => {
    const respuesta = await consultarPagina(idPuna, 2_147_483_647);

    expect(respuesta.status).toBe(200);
    expect(respuesta.productos).toEqual([]);
  });
});