import { Pool } from "pg";
import type { Entorno } from "../../src/config/entorno.js";

export function crearPoolIntegracion(configuracion: Entorno): Pool {
  return new Pool({
    host: configuracion.dbHost,
    port: configuracion.dbPort,
    database: configuracion.dbName,
    user: configuracion.dbUser,
    password: configuracion.dbPassword,
    max: 10,
    connectionTimeoutMillis: 2000,
    statement_timeout: 15000,
    lock_timeout: 8000,
  });
}