import type { Pool } from "pg";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.js";
import { crearRepositorioProductos } from "../src/repositorios/productos.repositorio.js";
import { crearServicioProductos } from "../src/servicios/productos.servicio.js";
import type {
  ProductoDesdePostgres,
  RepositorioProductos,
} from "../src/tipos/productos.js";

const productosDePrueba: ProductoDesdePostgres[] = [
  { id: 2, nombre: "Manta", precio: "62000.00", stock: 0 },
  { id: 8, nombre: "Bufanda", precio: "14500.50", stock: 12 },
];

function crearRepositorioDePrueba(
  opciones: {
    existeCooperativa?: boolean;
    listarActivos?: ProductoDesdePostgres[];
    errorListado?: Error;
  } = {},
) {
  const existeCooperativa = vi.fn(async () => opciones.existeCooperativa ?? true);
  const listarActivos = vi.fn(async () => {
    if (opciones.errorListado) {
      throw opciones.errorListado;
    }
    return opciones.listarActivos ?? productosDePrueba;
  });
  const repositorio: RepositorioProductos = { existeCooperativa, listarActivos };

  return { repositorio, existeCooperativa, listarActivos };
}

describe("GET /api/productos", () => {
  it("devuelve directamente los productos esperados con precio numérico", async () => {
    const { repositorio } = crearRepositorioDePrueba();
    const respuesta = await request(crearApp(repositorio))
      .get("/api/productos?cooperativaId=1");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([
      { id: 2, nombre: "Manta", precio: 62000, stock: 0 },
      { id: 8, nombre: "Bufanda", precio: 14500.5, stock: 12 },
    ]);
  });

  it("usa la primera página cuando pagina está ausente", async () => {
    const { repositorio, listarActivos } = crearRepositorioDePrueba();

    const respuesta = await request(crearApp(repositorio))
      .get("/api/productos?cooperativaId=1");

    expect(respuesta.status).toBe(200);
    expect(listarActivos).toHaveBeenCalledWith(1, 1);
  });

  it("envía la segunda página al servicio", async () => {
    const { repositorio, listarActivos } = crearRepositorioDePrueba();

    const respuesta = await request(crearApp(repositorio))
      .get("/api/productos?cooperativaId=1&pagina=2");

    expect(respuesta.status).toBe(200);
    expect(listarActivos).toHaveBeenCalledWith(1, 2);
  });

  it("acepta el valor máximo de INTEGER para cooperativaId y pagina", async () => {
    const { repositorio, existeCooperativa, listarActivos } = crearRepositorioDePrueba();

    const respuesta = await request(crearApp(repositorio))
      .get("/api/productos?cooperativaId=2147483647&pagina=2147483647");

    expect(respuesta.status).toBe(200);
    expect(existeCooperativa).toHaveBeenCalledWith(2_147_483_647);
    expect(listarActivos).toHaveBeenCalledWith(2_147_483_647, 2_147_483_647);
  });

  it.each([
    ["cooperativaId ausente", "/api/productos", "cooperativaId inválido"],
    ["cooperativaId vacío", "/api/productos?cooperativaId=", "cooperativaId inválido"],
    ["cooperativaId no numérico", "/api/productos?cooperativaId=abc", "cooperativaId inválido"],
    ["cooperativaId Infinity", "/api/productos?cooperativaId=Infinity", "cooperativaId inválido"],
    ["cooperativaId NaN", "/api/productos?cooperativaId=NaN", "cooperativaId inválido"],
    ["cooperativaId negativo", "/api/productos?cooperativaId=-1", "cooperativaId inválido"],
    ["cooperativaId cero", "/api/productos?cooperativaId=0", "cooperativaId inválido"],
    ["cooperativaId decimal", "/api/productos?cooperativaId=1.5", "cooperativaId inválido"],
    ["cooperativaId exponencial", "/api/productos?cooperativaId=1e2", "cooperativaId inválido"],
    ["cooperativaId fuera de rango", "/api/productos?cooperativaId=2147483648", "cooperativaId inválido"],
    ["pagina vacía", "/api/productos?cooperativaId=1&pagina=", "pagina inválida"],
    ["pagina negativa", "/api/productos?cooperativaId=1&pagina=-1", "pagina inválida"],
    ["pagina cero", "/api/productos?cooperativaId=1&pagina=0", "pagina inválida"],
    ["pagina no numérica", "/api/productos?cooperativaId=1&pagina=abc", "pagina inválida"],
    ["pagina Infinity", "/api/productos?cooperativaId=1&pagina=Infinity", "pagina inválida"],
    ["pagina decimal", "/api/productos?cooperativaId=1&pagina=1.5", "pagina inválida"],
    ["pagina exponencial", "/api/productos?cooperativaId=1&pagina=1e2", "pagina inválida"],
    ["pagina fuera de rango", "/api/productos?cooperativaId=1&pagina=2147483648", "pagina inválida"],
    ["cooperativaId repetido", "/api/productos?cooperativaId=1&cooperativaId=2", "cooperativaId inválido"],
    ["pagina repetida", "/api/productos?cooperativaId=1&pagina=1&pagina=2", "pagina inválida"],
    ["parámetro anidado", "/api/productos?cooperativaId%5Bid%5D=1", "Parámetros de consulta inválidos"],
    ["parámetro desconocido", "/api/productos?cooperativaId=1&orden=asc", "Parámetros de consulta inválidos"],
    ["inyección SQL en cooperativaId", "/api/productos?cooperativaId=1%20OR%201%3D1", "cooperativaId inválido"],
    ["inyección SQL en pagina", "/api/productos?cooperativaId=1&pagina=1%20OR%201%3D1", "pagina inválida"],
    ["espacios externos en cooperativaId", "/api/productos?cooperativaId=%201%20", "cooperativaId inválido"],
    ["espacios externos en pagina", "/api/productos?cooperativaId=1&pagina=%201%20", "pagina inválida"],
    ["saltos de línea en cooperativaId", "/api/productos?cooperativaId=%0A1%0A", "cooperativaId inválido"],
    ["saltos de línea en pagina", "/api/productos?cooperativaId=1&pagina=%0A1%0A", "pagina inválida"],
  ])("rechaza %s antes de consultar el repositorio", async (_caso, ruta, error) => {
    const { repositorio, existeCooperativa, listarActivos } = crearRepositorioDePrueba();

    const respuesta = await request(crearApp(repositorio)).get(ruta);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error });
    expect(existeCooperativa).not.toHaveBeenCalled();
    expect(listarActivos).not.toHaveBeenCalled();
  });

  it("responde 404 cuando el ID no corresponde a una cooperativa", async () => {
    const { repositorio, listarActivos } = crearRepositorioDePrueba({ existeCooperativa: false });

    const respuesta = await request(crearApp(repositorio))
      .get("/api/productos?cooperativaId=99");

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({ error: "Cooperativa no encontrada" });
    expect(listarActivos).not.toHaveBeenCalled();
  });

  it("no considera cooperativa a una cuenta con rol comprador", async () => {
    const { repositorio } = crearRepositorioDePrueba({ existeCooperativa: false });

    const respuesta = await request(crearApp(repositorio))
      .get("/api/productos?cooperativaId=3");

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({ error: "Cooperativa no encontrada" });
  });

  it("responde una lista vacía si la página no tiene resultados", async () => {
    const { repositorio } = crearRepositorioDePrueba({ listarActivos: [] });

    const respuesta = await request(crearApp(repositorio))
      .get("/api/productos?cooperativaId=1&pagina=9");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([]);
  });

  it("incluye productos activos sin stock", async () => {
    const { repositorio } = crearRepositorioDePrueba();

    const respuesta = await request(crearApp(repositorio))
      .get("/api/productos?cooperativaId=1");

    expect(respuesta.body).toContainEqual({
      id: 2,
      nombre: "Manta",
      precio: 62000,
      stock: 0,
    });
  });

  it("responde 500 sin exponer los detalles de un error inesperado", async () => {
    const { repositorio } = crearRepositorioDePrueba({
      errorListado: new Error("detalle interno de PostgreSQL"),
    });

    const respuesta = await request(crearApp(repositorio))
      .get("/api/productos?cooperativaId=1");

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({ error: "Error interno del servidor" });
    expect(JSON.stringify(respuesta.body)).not.toContain("PostgreSQL");
  });
});

