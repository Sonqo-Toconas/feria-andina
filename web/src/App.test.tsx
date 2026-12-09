// @vitest-environment jsdom

import { cleanup, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import App from "./App";

afterEach(cleanup);

describe("App", () => {
  it("renderiza la interfaz inicial", () => {
    render(<App />);

    expect(
      screen.getByText(/el catálogo se encuentra en desarrollo/i),
    ).toBeInTheDocument();
  });

  it("expone el nombre del proyecto como encabezado principal", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Feria Andina" }),
    ).toBeInTheDocument();
  });

  it("presenta el catálogo dentro de la sección principal", () => {
    render(<App />);

    const contenidoPrincipal = screen.getByRole("main");

    expect(
      within(contenidoPrincipal).getByRole("heading", {
        level: 2,
        name: "Catálogo de productos",
      }),
    ).toBeInTheDocument();
  });
});