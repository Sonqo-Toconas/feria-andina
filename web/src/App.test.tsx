// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearStore } from "./app/store";
import App from "./App";

beforeEach(() => {
  let estadoPedido: "recibido" | "preparado" | "entregado" = "recibido";
  vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockImplementation(async (input, opciones) => {
    const ruta = String(input);
    const metodo = opciones?.method ?? "GET";
    if (ruta.includes("/auth/me")) {
      return new Response(JSON.stringify({ error: "Se requiere autenticación." }), { status: 401 });
    }
    if (ruta.includes("/auth/login")) {
      const datos = JSON.parse(String(opciones?.body)) as { email: string };
      const cooperativa = datos.email.startsWith("cooperativa");
      return new Response(JSON.stringify({ data: { usuario: {
        usuarioId: cooperativa ? 1 : 7,
        nombre: cooperativa ? "Cooperativa Puna Clara" : "Ana",
        email: datos.email,
        rol: cooperativa ? "cooperativa" : "comprador",
      } } }), { status: 200 });
    }
    if (ruta.includes("/productos?") && metodo === "GET") {
      return new Response(JSON.stringify([{ id: 21, nombre: "Poncho de lana", precio: 1200, stock: 5 }]), { status: 200 });
    }
    if (ruta.includes("/productos/propios")) {
      return new Response(JSON.stringify({ data: { productos: [{
        id: 21, nombre: "Poncho de lana", descripcion: "Tejido a mano", precio: "1200.00", stock: 5, activo: true,
      }] } }), { status: 200 });
    }
    if (ruta.endsWith("/pedidos") && metodo === "POST") {
      return new Response(JSON.stringify({ data: { pedidos: [] } }), { status: 201 });
    }
    if (ruta === "/api/pedidos/1/estado" && metodo === "PATCH") {
      const datos = JSON.parse(String(opciones?.body)) as { estado: typeof estadoPedido };
      estadoPedido = datos.estado;
      return new Response(JSON.stringify({ data: { pedido: {
        id: 1, compradorId: 7, cooperativaId: 1, estado: estadoPedido,
        confirmadoEn: "2026-12-09T12:00:00.000Z", preparadoEn: null, entregadoEn: null,
        moneda: "ARS", lineas: [{ productoId: 21, nombre: "Poncho de lana", cantidad: 2, precioUnitario: "1200.00", subtotal: "2400.00" }], total: "2400.00",
      } } }), { status: 200 });
    }
    if (ruta === "/api/pedidos" && metodo === "GET") {
      return new Response(JSON.stringify({ data: { pedidos: [{
        id: 1, compradorId: 7, cooperativaId: 1, estado: estadoPedido,
        confirmadoEn: "2026-12-09T12:00:00.000Z", preparadoEn: null, entregadoEn: null,
        moneda: "ARS", lineas: [{ productoId: 21, nombre: "Poncho de lana", cantidad: 2, precioUnitario: "1200.00", subtotal: "2400.00" }], total: "2400.00",
      }] } }), { status: 200 });
    }
    if (ruta.includes("/ventas")) {
      return new Response(JSON.stringify({ data: {
        unidadesVendidas: "2", importeTotal: "2400.00",
        productos: [{ productoId: 21, nombre: "Poncho de lana", unidades: "2", importe: "2400.00" }],
        meses: [{ mes: "2026-12-01", unidades: "2", importe: "2400.00" }],
      } }), { status: 200 });
    }
    return new Response(JSON.stringify({ data: { pedidos: [] } }), { status: 200 });
  }));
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
  it("presenta el login cuando no existe una sesión", async () => {
    renderizarApp();

    expect(await screen.findByRole("heading", { name: "Ingresar" })).toBeInTheDocument();
    expect(screen.getByLabelText("Correo electrónico")).toBeInTheDocument();
  });

  it("expone el nombre del proyecto como encabezado principal", async () => {
    renderizarApp();

    expect(await screen.findByRole("heading", { level: 1, name: "Ingresar" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Feria Andina" })).toBeInTheDocument();
  });

  it("inicia sesión y ofrece la navegación del comprador", async () => {
    renderizarApp();

    await screen.findByRole("heading", { name: "Ingresar" });
    fireEvent.change(screen.getByLabelText("Correo electrónico"), { target: { value: "ana@example.test" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "demo" } });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByRole("heading", { name: "Catálogo de productos" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Navegación principal" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mis pedidos" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("combobox", { name: "Cooperativa" })).toBeInTheDocument());
  });

  it("confirma un pedido desde el carrito del comprador", async () => {
    renderizarApp();
    await screen.findByRole("heading", { name: "Ingresar" });
    fireEvent.change(screen.getByLabelText("Correo electrónico"), { target: { value: "comprador.demo@example.test" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "demo" } });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    fireEvent.click(await screen.findByRole("button", { name: "Agregar al carrito" }));
    fireEvent.click(screen.getByRole("button", { name: "Carrito (1)" }));
    expect(await screen.findByRole("heading", { name: "Carrito" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar pedido" }));

    expect(await screen.findByRole("heading", { name: "Mis pedidos" })).toBeInTheDocument();
    const llamadas = vi.mocked(fetch).mock.calls;
    const llamadaPedido = llamadas.find(([ruta, opciones]) => String(ruta).endsWith("/pedidos") && opciones?.method === "POST");
    expect(llamadaPedido).toBeDefined();
    expect(JSON.parse(String(llamadaPedido?.[1]?.body))).toEqual({ productos: [{ productoId: 21, cantidad: 1 }] });
  });

  it("muestra las vistas de cooperativa y guarda un producto", async () => {
    renderizarApp();
    await screen.findByRole("heading", { name: "Ingresar" });
    fireEvent.change(screen.getByLabelText("Correo electrónico"), { target: { value: "cooperativa.puna@example.test" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "demo" } });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByRole("heading", { name: "Productos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pedidos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ventas" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Manta nueva" } });
    fireEvent.change(screen.getByLabelText("Precio (ARS)"), { target: { value: "25000.00" } });
    fireEvent.change(screen.getByLabelText("Stock"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Crear producto" }));

    await waitFor(() => {
      expect(vi.mocked(fetch).mock.calls.some(([ruta, opciones]) =>
        String(ruta) === "/api/productos" && opciones?.method === "POST",
      )).toBe(true);
    });

    fireEvent.click(screen.getByRole("button", { name: "Pedidos" }));
    fireEvent.click(await screen.findByRole("button", { name: "Marcar preparado" }));
    fireEvent.click(await screen.findByRole("button", { name: "Marcar entregado" }));
    expect(await screen.findByText("entregado")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Ventas" }));
    expect(await screen.findByText("Unidades vendidas")).toBeInTheDocument();
    expect(screen.getByText("Poncho de lana")).toBeInTheDocument();
  });
});