describe("repositorio de productos", () => {
  it("comprueba el rol cooperativa con el ID como parámetro", async () => {
    const consulta = vi.fn(async () => ({ rows: [{ existe: true }] }));
    const repositorio = crearRepositorioProductos({ query: consulta } as unknown as Pool);

    await expect(repositorio.existeCooperativa(7)).resolves.toBe(true);

    expect(consulta).toHaveBeenCalledOnce();
    const [sql, parametros] = consulta.mock.calls[0] as unknown as [string, number[]];
    expect(sql).toMatch(/SELECT EXISTS\s*\(/);
    expect(sql).toContain("WHERE id = $1");
    expect(sql).toContain("rol = 'cooperativa'");
    expect(sql).not.toContain("WHERE id = 7");
    expect(parametros).toEqual([7]);
    expect(sql).not.toContain("contrasena_hash");
  });

  it("consulta columnas explícitas y la primera página con desplazamiento cero", async () => {
    const consulta = vi.fn(async () => ({ rows: [] }));
    const repositorio = crearRepositorioProductos({ query: consulta } as unknown as Pool);

    await repositorio.listarActivos(7, 1);

    expect(consulta).toHaveBeenCalledOnce();
    const [sql, parametros] = consulta.mock.calls[0] as unknown as [string, number[]];
    expect(sql).toMatch(/SELECT\s+id, nombre, precio, stock\s+FROM productos/i);
    expect(sql).toContain("WHERE cooperativa_id = $1");
    expect(sql).toContain("activo = TRUE");
    expect(sql).toContain("ORDER BY id ASC");
    expect(sql).toContain("LIMIT $2 OFFSET $3");
    expect(sql).not.toMatch(/SELECT\s+\*/i);
    expect(sql).not.toContain("cooperativa_id = 7");
    expect(parametros).toEqual([7, 20, 0]);
  });

  it("usa desplazamiento veinte en la segunda página", async () => {
    const consulta = vi.fn(async () => ({ rows: [] }));
    const repositorio = crearRepositorioProductos({ query: consulta } as unknown as Pool);

    await repositorio.listarActivos(7, 2);

    const [sql, parametros] = consulta.mock.calls[0] as unknown as [string, number[]];
    expect(sql).toContain("WHERE cooperativa_id = $1");
    expect(sql).toContain("activo = TRUE");
    expect(parametros).toEqual([7, 20, 20]);
  });

  it("calcula el desplazamiento máximo de INTEGER sin perder precisión", async () => {
    const consulta = vi.fn(async () => ({ rows: [] }));
    const repositorio = crearRepositorioProductos({ query: consulta } as unknown as Pool);
    const paginaMaxima = 2_147_483_647;
    const desplazamientoMaximo = (paginaMaxima - 1) * 20;

    await repositorio.listarActivos(paginaMaxima, paginaMaxima);

    const [, parametros] = consulta.mock.calls[0] as unknown as [string, number[]];
    expect(Number.isSafeInteger(desplazamientoMaximo)).toBe(true);
    expect(desplazamientoMaximo).toBe(42_949_672_920);
    expect(parametros).toEqual([paginaMaxima, 20, desplazamientoMaximo]);
  });
});

describe("servicio de productos", () => {
  it("comprueba la cooperativa antes de listar productos", async () => {
    const llamadas: string[] = [];
    const repositorio: RepositorioProductos = {
      existeCooperativa: vi.fn(async () => {
        llamadas.push("existencia");
        return true;
      }),
      listarActivos: vi.fn(async () => {
        llamadas.push("listado");
        return productosDePrueba;
      }),
    };

    await crearServicioProductos(repositorio).listarProductos(7, 1);

    expect(llamadas).toEqual(["existencia", "listado"]);
  });

  it("no lista productos si la cooperativa no existe", async () => {
    const repositorio: RepositorioProductos = {
      existeCooperativa: vi.fn(async () => false),
      listarActivos: vi.fn(async () => productosDePrueba),
    };

    await expect(crearServicioProductos(repositorio).listarProductos(99, 1))
      .resolves.toBeNull();
    expect(repositorio.listarActivos).not.toHaveBeenCalled();
  });

  it("convierte precios decimales y conserva precio y stock iguales a cero", async () => {
    const repositorio: RepositorioProductos = {
      existeCooperativa: vi.fn(async () => true),
      listarActivos: vi.fn(async () => [
        { id: 1, nombre: "Pieza", precio: "12.34", stock: 5 },
        { id: 2, nombre: "Muestra", precio: "0.00", stock: 0 },
      ]),
    };

    await expect(crearServicioProductos(repositorio).listarProductos(7, 1))
      .resolves.toEqual([
        { id: 1, nombre: "Pieza", precio: 12.34, stock: 5 },
        { id: 2, nombre: "Muestra", precio: 0, stock: 0 },
      ]);
  });
});