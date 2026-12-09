BEGIN;

CREATE TABLE usuarios (
	id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	nombre VARCHAR(150) NOT NULL,
	email VARCHAR(254) NOT NULL,
	contrasena_hash TEXT NOT NULL,
	rol VARCHAR(20) NOT NULL,
	creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT usuarios_nombre_no_vacio CHECK (btrim(nombre) <> ''),
	CONSTRAINT usuarios_email_normalizado CHECK (
		email <> '' AND email = lower(btrim(email))
	),
	CONSTRAINT usuarios_rol_valido CHECK (rol IN ('cooperativa', 'comprador'))
);

CREATE UNIQUE INDEX usuarios_email_normalizado_uq
	ON usuarios (lower(btrim(email)));

CREATE TABLE productos (
	id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	cooperativa_id INTEGER NOT NULL,
	nombre VARCHAR(150) NOT NULL,
	descripcion TEXT,
	precio NUMERIC(12, 2) NOT NULL,
	stock INTEGER NOT NULL,
	activo BOOLEAN NOT NULL DEFAULT TRUE,
	creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT productos_cooperativa_fk
		FOREIGN KEY (cooperativa_id)
		REFERENCES usuarios (id)
		ON DELETE RESTRICT,
	CONSTRAINT productos_nombre_no_vacio CHECK (btrim(nombre) <> ''),
	CONSTRAINT productos_precio_finito_no_negativo CHECK (
		precio >= 0
		AND precio NOT IN (
			'NaN'::NUMERIC,
			'Infinity'::NUMERIC,
			'-Infinity'::NUMERIC
		)
	),
	CONSTRAINT productos_stock_no_negativo CHECK (stock >= 0),
	CONSTRAINT productos_id_cooperativa_uq UNIQUE (id, cooperativa_id)
);

CREATE INDEX productos_activos_por_cooperativa_id_idx
	ON productos (cooperativa_id, id)
	WHERE activo = TRUE;

COMMIT;
