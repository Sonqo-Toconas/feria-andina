import { afterEach, describe, expect, it, vi } from "vitest";
import { crearStore } from "../app/store";
import {
  cargarProductos,
  catalogoReducer,
  reiniciarCatalogo,
} from "./catalogoSlice";
import type { EstadoCatalogo, Producto } from "./tipos";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const estadoInicialEsperado: EstadoCatalogo = {
  productos: [],
  estado: "inicial",
  error: null,
  cooperativaId: null,
  pagina: 1,
  solicitudActivaId: null,
};

function crearRespuesta(productos: Producto[]): Response {
  return new Response(JSON.stringify(productos), { status: 200 });
}

interface PromesaControlada<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

function crearPromesaControlada<T>(): PromesaControlada<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolver, rechazar) => {
    resolve = resolver;
    reject = rechazar;
  });

  return { promise, resolve, reject };
}

function instalarFetch(implementacion: typeof fetch) {
  const fetchSimulado = vi.fn<typeof fetch>().mockImplementation(implementacion);
  vi.stubGlobal("fetch", fetchSimulado);
  return fetchSimulado;
}

describe("cargarProductos", () => {
  it("registra la consulta y guarda los productos recibidos", async () => {
    const productos = [{ id: 1, nombre: "Producto", precio: 12500, stock: 4 }];
    instalarFetch(
      vi.fn<typeof fetch>().mockResolvedValue(crearRespuesta(productos)),
    );
    const store = crearStore();

    const solicitud = store.dispatch(cargarProductos({ cooperativaId: 7 }));
    expect(store.getState().catalogo).toMatchObject({
      estado: "cargando",
      productos: [],
      cooperativaId: 7,
      pagina: 1,
      solicitudActivaId: solicitud.requestId,
    });

    await solicitud;

    expect(store.getState().catalogo).toEqual({
      ...estadoInicialEsperado,
      estado: "listo",
      productos,
      cooperativaId: 7,
    });
  });

  it("considera exitoso un resultado vacío", async () => {
    instalarFetch(
      vi.fn<typeof fetch>().mockResolvedValue(crearRespuesta([])),
    );
    const store = crearStore();

    await store.dispatch(cargarProductos({ cooperativaId: 7, pagina: 2 }));

    expect(store.getState().catalogo).toMatchObject({
      estado: "listo",
      productos: [],
      cooperativaId: 7,
      pagina: 2,
      error: null,
      solicitudActivaId: null,
    });
  });

  it("registra un error seguro y limpia la solicitud activa", async () => {
    instalarFetch(
      vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ error: "detalle interno" }), {
          status: 404,
        }),
      ),
    );
    const store = crearStore({
      catalogo: {
        ...estadoInicialEsperado,
        productos: [{ id: 2, nombre: "Anterior", precio: 1, stock: 1 }],
        estado: "listo",
      },
    });

    await store.dispatch(cargarProductos({ cooperativaId: 7 }));

    expect(store.getState().catalogo).toMatchObject({
      estado: "error",
      productos: [],
      error: "No se encontró la cooperativa solicitada.",
      solicitudActivaId: null,
    });
    expect(store.getState().catalogo.error).not.toContain("detalle interno");
  });

  it("limpia el error al reintentar y termina correctamente", async () => {
    const productos = [{ id: 3, nombre: "Recuperado", precio: 90, stock: 2 }];
    const fetchSimulado = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("{}", { status: 500 }))
      .mockResolvedValueOnce(crearRespuesta(productos));
    vi.stubGlobal("fetch", fetchSimulado);
    const store = crearStore();

    await store.dispatch(cargarProductos({ cooperativaId: 7 }));
    expect(store.getState().catalogo.estado).toBe("error");
    expect(store.getState().catalogo.error).not.toBeNull();

    const reintento = store.dispatch(cargarProductos({ cooperativaId: 7 }));
    expect(store.getState().catalogo).toMatchObject({
      estado: "cargando",
      error: null,
    });

    await reintento;

    expect(store.getState().catalogo).toMatchObject({
      estado: "listo",
      productos,
      error: null,
      solicitudActivaId: null,
    });
  });

  it("quita los productos anteriores al comenzar otra solicitud", async () => {
    const respuesta = crearPromesaControlada<Response>();
    instalarFetch(() => respuesta.promise);
    const productosAnteriores: Producto[] = [
      { id: 2, nombre: "Anterior", precio: 1, stock: 1 },
    ];
    const store = crearStore({
      catalogo: {
        ...estadoInicialEsperado,
        productos: productosAnteriores,
        estado: "listo",
      },
    });

    const solicitud = store.dispatch(cargarProductos({ cooperativaId: 8 }));
    expect(store.getState().catalogo).toMatchObject({
      estado: "cargando",
      productos: [],
      error: null,
    });

    respuesta.resolve(crearRespuesta([]));
    await solicitud;
  });

  it("conserva productos válidos cuyo stock es cero", async () => {
    const productos = [
      { id: 9, nombre: "Agotado", precio: 150, stock: 0 },
    ];
    instalarFetch(() => Promise.resolve(crearRespuesta(productos)));
    const store = crearStore();

    await store.dispatch(cargarProductos({ cooperativaId: 9 }));

    expect(store.getState().catalogo).toMatchObject({
      estado: "listo",
      productos,
      error: null,
    });
  });

  it("ignora el resultado tardío de la cooperativa anterior", async () => {
    const respuestaAntigua = crearPromesaControlada<Response>();
    const respuestaNueva = crearPromesaControlada<Response>();
    instalarFetch(
      vi.fn<typeof fetch>()
        .mockImplementationOnce(() => respuestaAntigua.promise)
        .mockImplementationOnce(() => respuestaNueva.promise),
    );
    const store = crearStore();
    const productosAntiguos = [
      { id: 1, nombre: "Antiguo", precio: 1, stock: 1 },
    ];
    const productosNuevos = [
      { id: 2, nombre: "Actual", precio: 2, stock: 2 },
    ];

    const solicitudAntigua = store.dispatch(
      cargarProductos({ cooperativaId: 1 }),
    );
    const solicitudNueva = store.dispatch(cargarProductos({ cooperativaId: 2 }));

    respuestaNueva.resolve(crearRespuesta(productosNuevos));
    await solicitudNueva;
    expect(store.getState().catalogo).toMatchObject({
      estado: "listo",
      productos: productosNuevos,
      cooperativaId: 2,
    });

    respuestaAntigua.resolve(crearRespuesta(productosAntiguos));
    await solicitudAntigua;
    expect(store.getState().catalogo).toMatchObject({
      estado: "listo",
      productos: productosNuevos,
      cooperativaId: 2,
      error: null,
    });
  });

  it("ignora el rechazo de una solicitud anterior", async () => {
    const respuestaAntigua = crearPromesaControlada<Response>();
    const respuestaNueva = crearPromesaControlada<Response>();
    instalarFetch(
      vi.fn<typeof fetch>()
        .mockImplementationOnce(() => respuestaAntigua.promise)
        .mockImplementationOnce(() => respuestaNueva.promise),
    );
    const store = crearStore();
    const productosNuevos = [
      { id: 2, nombre: "Actual", precio: 2, stock: 2 },
    ];

    const solicitudAntigua = store.dispatch(
      cargarProductos({ cooperativaId: 1 }),
    );
    const solicitudNueva = store.dispatch(cargarProductos({ cooperativaId: 2 }));
    respuestaNueva.resolve(crearRespuesta(productosNuevos));
    await solicitudNueva;
    respuestaAntigua.reject(new Error("fallo tardío"));
    await solicitudAntigua;

    expect(store.getState().catalogo).toMatchObject({
      estado: "listo",
      productos: productosNuevos,
      error: null,
      cooperativaId: 2,
    });
  });

  it("conserva el estado inicial si se reinicia mientras carga", async () => {
    const respuesta = crearPromesaControlada<Response>();
    instalarFetch(() => respuesta.promise);
    const store = crearStore();

    const solicitud = store.dispatch(cargarProductos({ cooperativaId: 3 }));
    expect(store.getState().catalogo.estado).toBe("cargando");
    store.dispatch(reiniciarCatalogo());
    expect(store.getState().catalogo).toEqual(estadoInicialEsperado);

    respuesta.resolve(crearRespuesta([
      { id: 3, nombre: "Tardío", precio: 3, stock: 3 },
    ]));
    await solicitud;
    expect(store.getState().catalogo).toEqual(estadoInicialEsperado);
  });

  it("no deja que cancelar una solicitud antigua altere la solicitud nueva", async () => {
    const respuestaNueva = crearPromesaControlada<Response>();
    instalarFetch(
      vi.fn<typeof fetch>()
        .mockImplementation((_input, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener(
              "abort",
              () => reject(new DOMException("Aborted", "AbortError")),
              { once: true },
            );
          }),
        )
        .mockImplementationOnce((_input, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener(
              "abort",
              () => reject(new DOMException("Aborted", "AbortError")),
              { once: true },
            );
          }),
        )
        .mockImplementationOnce(() => respuestaNueva.promise),
    );
    const store = crearStore();

    const solicitudAntigua = store.dispatch(
      cargarProductos({ cooperativaId: 4 }),
    );
    const solicitudNueva = store.dispatch(cargarProductos({ cooperativaId: 5 }));
    expect(store.getState().catalogo).toMatchObject({
      estado: "cargando",
      cooperativaId: 5,
      solicitudActivaId: solicitudNueva.requestId,
    });

    solicitudAntigua.abort();
    await solicitudAntigua;
    expect(store.getState().catalogo).toMatchObject({
      estado: "cargando",
      cooperativaId: 5,
      solicitudActivaId: solicitudNueva.requestId,
      error: null,
    });

    const productosNuevos = [
      { id: 5, nombre: "Vigente", precio: 5, stock: 5 },
    ];
    respuestaNueva.resolve(crearRespuesta(productosNuevos));
    await solicitudNueva;
    expect(store.getState().catalogo).toMatchObject({
      estado: "listo",
      productos: productosNuevos,
      error: null,
      solicitudActivaId: null,
    });
  });

  it("ignora el resultado de una solicitud anterior en el reducer", () => {
    const solicitudAnterior = cargarProductos.pending("anterior", {
      cooperativaId: 1,
    });
    const solicitudActual = cargarProductos.pending("actual", {
      cooperativaId: 2,
    });
    const estadoCargando = catalogoReducer(undefined, solicitudAnterior);
    const estadoActual = catalogoReducer(estadoCargando, solicitudActual);
    const estadoTrasRespuestaAntigua = catalogoReducer(
      estadoActual,
      cargarProductos.fulfilled(
        [{ id: 1, nombre: "Antiguo", precio: 1, stock: 1 }],
        "anterior",
        { cooperativaId: 1 },
      ),
    );

    expect(estadoTrasRespuestaAntigua).toBe(estadoActual);
    expect(estadoTrasRespuestaAntigua.cooperativaId).toBe(2);
    expect(estadoTrasRespuestaAntigua.solicitudActivaId).toBe("actual");
  });

  it("restablece el estado inicial al cancelar la solicitud activa", async () => {
    instalarFetch((_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => reject(new DOMException("Aborted", "AbortError")),
          { once: true },
        );
      }),
    );
    const store = crearStore();
    const solicitud = store.dispatch(cargarProductos({ cooperativaId: 7 }));

    solicitud.abort();
    await solicitud;

    expect(store.getState().catalogo).toEqual(estadoInicialEsperado);
  });
});