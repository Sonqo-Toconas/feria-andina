// @vitest-environment jsdom

import { StrictMode } from "react";
import { Provider } from "react-redux";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { crearStore } from "../../app/store";
import { cooperativasDemo } from "../cooperativasDemo";
import type { CooperativaDemo } from "../cooperativasDemo";
import type { Producto } from "../tipos";
import Catalogo from "./Catalogo";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

interface PromesaControlada<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
}

function crearPromesaControlada<T>(): PromesaControlada<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolver) => {
    resolve = resolver;
  });
  return { promise, resolve };
}

function crearRespuesta(productos: Producto[], status = 200): Response {
  return new Response(JSON.stringify(productos), { status });
}

function crearProductos(cantidad: number, prefijo = "Producto"): Producto[] {
  return Array.from({ length: cantidad }, (_, indice) => ({
    id: indice + 1,
    nombre: `${prefijo} ${indice + 1}`,
    precio: 100 + indice,
    stock: 3,
  }));
}

function instalarFetch(implementacion: typeof fetch) {
  const fetchSimulado = vi.fn<typeof fetch>(implementacion);
  vi.stubGlobal("fetch", fetchSimulado);
  return fetchSimulado;
}

function obtenerConsultas(fetchSimulado: ReturnType<typeof instalarFetch>) {
  return fetchSimulado.mock.calls.map(([entrada]) => new URL(String(entrada), "http://localhost"));
}

function renderizarCatalogo(
  cooperativas: CooperativaDemo[] = cooperativasDemo,
  estricto = false,
) {
  const store = crearStore();
  const catalogo = <Catalogo cooperativas={cooperativas} />;
  const interfaz = estricto ? (
    <StrictMode>
      <Provider store={store}>{catalogo}</Provider>
    </StrictMode>
  ) : (
    <Provider store={store}>{catalogo}</Provider>
  );

  return { ...render(interfaz), store };
}

