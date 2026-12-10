BEGIN;

CREATE TABLE sesiones (
	id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	usuario_id INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
	token_hash CHAR(64) NOT NULL UNIQUE,
	creada_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	expira_en TIMESTAMPTZ NOT NULL,
	revocada_en TIMESTAMPTZ,
	CONSTRAINT sesiones_expiracion_valida CHECK (expira_en > creada_en)
);

CREATE INDEX sesiones_usuario_expiracion_idx
	ON sesiones (usuario_id, expira_en);

COMMIT;