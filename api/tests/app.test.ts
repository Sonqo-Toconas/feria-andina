import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearApp } from "../src/app.js";
import type { RepositorioProductos } from "../src/tipos/productos.js";

describe("aplicación Express", () => {
  const repositorioProductos: RepositorioProductos = {
    existeCooperativa: async () => false,
    listarActivos: async () => [],
  };
  const app = crearApp(repositorioProductos);

  it("responde al health check HTTP", async () => {
    const respuesta = await request(app).get("/api/health");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ status: "ok" });
  });

  it("responde con JSON 404 para rutas inexistentes", async () => {
    const respuesta = await request(app).get("/api/no-existe");

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({ error: "Ruta no encontrada" });
  });

  it("no expone la cabecera X-Powered-By", async () => {
    const respuesta = await request(app).get("/api/health");

    expect(respuesta.headers["x-powered-by"]).toBeUndefined();
  });

  it("responde HTTP 400 con un mensaje genérico ante JSON malformado", async () => {
    const respuesta = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send('{"campo":');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: "Solicitud JSON inválida" });
  });

  it("responde HTTP 413 con un mensaje genérico si el JSON supera 32 KiB", async () => {
    const cuerpo = JSON.stringify({ valor: "x".repeat(33 * 1024) });
    const respuesta = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send(cuerpo);

    expect(respuesta.status).toBe(413);
    expect(respuesta.body).toEqual({
      error: "El cuerpo de la solicitud es demasiado grande",
    });
  });
});