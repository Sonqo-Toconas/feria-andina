import type { Pool } from "pg";
import type {
  RepositorioAutenticacion,
  UsuarioAutenticado,
  UsuarioConHash,
} from "./tipos.js";

export function crearRepositorioAutenticacion(pool: Pool): RepositorioAutenticacion {
  return {
    async buscarUsuarioPorEmail(email) {
      const resultado = await pool.query<UsuarioConHash>(
        `SELECT id AS "usuarioId", nombre, email, rol,
                contrasena_hash AS "contrasenaHash"
         FROM usuarios
         WHERE email = $1`,
        [email],
      );
      return resultado.rows[0] ?? null;
    },

    async crearSesion(usuarioId, tokenHash, expiraEn) {
      await pool.query(
        `INSERT INTO sesiones (usuario_id, token_hash, expira_en)
         VALUES ($1, $2, $3)`,
        [usuarioId, tokenHash, expiraEn],
      );
    },

    async buscarSesion(tokenHash) {
      const resultado = await pool.query<UsuarioAutenticado>(
        `SELECT u.id AS "usuarioId", u.nombre, u.email, u.rol
         FROM sesiones AS s
         JOIN usuarios AS u ON u.id = s.usuario_id
         WHERE s.token_hash = $1
           AND s.revocada_en IS NULL
           AND s.expira_en > CURRENT_TIMESTAMP`,
        [tokenHash],
      );
      return resultado.rows[0] ?? null;
    },

    async revocarSesion(tokenHash) {
      await pool.query(
        `UPDATE sesiones
         SET revocada_en = CURRENT_TIMESTAMP
         WHERE token_hash = $1 AND revocada_en IS NULL`,
        [tokenHash],
      );
    },
  };
}