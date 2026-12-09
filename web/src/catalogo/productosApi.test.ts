import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerProductos } from "./productosApi";

const fetchSimulado = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchSimulado.mockReset();
  vi.stubGlobal("fetch", fetchSimulado);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("obtenerProductos", () => {
  it("consulta la ruta relativa y acepta una lista válida", async () => {
    const productos = [{ id: 1, nombre: "Producto", precio: 12500, stock: 4 }];
    fetchSimulado.mockResolvedValue(
      new Response(JSON.stringify(productos), { status: 200 }),
    );

    await expect(obtenerProductos({ cooperativaId: 1 })).resolves.toEqual(
      productos,
    );
    expect(fetchSimulado).toHaveBeenCalledWith(
      "/api/productos?cooperativaId=1&pagina=1",
      { signal: undefined },
    );
  });

  it("acepta un arreglo vacío y pagina explícita", async () => {
    fetchSimulado.mockResolvedValue(new Response("[]", { status: 200 }));

    await expect(
      obtenerProductos({ cooperativaId: 2, pagina: 3 }),
    ).resolves.toEqual([]);
    expect(fetchSimulado).toHaveBeenCalledWith(
      "/api/productos?cooperativaId=2&pagina=3",
      { signal: undefined },
    );
  });

  it("acepta productos válidos con stock cero y precio cero", async () => {
    const productos = [
      { id: 1, nombre: "Sin stock", precio: 12500, stock: 0 },
      { id: 2, nombre: "Sin costo", precio: 0, stock: 3 },
    ];
    fetchSimulado.mockResolvedValue(
      new Response(JSON.stringify(productos), { status: 200 }),
    );

    await expect(obtenerProductos({ cooperativaId: 1 })).resolves.toEqual(
      productos,
    );
  });

  it.each([
    [{ cooperativaId: 0 }, "cooperativa"],
    [{ cooperativaId: 2_147_483_648 }, "cooperativa"],
    [{ cooperativaId: 1.5 }, "cooperativa"],
    [{ cooperativaId: Number.NaN }, "cooperativa"],
    [{ cooperativaId: Number.POSITIVE_INFINITY }, "cooperativa"],
    [{ cooperativaId: 1, pagina: 0 }, "página"],
    [{ cooperativaId: 1, pagina: 2_147_483_648 }, "página"],
    [{ cooperativaId: 1, pagina: Number.NaN }, "página"],
    [{ cooperativaId: 1, pagina: Number.POSITIVE_INFINITY }, "página"],
  ])("rechaza parámetros inválidos %#", async (parametros, mensaje) => {
    await expect(
      obtenerProductos(parametros as { cooperativaId: number; pagina?: number }),
    ).rejects.toThrow(mensaje);
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it("acepta los parámetros en su límite superior", async () => {
    fetchSimulado.mockResolvedValue(new Response("[]", { status: 200 }));

    await expect(
      obtenerProductos({ cooperativaId: 2_147_483_647, pagina: 2_147_483_647 }),
    ).resolves.toEqual([]);
    expect(fetchSimulado).toHaveBeenCalledWith(
      "/api/productos?cooperativaId=2147483647&pagina=2147483647",
      { signal: undefined },
    );
  });

  it.each([
    { id: 0, nombre: "Producto", precio: 1, stock: 1 },
    { id: 1, nombre: " ", precio: 1, stock: 1 },
    { id: 1, nombre: "Producto", precio: Number.NaN, stock: 1 },
    { id: 1, nombre: "Producto", precio: "1", stock: 1 },
    { id: 1, nombre: "Producto", precio: -1, stock: 1 },
    { id: 1, nombre: "Producto", precio: 1, stock: -1 },
    { id: 1, nombre: "Producto", precio: 1, stock: 1.5 },
  ])("rechaza productos con campos inválidos", async (producto) => {
    fetchSimulado.mockResolvedValue(
      new Response(JSON.stringify([producto]), { status: 200 }),
    );

    await expect(obtenerProductos({ cooperativaId: 1 })).rejects.toThrow(
      "formato inválido",
    );
  });

  it.each([
    null,
    { id: 1, nombre: "Producto", precio: 1, stock: 1 },
  ])("rechaza respuestas que no son arreglos", async (respuesta) => {
    fetchSimulado.mockResolvedValue(
      new Response(JSON.stringify(respuesta), { status: 200 }),
    );

    await expect(obtenerProductos({ cooperativaId: 1 })).rejects.toThrow(
      "formato inválido",
    );
  });

  it("rechaza un arreglo que contiene null", async () => {
    fetchSimulado.mockResolvedValue(
      new Response(JSON.stringify([null]), { status: 200 }),
    );

    await expect(obtenerProductos({ cooperativaId: 1 })).rejects.toThrow(
      "formato inválido",
    );
  });

  it.each([
    { nombre: "Producto", precio: 1, stock: 1 },
    { id: 1, precio: 1, stock: 1 },
    { id: 1, nombre: "Producto", stock: 1 },
    { id: 1, nombre: "Producto", precio: 1 },
  ])("rechaza productos sin una propiedad obligatoria", async (producto) => {
    fetchSimulado.mockResolvedValue(
      new Response(JSON.stringify([producto]), { status: 200 }),
    );

    await expect(obtenerProductos({ cooperativaId: 1 })).rejects.toThrow(
      "formato inválido",
    );
  });

  it.each([
    [400, "parámetros"],
    [404, "cooperativa"],
    [500, "no está disponible"],
  ])("traduce el error HTTP %i a un mensaje seguro", async (status, mensaje) => {
    fetchSimulado.mockResolvedValue(
      new Response(JSON.stringify({ error: "detalle interno" }), { status }),
    );

    await expect(obtenerProductos({ cooperativaId: 1 })).rejects.toThrow(
      mensaje,
    );
    await expect(obtenerProductos({ cooperativaId: 1 })).rejects.not.toThrow(
      "detalle interno",
    );
  });

  it("maneja errores de red y JSON inválido", async () => {
    fetchSimulado.mockRejectedValue(new Error("fallo interno"));
    await expect(obtenerProductos({ cooperativaId: 1 })).rejects.toThrow(
      "conectar con el catálogo",
    );

    fetchSimulado.mockResolvedValue(new Response("no es json", { status: 200 }));
    await expect(obtenerProductos({ cooperativaId: 1 })).rejects.toThrow(
      "respuesta inválida",
    );
  });

  it("propaga las cancelaciones", async () => {
    const controlador = new AbortController();
    fetchSimulado.mockImplementation((_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => reject(new DOMException("Aborted", "AbortError")),
          { once: true },
        );
      }),
    );

    const solicitud = obtenerProductos({ cooperativaId: 1 }, controlador.signal);
    expect(fetchSimulado).toHaveBeenCalledWith(
      "/api/productos?cooperativaId=1&pagina=1",
      { signal: controlador.signal },
    );
    controlador.abort();

    await expect(solicitud).rejects.toMatchObject({ name: "AbortError" });
  });
});