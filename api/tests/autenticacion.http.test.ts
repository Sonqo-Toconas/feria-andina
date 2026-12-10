import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.js";
import type { ServicioAutenticacion } from "../src/autenticacion/tipos.js";
import type { RepositorioProductos } from "../src/tipos/productos.js";

const repositorioProductos: RepositorioProductos = {
  existeCooperativa: async () => true,
  listarActivos: async () => [],
};

const usuario = {
  usuarioId: 31,
  nombre: "Comprador Demo",
  email: "comprador@example.test",
  rol: "comprador" as const,
};

function crearAppAutenticacion(
  sobreescrituras: Partial<ServicioAutenticacion> = {},
  secure = false,
) {
  const servicio: ServicioAutenticacion = {
    iniciarSesion: vi.fn(async () => ({ token: "a".repeat(43), usuario })),
    resolverSesion: vi.fn(async (token) => token === "a".repeat(43) ? usuario : null),
    cerrarSesion: vi.fn(async () => undefined),
    ...sobreescrituras,
  };
  return {
    app: crearApp(repositorioProductos, undefined, { servicio, cookieSecure: secure }),
    servicio,
  };
}

describe("endpoints de autenticación", () => {
  it("crea cookie HttpOnly y devuelve el usuario, nunca el token", async () => {
    const { app } = crearAppAutenticacion({}, true);
    const respuesta = await request(app)
      .post("/api/auth/login")
      .send({ email: usuario.email, contrasena: "clave-local" });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ data: { usuario } });
    expect(JSON.stringify(respuesta.body)).not.toContain("a".repeat(43));
    expect(respuesta.headers["set-cookie"][0]).toContain("HttpOnly");
    expect(respuesta.headers["set-cookie"][0]).toContain("SameSite=Lax");
    expect(respuesta.headers["set-cookie"][0]).toContain("Secure");
    expect(respuesta.headers["set-cookie"][0]).toContain("Path=/api");
  });

  it("responde con error genérico para credenciales inválidas", async () => {
    const { app, servicio } = crearAppAutenticacion({
      iniciarSesion: vi.fn(async () => null),
    });
    const respuesta = await request(app)
      .post("/api/auth/login")
      .send({ email: "ausente@example.test", contrasena: "incorrecta" });

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual({ error: "Credenciales inválidas." });
    expect(respuesta.headers["set-cookie"]).toBeUndefined();
    expect(servicio.iniciarSesion).toHaveBeenCalledOnce();
  });

  it("consulta la identidad desde la cookie y revoca al cerrar sesión", async () => {
    const { app, servicio } = crearAppAutenticacion();
    const sesion = await request(app)
      .get("/api/auth/me")
      .set("Cookie", `feria.sid=${"a".repeat(43)}`);
    const salida = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", `feria.sid=${"a".repeat(43)}`);

    expect(sesion.status).toBe(200);
    expect(sesion.body).toEqual({ data: { usuario } });
    expect(salida.status).toBe(204);
    expect(salida.headers["set-cookie"][0]).toContain("Max-Age=0");
    expect(servicio.cerrarSesion).toHaveBeenCalledWith("a".repeat(43));
  });

  it("rechaza solicitudes de origen cruzado antes del login", async () => {
    const { app, servicio } = crearAppAutenticacion();
    const respuesta = await request(app)
      .post("/api/auth/login")
      .set("Origin", "https://atacante.example")
      .send({ email: usuario.email, contrasena: "clave-local" });

    expect(respuesta.status).toBe(403);
    expect(servicio.iniciarSesion).not.toHaveBeenCalled();
  });
});