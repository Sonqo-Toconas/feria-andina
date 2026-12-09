// @vitest-environment jsdom

import { cleanup, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearStore } from "./app/store";
import App from "./App";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(
    new Response(JSON.stringify([]), { status: 200 }),
  ));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderizarApp() {
  return render(
    <Provider store={crearStore()}>
      <App />
    </Provider>,
  );
}

describe("App", () => {
  it("integra el catálogo y muestra su estado vacío", async () => {
    renderizarApp();

    expect(await screen.findByText("No hay productos para mostrar en esta página.")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Cooperativa" })).toBeInTheDocument();
  });

  it("expone el nombre del proyecto como encabezado principal", () => {
    renderizarApp();

    expect(
      screen.getByRole("heading", { level: 1, name: "Feria Andina" }),
    ).toBeInTheDocument();
  });

  it("presenta el catálogo dentro de la sección principal", () => {
    renderizarApp();

    const contenidoPrincipal = screen.getByRole("main");

    expect(
      within(contenidoPrincipal).getByRole("heading", {
        level: 2,
        name: "Catálogo de productos",
      }),
    ).toBeInTheDocument();
    expect(
      within(contenidoPrincipal).getAllByRole("region", {
        name: "Catálogo de productos",
      }),
    ).toHaveLength(1);
  });
});