// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import TarjetaProducto from "./TarjetaProducto";
import type { Producto } from "../tipos";

afterEach(cleanup);

const productoDePrueba: Producto = {
  id: 1,
  nombre: "Manta de lana de llama",
  precio: 48500,
  stock: 3,
};

describe("TarjetaProducto", () => {
  it("renderiza el nombre del producto", () => {
    render(<TarjetaProducto producto={productoDePrueba} />);

    expect(
      screen.getByRole("heading", { level: 3, name: "Manta de lana de llama" }),
    ).toBeInTheDocument();
  });

  it("utiliza un artículo con el nombre como encabezado de nivel tres", () => {
    render(<TarjetaProducto producto={productoDePrueba} />);

    const tarjeta = screen.getByRole("article");

    expect(
      within(tarjeta).getByRole("heading", {
        level: 3,
        name: "Manta de lana de llama",
      }),
    ).toBeInTheDocument();
  });

  it("muestra el precio en pesos argentinos con dos decimales", () => {
    render(<TarjetaProducto producto={productoDePrueba} />);

    expect(
      screen.getByText(/Precio: \$[\s\u00a0\u202f]?48\.500,00/),
    ).toBeInTheDocument();
  });

  it("presenta varias unidades disponibles en plural", () => {
    render(<TarjetaProducto producto={productoDePrueba} />);

    expect(screen.getByText("3 unidades disponibles")).toBeInTheDocument();
  });

  it("presenta una unidad disponible en singular", () => {
    render(
      <TarjetaProducto producto={{ ...productoDePrueba, stock: 1 }} />,
    );

    expect(screen.getByText("1 unidad disponible")).toBeInTheDocument();
  });

  it("muestra Sin stock cuando el stock es cero", () => {
    render(
      <TarjetaProducto producto={{ ...productoDePrueba, stock: 0 }} />,
    );

    expect(screen.getByText("Sin stock")).toBeInTheDocument();
  });

  it("no muestra el precio cuando no hay stock", () => {
    render(
      <TarjetaProducto producto={{ ...productoDePrueba, stock: 0 }} />,
    );

    expect(screen.queryByText(/^Precio:/)).not.toBeInTheDocument();
  });

  it("muestra un precio igual a cero cuando hay stock", () => {
    render(
      <TarjetaProducto
        producto={{ ...productoDePrueba, precio: 0, stock: 1 }}
      />,
    );

    expect(screen.getByText(/Precio: \$[\s\u00a0\u202f]?0,00/)).toBeInTheDocument();
  });

  it("renderiza completo un nombre de producto largo", () => {
    const nombreLargo =
      "Tejido artesanal de lana de llama con diseño tradicional de la Quebrada de Humahuaca";
    render(
      <TarjetaProducto producto={{ ...productoDePrueba, nombre: nombreLargo }} />,
    );

    expect(
      screen.getByRole("heading", { level: 3, name: nombreLargo }),
    ).toBeInTheDocument();
  });

  it("actualiza la disponibilidad y oculta el precio al recibir stock cero", () => {
    const { rerender } = render(
      <TarjetaProducto producto={productoDePrueba} />,
    );

    expect(screen.getByText(/Precio:/)).toBeInTheDocument();
    expect(screen.getByText("3 unidades disponibles")).toBeInTheDocument();

    rerender(
      <TarjetaProducto producto={{ ...productoDePrueba, stock: 0 }} />,
    );

    expect(screen.getByText("Sin stock")).toBeInTheDocument();
    expect(screen.queryByText(/^Precio:/)).not.toBeInTheDocument();
  });

  it("expone la acción de carrito solo cuando se proporciona y la limita por stock", () => {
    const alAgregar = vi.fn();
    render(<TarjetaProducto producto={productoDePrueba} alAgregar={alAgregar} />);

    fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
    expect(alAgregar).toHaveBeenCalledWith(productoDePrueba);

    const { rerender } = render(
      <TarjetaProducto producto={{ ...productoDePrueba, stock: 0 }} alAgregar={alAgregar} />,
    );
    expect(screen.getAllByRole("button", { name: "Agregar al carrito" }).at(-1)).toBeDisabled();
    rerender(<TarjetaProducto producto={productoDePrueba} />);
  });
});