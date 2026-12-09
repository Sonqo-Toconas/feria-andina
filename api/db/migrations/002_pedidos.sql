BEGIN;

CREATE TABLE pedidos (
	id INTEGER GENERATED ALWAYS AS IDENTITY,
	comprador_id INTEGER NOT NULL,
	cooperativa_id INTEGER NOT NULL,
	estado VARCHAR(20) NOT NULL DEFAULT 'recibido',
	confirmado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	preparado_en TIMESTAMPTZ,
	entregado_en TIMESTAMPTZ,
	CONSTRAINT pedidos_pk PRIMARY KEY (id),
	CONSTRAINT pedidos_comprador_fk
		FOREIGN KEY (comprador_id)
		REFERENCES usuarios (id)
		ON DELETE RESTRICT,
	CONSTRAINT pedidos_cooperativa_fk
		FOREIGN KEY (cooperativa_id)
		REFERENCES usuarios (id)
		ON DELETE RESTRICT,
	CONSTRAINT pedidos_id_cooperativa_uq UNIQUE (id, cooperativa_id),
	CONSTRAINT pedidos_estado_valido_ck
		CHECK (estado IN ('recibido', 'preparado', 'entregado')),
	CONSTRAINT pedidos_comprador_distinto_cooperativa_ck
		CHECK (comprador_id <> cooperativa_id),
	CONSTRAINT pedidos_fechas_estado_coherentes_ck CHECK (
		(
			estado = 'recibido'
			AND preparado_en IS NULL
			AND entregado_en IS NULL
		)
		OR (
			estado = 'preparado'
			AND preparado_en IS NOT NULL
			AND entregado_en IS NULL
		)
		OR (
			estado = 'entregado'
			AND preparado_en IS NOT NULL
			AND entregado_en IS NOT NULL
		)
	),
	CONSTRAINT pedidos_preparado_no_antes_confirmado_ck CHECK (
		preparado_en IS NULL
		OR (preparado_en IS NOT NULL AND preparado_en >= confirmado_en)
	),
	CONSTRAINT pedidos_entregado_no_antes_preparado_ck CHECK (
		entregado_en IS NULL
		OR (
			entregado_en IS NOT NULL
			AND preparado_en IS NOT NULL
			AND entregado_en >= preparado_en
		)
	)
);

CREATE TABLE detalle_pedido (
	pedido_id INTEGER NOT NULL,
	producto_id INTEGER NOT NULL,
	cooperativa_id INTEGER NOT NULL,
	cantidad INTEGER NOT NULL,
	precio_unitario NUMERIC(12, 2) NOT NULL,
	CONSTRAINT detalle_pedido_pk PRIMARY KEY (pedido_id, producto_id),
	CONSTRAINT detalle_pedido_pedido_cooperativa_fk
		FOREIGN KEY (pedido_id, cooperativa_id)
		REFERENCES pedidos (id, cooperativa_id)
		ON DELETE RESTRICT,
	CONSTRAINT detalle_pedido_producto_cooperativa_fk
		FOREIGN KEY (producto_id, cooperativa_id)
		REFERENCES productos (id, cooperativa_id)
		ON DELETE RESTRICT,
	CONSTRAINT detalle_pedido_cantidad_positiva_ck CHECK (cantidad > 0),
	CONSTRAINT detalle_pedido_precio_finito_no_negativo_ck CHECK (
		precio_unitario >= 0
		AND precio_unitario NOT IN (
			'NaN'::NUMERIC,
			'Infinity'::NUMERIC,
			'-Infinity'::NUMERIC
		)
	)
);

CREATE INDEX pedidos_comprador_historial_idx
	ON pedidos (comprador_id, confirmado_en DESC, id DESC);

CREATE INDEX pedidos_cooperativa_listado_idx
	ON pedidos (cooperativa_id, confirmado_en DESC, id DESC);

CREATE INDEX pedidos_entregados_fecha_idx
	ON pedidos (entregado_en)
	WHERE estado = 'entregado';

CREATE INDEX detalle_pedido_producto_idx
	ON detalle_pedido (producto_id, pedido_id);

COMMIT;