import { describe, expect, it } from "vitest";
import { cargarEntorno } from "../src/config/entorno.js";

const entornoValido = {
  NODE_ENV: "development",
  PORT: "3001",
  HOST: "127.0.0.1",
  DB_HOST: "127.0.0.1",
  DB_PORT: "5432",
  DB_NAME: "feria_andina",
  DB_USER: "feria_app",
  DB_PASSWORD: "valor-sensible-de-prueba",
};

describe("cargarEntorno", () => {
  it("valida y transforma una configuración válida", () => {
    expect(cargarEntorno(entornoValido)).toEqual({
      nodeEnv: "development",
      port: 3001,
      host: "127.0.0.1",
      dbHost: "127.0.0.1",
      dbPort: 5432,
      dbName: "feria_andina",
      dbUser: "feria_app",
      dbPassword: "valor-sensible-de-prueba",
    });
  });

  it("rechaza variables obligatorias ausentes", () => {
    expect(() => cargarEntorno({})).toThrow(/NODE_ENV/);
  });

  it("rechaza puertos inválidos", () => {
    expect(() => cargarEntorno({ ...entornoValido, PORT: "65536" })).toThrow(/PORT/);
    expect(() => cargarEntorno({ ...entornoValido, DB_PORT: "5432.5" })).toThrow(/DB_PORT/);
  });

  it("rechaza una contraseña ausente", () => {
    const { DB_PASSWORD: _contrasena, ...entornoSinContrasena } = entornoValido;
    expect(() => cargarEntorno(entornoSinContrasena)).toThrow(/DB_PASSWORD/);
  });

  it("impide que el entorno de pruebas apunte a desarrollo", () => {
    expect(() =>
      cargarEntorno({ ...entornoValido, NODE_ENV: "test" }),
    ).toThrow(/DB_NAME\/DB_USER/);
  });

  it("acepta una configuración de pruebas con base y usuario aislados", () => {
    expect(
      cargarEntorno({
        ...entornoValido,
        NODE_ENV: "test",
        DB_NAME: "feria_andina_test",
        DB_USER: "feria_test",
      }),
    ).toMatchObject({
      nodeEnv: "test",
      dbName: "feria_andina_test",
      dbUser: "feria_test",
    });
  });

  it("rechaza una base incorrecta aunque use el usuario de pruebas", () => {
    expect(() =>
      cargarEntorno({
        ...entornoValido,
        NODE_ENV: "test",
        DB_USER: "feria_test",
      }),
    ).toThrow(/DB_NAME\/DB_USER/);
  });

  it("rechaza un usuario incorrecto aunque use la base de pruebas", () => {
    expect(() =>
      cargarEntorno({
        ...entornoValido,
        NODE_ENV: "test",
        DB_NAME: "feria_andina_test",
      }),
    ).toThrow(/DB_NAME\/DB_USER/);
  });

  it("rechaza explícitamente el usuario administrador postgres", () => {
    expect(() =>
      cargarEntorno({ ...entornoValido, DB_USER: "postgres" }),
    ).toThrow(/DB_USER/);
  });

  it("no incluye valores sensibles en los errores", () => {
    const contrasena = "secreto-que-no-debe-aparecer";
    let errorCapturado: unknown;

    try {
      cargarEntorno({ ...entornoValido, DB_PASSWORD: contrasena, PORT: "invalido" });
    } catch (error) {
      errorCapturado = error;
    }

    expect(errorCapturado).toBeInstanceOf(Error);
    const mensaje = errorCapturado instanceof Error ? errorCapturado.message : "";
    expect(mensaje).not.toContain(contrasena);
  });
});