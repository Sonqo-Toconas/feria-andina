import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";

const LONGITUD_HASH = 64;
const LONGITUD_SALT = 16;

function derivarHash(contrasena: string, sal: Buffer): Promise<Buffer> {
  return new Promise((resolver, rechazar) => {
    scrypt(contrasena, sal, LONGITUD_HASH, (error, resultado) => {
      if (error) {
        rechazar(error);
        return;
      }
      resolver(resultado);
    });
  });
}

export async function crearHashContrasena(contrasena: string): Promise<string> {
  const sal = randomBytes(LONGITUD_SALT);
  const hash = await derivarHash(contrasena, sal);
  return `scrypt$${sal.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function verificarContrasena(
  contrasena: string,
  hashAlmacenado: string,
): Promise<boolean> {
  const [algoritmo, salCodificada, hashCodificado, ...resto] = hashAlmacenado.split("$");
  if (algoritmo !== "scrypt" || !salCodificada || !hashCodificado || resto.length > 0) {
    return false;
  }

  const sal = Buffer.from(salCodificada, "base64url");
  const hashEsperado = Buffer.from(hashCodificado, "base64url");
  if (sal.length !== LONGITUD_SALT || hashEsperado.length !== LONGITUD_HASH) {
    return false;
  }

  const hashCalculado = await derivarHash(contrasena, sal);
  return timingSafeEqual(hashCalculado, hashEsperado);
}

export function crearTokenSesion(): string {
  return randomBytes(32).toString("base64url");
}

export function hashearTokenSesion(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}