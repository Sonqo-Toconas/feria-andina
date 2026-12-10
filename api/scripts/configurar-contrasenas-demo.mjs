import { randomBytes, scrypt } from "node:crypto";
import { stdin, stdout } from "node:process";
import { Pool } from "pg";

const cuentasDemo = [
  { email: "cooperativa.puna@example.test", rol: "cooperativa" },
  { email: "cooperativa.quebrada@example.test", rol: "cooperativa" },
  { email: "comprador.demo@example.test", rol: "comprador" },
];

function leerContrasena(email) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new Error("Ejecutá este comando desde una terminal interactiva local.");
  }

  stdout.write(`Contraseña para ${email} (sin eco): `);
  stdin.setRawMode(true);
  stdin.resume();

  return new Promise((resolver, rechazar) => {
    let contrasena = "";
    const restaurarTerminal = () => {
      stdin.off("data", procesarEntrada);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
    };
    const procesarEntrada = (datos) => {
      for (const caracter of datos.toString("utf8")) {
        if (caracter === "\u0003") {
          restaurarTerminal();
          rechazar(new Error("Operación cancelada."));
          return;
        }
        if (caracter === "\r" || caracter === "\n") {
          restaurarTerminal();
          resolver(contrasena);
          return;
        }
        if (caracter === "\u007f" || caracter === "\b") {
          contrasena = contrasena.slice(0, -1);
        } else {
          contrasena += caracter;
        }
      }
    };
    stdin.on("data", procesarEntrada);
  });
}

function crearHash(contrasena) {
  const sal = randomBytes(16);
  return new Promise((resolver, rechazar) => {
    scrypt(contrasena, sal, 64, (error, hash) => {
      if (error) {
        rechazar(error);
        return;
      }
      resolver(`scrypt$${sal.toString("base64url")}$${hash.toString("base64url")}`);
    });
  });
}

async function configurarContrasenas() {
  if (
    process.env.NODE_ENV !== "development"
    || process.env.DB_NAME !== "feria_andina"
    || !["127.0.0.1", "localhost", "::1"].includes(process.env.DB_HOST ?? "")
    || !process.env.DB_USER
    || !process.env.DB_PASSWORD
  ) {
    throw new Error("El script solo opera con api/.env de desarrollo y PostgreSQL local.");
  }

  const hashes = [];
  for (const cuenta of cuentasDemo) {
    const contrasena = await leerContrasena(cuenta.email);
    if (contrasena.length < 1 || contrasena.length > 256) {
      throw new Error("Cada contraseña debe tener entre 1 y 256 caracteres.");
    }
    hashes.push(await crearHash(contrasena));
  }

  const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });
  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");
    for (const [indice, cuenta] of cuentasDemo.entries()) {
      const resultado = await cliente.query(
        `UPDATE usuarios
         SET contrasena_hash = $1
         WHERE email = $2 AND rol = $3
         RETURNING id`,
        [hashes[indice], cuenta.email, cuenta.rol],
      );
      if (resultado.rowCount !== 1) {
        throw new Error(`No se encontró exactamente una cuenta semilla para ${cuenta.email}.`);
      }
    }
    await cliente.query("COMMIT");
    console.info("Contraseñas locales actualizadas para las tres cuentas demo.");
  } catch (error) {
    await cliente.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    cliente.release();
    await pool.end();
  }
}

try {
  await configurarContrasenas();
} catch (error) {
  console.error(error instanceof Error ? error.message : "No se pudieron configurar las cuentas demo.");
  process.exitCode = 1;
}