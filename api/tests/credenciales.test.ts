import { describe, expect, it } from "vitest";
import {
  crearHashContrasena,
  crearTokenSesion,
  hashearTokenSesion,
  verificarContrasena,
} from "../src/utilidades/credenciales.js";

describe("credenciales de autenticación", () => {
  it("verifica contraseñas con hash scrypt y sal aleatoria", async () => {
    const primerHash = await crearHashContrasena("frase local de demostracion");
    const segundoHash = await crearHashContrasena("frase local de demostracion");

    expect(primerHash).not.toBe(segundoHash);
    await expect(verificarContrasena("frase local de demostracion", primerHash))
      .resolves.toBe(true);
    await expect(verificarContrasena("otra frase", primerHash)).resolves.toBe(false);
  });

  it("rechaza formatos de hash inválidos sin derivar una contraseña", async () => {
    await expect(verificarContrasena("frase", "texto-plano" )).resolves.toBe(false);
    await expect(verificarContrasena("frase", "scrypt$AA$AA")).resolves.toBe(false);
  });

  it("genera tokens aleatorios y permite persistir solo su hash", () => {
    const primerToken = crearTokenSesion();
    const segundoToken = crearTokenSesion();

    expect(primerToken).not.toBe(segundoToken);
    expect(primerToken).toHaveLength(43);
    expect(hashearTokenSesion(primerToken)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashearTokenSesion(primerToken)).not.toBe(primerToken);
  });
});