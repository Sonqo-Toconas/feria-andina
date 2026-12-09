// @vitest-environment jsdom

import { createElement } from "react";
import { Provider } from "react-redux";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useAppDispatch, useAppSelector } from "./hooks";
import { crearStore, store } from "./store";
import { reiniciarCatalogo } from "../catalogo/catalogoSlice";
import type { EstadoCatalogo } from "../catalogo/tipos";

afterEach(cleanup);

const estadoInicialEsperado: EstadoCatalogo = {
  productos: [],
  estado: "inicial",
  error: null,
  cooperativaId: null,
  pagina: 1,
  solicitudActivaId: null,
};

const estadoNoInicial: EstadoCatalogo = {
  productos: [{ id: 12, nombre: "Manta", precio: 62000, stock: 0 }],
  estado: "error",
  error: "No se pudo cargar el catálogo",
  cooperativaId: 1,
  pagina: 2,
  solicitudActivaId: null,
};

describe("store de Redux", () => {
  it("crea un store con el estado inicial del catálogo", () => {
    const store = crearStore();

    expect(typeof store.dispatch).toBe("function");
    expect(store.getState().catalogo).toEqual(estadoInicialEsperado);
  });

  it("restablece un estado no inicial del catálogo", () => {
    const store = crearStore({ catalogo: estadoNoInicial });

    expect(store.getState().catalogo).toEqual(estadoNoInicial);

    store.dispatch(reiniciarCatalogo());

    expect(store.getState().catalogo).toEqual(estadoInicialEsperado);
  });

  it("mantiene estados independientes entre instancias", () => {
    const primerStore = crearStore({ catalogo: estadoNoInicial });
    const segundoStore = crearStore();
    const estadoSegundoAntes = segundoStore.getState().catalogo;

    expect(primerStore.getState().catalogo).toEqual(estadoNoInicial);
    expect(segundoStore.getState().catalogo).toEqual(estadoInicialEsperado);
    expect(primerStore.getState().catalogo).not.toBe(
      segundoStore.getState().catalogo,
    );
    expect(primerStore.getState().catalogo.productos).not.toBe(
      segundoStore.getState().catalogo.productos,
    );

    primerStore.dispatch(reiniciarCatalogo());

    expect(primerStore.getState().catalogo).toEqual(estadoInicialEsperado);
    expect(segundoStore.getState().catalogo).toBe(estadoSegundoAntes);
    expect(segundoStore.getState().catalogo).toEqual(estadoInicialEsperado);
  });

  it("inicializa la instancia global con el catálogo en estado inicial", () => {
    expect(store.getState().catalogo.estado).toBe("inicial");
  });

  it("expone el estado y dispatch tipados a través de Provider", () => {
    function ControlCatalogo() {
      const estado = useAppSelector((state) => state.catalogo.estado);
      const dispatch = useAppDispatch();

      return createElement(
        "button",
        { onClick: () => dispatch(reiniciarCatalogo()) },
        estado,
      );
    }

    render(
      createElement(
        Provider,
        {
          store: crearStore({ catalogo: estadoNoInicial }),
          children: createElement(ControlCatalogo),
        },
      ),
    );

    const control = screen.getByRole("button");
    expect(control.textContent).toBe("error");

    fireEvent.click(control);

    expect(control.textContent).toBe("inicial");
  });
});