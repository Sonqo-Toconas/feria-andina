import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorApi, iniciarSesion, obtenerSesion } from "./feriaApi";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cliente HTTP de Feria Andina", () => {
  it("envía login sin almacenar el token en el cuerpo de respuesta", async () => {
    const fetchSimulado = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
      data: { usuario: { usuarioId: 3, nombre: "Comprador", email: "c@example.test", rol: "comprador" } },
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchSimulado);

    await expect(iniciarSesion("c@example.test", "clave local")).resolves.toMatchObject({ rol: "comprador" });
    expect(fetchSimulado).toHaveBeenCalledWith("/api/auth/login", expect.objectContaining({
      method: "POST",
      credentials: "same-origin",
      body: JSON.stringify({ email: "c@example.test", contrasena: "clave local" }),
    }));
  });

  it("convierte sesión expirada en estado anónimo", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ error: "Se requiere autenticación." }), { status: 401 }),
    ));
    await expect(obtenerSesion()).resolves.toBeNull();
  });

  it("preserva errores de conflicto del servidor", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "Stock insuficiente." } }), { status: 409 }),
    ));
    await expect(iniciarSesion("c@example.test", "clave local"))
      .rejects.toMatchObject<Partial<ErrorApi>>({ estado: 409, message: "Stock insuficiente." });
  });
});