describe("Catalogo", () => {
  it("solicita inicialmente la primera cooperativa y página", async () => {
    const fetchSimulado = instalarFetch(async () => crearRespuesta([]));
    renderizarCatalogo();

    await screen.findByText("No hay productos para mostrar en esta página.");

    expect(obtenerConsultas(fetchSimulado)[0].pathname).toBe("/api/productos");
    expect(obtenerConsultas(fetchSimulado)[0].searchParams.get("cooperativaId")).toBe("1");
    expect(obtenerConsultas(fetchSimulado)[0].searchParams.get("pagina")).toBe("1");
    expect(screen.getByRole("combobox", { name: "Cooperativa" })).toHaveValue("1");
  });

  it("muestra el indicador mientras la solicitud permanece pendiente", async () => {
    const respuesta = crearPromesaControlada<Response>();
    instalarFetch(() => respuesta.promise);
    renderizarCatalogo();

    expect(await screen.findByRole("status")).toHaveTextContent("Cargando productos…");
    expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeDisabled();
    await act(async () => respuesta.resolve(crearRespuesta([])));
  });

  it("renderiza los productos recibidos mediante TarjetaProducto", async () => {
    instalarFetch(async () => crearRespuesta([
      { id: 11, nombre: "Manta puneña", precio: 25000, stock: 2 },
    ]));
    renderizarCatalogo();

    expect(await screen.findByRole("heading", { level: 3, name: "Manta puneña" })).toBeInTheDocument();
    expect(screen.getByText("1 producto en esta página")).toBeInTheDocument();
  });

  it("mantiene visible la disponibilidad de un producto agotado", async () => {
    instalarFetch(async () => crearRespuesta([
      { id: 12, nombre: "Canasto agotado", precio: 900, stock: 0 },
    ]));
    renderizarCatalogo();

    expect(await screen.findByRole("heading", { level: 3, name: "Canasto agotado" })).toBeInTheDocument();
    expect(screen.getByText("Sin stock")).toBeInTheDocument();
  });

  it("informa una respuesta exitosa vacía sin tratarla como error", async () => {
    instalarFetch(async () => crearRespuesta([]));
    renderizarCatalogo();

    expect(await screen.findByText("No hay productos para mostrar en esta página.")).toBeInTheDocument();
    expect(screen.getByText("0 productos en esta página")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("expone el mensaje seguro de un error HTTP como alerta", async () => {
    instalarFetch(async () => crearRespuesta([], 500));
    renderizarCatalogo();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El catálogo no está disponible en este momento.",
    );
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
  });

  it("permite reintentar la misma consulta y mostrar el resultado recuperado", async () => {
    const fetchSimulado = instalarFetch(
      vi.fn<typeof fetch>()
        .mockResolvedValueOnce(crearRespuesta([], 500))
        .mockResolvedValueOnce(crearRespuesta([
          { id: 21, nombre: "Recuperado", precio: 300, stock: 1 },
        ])),
    );
    renderizarCatalogo();
    await screen.findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByRole("heading", { level: 3, name: "Recuperado" })).toBeInTheDocument();
    const consultas = obtenerConsultas(fetchSimulado);
    expect(consultas.map((consulta) => [
      consulta.searchParams.get("cooperativaId"),
      consulta.searchParams.get("pagina"),
    ])).toEqual([["1", "1"], ["1", "1"]]);
  });

  it("cambia de cooperativa y muestra solo sus productos", async () => {
    const fetchSimulado = instalarFetch(async (entrada) => {
      const cooperativaId = new URL(String(entrada), "http://localhost").searchParams.get("cooperativaId");
      return crearRespuesta([
        { id: Number(cooperativaId), nombre: `Cooperativa ${cooperativaId}`, precio: 10, stock: 1 },
      ]);
    });
    renderizarCatalogo();
    await screen.findByRole("heading", { level: 3, name: "Cooperativa 1" });

    fireEvent.change(screen.getByRole("combobox", { name: "Cooperativa" }), { target: { value: "2" } });

    expect(await screen.findByRole("heading", { level: 3, name: "Cooperativa 2" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3, name: "Cooperativa 1" })).not.toBeInTheDocument();
    expect(obtenerConsultas(fetchSimulado).at(-1)?.searchParams.get("cooperativaId")).toBe("2");
  });

  it("reinicia la página a uno al cambiar de cooperativa", async () => {
    const fetchSimulado = instalarFetch(async (entrada) => {
      const consulta = new URL(String(entrada), "http://localhost");
      return crearRespuesta(consulta.searchParams.get("pagina") === "1" && consulta.searchParams.get("cooperativaId") === "1"
        ? crearProductos(20)
        : []);
    });
    renderizarCatalogo();
    await screen.findByText("20 productos en esta página");
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    await screen.findByText("Página 2");
    await screen.findByText("No hay productos para mostrar en esta página.");

    fireEvent.change(screen.getByRole("combobox", { name: "Cooperativa" }), { target: { value: "2" } });

    await waitFor(() => expect(obtenerConsultas(fetchSimulado).at(-1)?.searchParams.get("cooperativaId")).toBe("2"));
    expect(obtenerConsultas(fetchSimulado).at(-1)?.searchParams.get("pagina")).toBe("1");
    expect(await screen.findByText("Página 1")).toBeInTheDocument();
  });

  it("avanza a página dos cuando recibe veinte productos", async () => {
    const fetchSimulado = instalarFetch(async (entrada) => {
      const consulta = new URL(String(entrada), "http://localhost");
      return crearRespuesta(consulta.searchParams.get("pagina") === "1" ? crearProductos(20) : [
        { id: 99, nombre: "Página dos", precio: 1, stock: 1 },
      ]);
    });
    renderizarCatalogo();
    await screen.findByText("20 productos en esta página");
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));

    expect(await screen.findByRole("heading", { level: 3, name: "Página dos" })).toBeInTheDocument();
    expect(screen.getByText("Página 2")).toBeInTheDocument();
    expect(obtenerConsultas(fetchSimulado).at(-1)?.searchParams.get("pagina")).toBe("2");
  });

  it("regresa desde la página dos a la página uno", async () => {
    const fetchSimulado = instalarFetch(async (entrada) => {
      const paginaSolicitada = new URL(String(entrada), "http://localhost").searchParams.get("pagina");
      return crearRespuesta(paginaSolicitada === "1" ? crearProductos(20) : []);
    });
    renderizarCatalogo();
    await screen.findByText("20 productos en esta página");
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    await screen.findByText("No hay productos para mostrar en esta página.");
    fireEvent.click(screen.getByRole("button", { name: "Anterior" }));

    expect(await screen.findByText("20 productos en esta página")).toBeInTheDocument();
    expect(screen.getByText("Página 1")).toBeInTheDocument();
    expect(obtenerConsultas(fetchSimulado).at(-1)?.searchParams.get("pagina")).toBe("1");
  });

  it("deshabilita Siguiente cuando la página contiene menos de veinte productos", async () => {
    instalarFetch(async () => crearRespuesta(crearProductos(19)));
    renderizarCatalogo();

    await screen.findByText("19 productos en esta página");

    expect(screen.getByRole("button", { name: "Siguiente" })).toBeDisabled();
  });

  it("permite regresar desde una página vacía", async () => {
    instalarFetch(async (entrada) => {
      const paginaSolicitada = new URL(String(entrada), "http://localhost").searchParams.get("pagina");
      return crearRespuesta(paginaSolicitada === "1" ? crearProductos(20) : []);
    });
    renderizarCatalogo();
    await screen.findByText("20 productos en esta página");
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    await screen.findByText("No hay productos para mostrar en esta página.");

    expect(screen.getByRole("button", { name: "Anterior" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(await screen.findByText("20 productos en esta página")).toBeInTheDocument();
  });

  it("cancela la solicitud activa al desmontarse", async () => {
    let señal: AbortSignal | null | undefined;
    instalarFetch((_entrada, opciones) => {
      señal = opciones?.signal;
      return new Promise<Response>(() => undefined);
    });
    const vista = renderizarCatalogo();
    await waitFor(() => expect(señal).toBeDefined());

    vista.unmount();

    expect(señal?.aborted).toBe(true);
  });

  it("no muestra resultados de la cooperativa anterior durante un cambio rápido", async () => {
    const respuestaAnterior = crearPromesaControlada<Response>();
    const respuestaActual = crearPromesaControlada<Response>();
    const fetchSimulado = instalarFetch((entrada) => {
      const cooperativaId = new URL(String(entrada), "http://localhost").searchParams.get("cooperativaId");
      return cooperativaId === "1" ? respuestaAnterior.promise : respuestaActual.promise;
    });
    renderizarCatalogo();
    await waitFor(() => expect(fetchSimulado).toHaveBeenCalled());

    fireEvent.change(screen.getByRole("combobox", { name: "Cooperativa" }), { target: { value: "2" } });
    await waitFor(() => expect(obtenerConsultas(fetchSimulado).some((consulta) => consulta.searchParams.get("cooperativaId") === "2")).toBe(true));
    expect(screen.queryByRole("heading", { level: 3, name: "Producto anterior" })).not.toBeInTheDocument();

    await act(async () => respuestaActual.resolve(crearRespuesta([
      { id: 2, nombre: "Resultado actual", precio: 20, stock: 1 },
    ])));
    expect(await screen.findByRole("heading", { level: 3, name: "Resultado actual" })).toBeInTheDocument();

    await act(async () => respuestaAnterior.resolve(crearRespuesta([
      { id: 1, nombre: "Producto anterior", precio: 10, stock: 1 },
    ])));
    expect(screen.queryByRole("heading", { level: 3, name: "Producto anterior" })).not.toBeInTheDocument();
  });

  it("oculta un error anterior mientras carga la nueva cooperativa", async () => {
    const respuestaActual = crearPromesaControlada<Response>();
    const fetchSimulado = instalarFetch((entrada) => {
      const cooperativaId = new URL(String(entrada), "http://localhost").searchParams.get("cooperativaId");
      return cooperativaId === "1"
        ? Promise.resolve(crearRespuesta([], 500))
        : respuestaActual.promise;
    });
    renderizarCatalogo();
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: "Cooperativa" }), { target: { value: "2" } });

    expect(await screen.findByRole("status")).toHaveTextContent("Cargando productos…");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(obtenerConsultas(fetchSimulado).at(-1)?.searchParams.get("cooperativaId")).toBe("2");
    await act(async () => respuestaActual.resolve(crearRespuesta([])));
  });

  it("funciona dentro de StrictMode aunque React repita el efecto de montaje", async () => {
    const fetchSimulado = instalarFetch(async () => crearRespuesta([]));
    renderizarCatalogo(cooperativasDemo, true);

    expect(await screen.findByText("No hay productos para mostrar en esta página.")).toBeInTheDocument();
    await waitFor(() => expect(obtenerConsultas(fetchSimulado).some((consulta) =>
      consulta.searchParams.get("cooperativaId") === "1" && consulta.searchParams.get("pagina") === "1",
    )).toBe(true));
  });

  it("no consulta la API cuando no hay cooperativas", () => {
    const fetchSimulado = instalarFetch(async () => crearRespuesta([]));
    renderizarCatalogo([]);

    expect(screen.getByText("No hay cooperativas disponibles para consultar.")).toBeInTheDocument();
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it("selecciona y consulta la primera cooperativa cuando las opciones llegan después", async () => {
    const fetchSimulado = instalarFetch(async () => crearRespuesta([]));
    const vista = renderizarCatalogo([]);

    vista.rerender(
      <Provider store={vista.store}>
        <Catalogo cooperativas={cooperativasDemo} />
      </Provider>,
    );

    expect(await screen.findByText("No hay productos para mostrar en esta página.")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Cooperativa" })).toHaveValue("1");
    expect(obtenerConsultas(fetchSimulado)[0].searchParams.get("cooperativaId")).toBe("1");
    expect(obtenerConsultas(fetchSimulado)[0].searchParams.get("pagina")).toBe("1");
  });

  it("no repite la consulta cuando cambia la referencia de cooperativas con los mismos IDs", async () => {
    const fetchSimulado = instalarFetch(async () => crearRespuesta([]));
    const vista = renderizarCatalogo();

    await screen.findByText("No hay productos para mostrar en esta página.");

    const cooperativasActualizadas = cooperativasDemo.map((cooperativa) => ({
      ...cooperativa,
    }));
    vista.rerender(
      <Provider store={vista.store}>
        <Catalogo cooperativas={cooperativasActualizadas} />
      </Provider>,
    );

    expect(fetchSimulado).toHaveBeenCalledTimes(1);
  });
});