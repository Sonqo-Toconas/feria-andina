import { Pool } from "pg";
import type { Entorno } from "./entorno.js";

/** Crea un pool sin abrir conexiones hasta que se solicite una consulta. */
export function crearPool(configuracion: Entorno): Pool {
  const pool = new Pool({
    host: configuracion.dbHost,
    port: configuracion.dbPort,
    database: configuracion.dbName,
    user: configuracion.dbUser,
    password: configuracion.dbPassword,
    connectionTimeoutMillis: 5000,
  });

  pool.on("error", () => {
    console.error("Error inesperado en una conexión PostgreSQL inactiva.");
  });

  return pool;
}

/** Comprueba la conectividad con una consulta inocua. */
export async function verificarConexion(pool: Pool): Promise<void> {
  await pool.query("SELECT 1");
}

/** Cierra ordenadamente las conexiones administradas por el pool. */
export async function cerrarPool(pool: Pool): Promise<void> {
  await pool.end();
}