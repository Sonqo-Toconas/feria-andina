BEGIN;

INSERT INTO usuarios (nombre, email, contrasena_hash, rol, creado_en)
VALUES
	(
		'Cooperativa Textil Puna Clara',
		'cooperativa.puna@example.test',
		'NO_AUTENTICABLE_SEED',
		'cooperativa',
		TIMESTAMPTZ '2026-12-09 00:00:00+00'
	),
	(
		'Cooperativa Artesanal Quebrada Viva',
		'cooperativa.quebrada@example.test',
		'NO_AUTENTICABLE_SEED',
		'cooperativa',
		TIMESTAMPTZ '2026-12-09 00:00:00+00'
	),
	(
		'Comprador Demo',
		'comprador.demo@example.test',
		'NO_AUTENTICABLE_SEED',
		'comprador',
		TIMESTAMPTZ '2026-12-09 00:00:00+00'
	);

INSERT INTO productos (
	cooperativa_id,
	nombre,
	descripcion,
	precio,
	stock,
	activo,
	creado_en,
	actualizado_en
)
SELECT
	usuarios.id,
	datos.nombre,
	datos.descripcion,
	datos.precio,
	datos.stock,
	datos.activo,
	TIMESTAMPTZ '2026-12-09 00:00:00+00',
	TIMESTAMPTZ '2026-12-09 00:00:00+00'
FROM (
	VALUES
		('cooperativa.puna@example.test', 'Poncho tejido en telar', 'Poncho de lana tejido a mano en la Puna.', 48500.00, 4, TRUE),
		('cooperativa.puna@example.test', 'Manta de lana de llama', 'Manta abrigada de fibra de llama.', 62000.00, 0, TRUE),
		('cooperativa.puna@example.test', 'Bufanda de lana natural', 'Bufanda tejida con tintes naturales.', 14500.00, 12, TRUE),
		('cooperativa.puna@example.test', 'Chullo con guarda andina', 'Gorro tejido con motivos tradicionales.', 11800.00, 9, TRUE),
		('cooperativa.puna@example.test', 'Camino de mesa puneño', 'Camino de mesa tejido en telar criollo.', 23000.00, 5, TRUE),
		('cooperativa.puna@example.test', 'Alfombra de lana', 'Alfombra artesanal de lana de oveja.', 76000.00, 2, TRUE),
		('cooperativa.puna@example.test', 'Guantes tejidos', 'Guantes de lana para clima frío.', 9800.00, 8, TRUE),
		('cooperativa.puna@example.test', 'Faja con diseño ancestral', 'Faja tejida con guarda geométrica.', 17500.00, 3, TRUE),
		('cooperativa.puna@example.test', 'Tapiz Cerro de Siete Colores', 'Tapiz de lana inspirado en la Quebrada.', 39500.00, 2, TRUE),
		('cooperativa.puna@example.test', 'Bolsa de telar', 'Bolsa resistente con correa tejida.', 21000.00, 6, TRUE),
		('cooperativa.puna@example.test', 'Chal de lana de oveja', 'Chal liviano tejido a mano.', 28500.00, 4, TRUE),
		('cooperativa.puna@example.test', 'Medias de lana', 'Medias gruesas tejidas artesanalmente.', 8200.00, 10, TRUE),
		('cooperativa.puna@example.test', 'Set de individuales tejidos', 'Juego de cuatro individuales de telar.', 16200.00, 7, TRUE),
		('cooperativa.puna@example.test', 'Muñeca vestida con ropa puneña', 'Muñeca artesanal con vestimenta regional.', 13500.00, 5, TRUE),
		('cooperativa.puna@example.test', 'Cinto de lana', 'Cinto tejido con terminaciones manuales.', 12400.00, 6, TRUE),
		('cooperativa.puna@example.test', 'Gorra de lana', 'Gorra tejida para uso cotidiano.', 11000.00, 4, TRUE),
		('cooperativa.puna@example.test', 'Mantel de telar', 'Mantel artesanal de algodón y lana.', 42000.00, 2, TRUE),
		('cooperativa.puna@example.test', 'Ponchito infantil', 'Ponchito de lana para niñas y niños.', 26000.00, 3, TRUE),
		('cooperativa.puna@example.test', 'Tapiz de cardones', 'Tapiz tejido con paisaje de cardones.', 34000.00, 1, TRUE),
		('cooperativa.puna@example.test', 'Bolso matero de telar', 'Bolso artesanal para equipo de mate.', 19500.00, 5, TRUE),
		('cooperativa.puna@example.test', 'Aguayo multicolor', 'Aguayo tejido con fibras regionales.', 55000.00, 2, TRUE),
		('cooperativa.puna@example.test', 'Manta para cuna', 'Manta pequeña de lana suave.', 31500.00, 3, TRUE),
		('cooperativa.puna@example.test', 'Canasto de fibras naturales', 'Canasto tejido a mano para almacenamiento.', 17000.00, 4, TRUE),
		('cooperativa.puna@example.test', 'Muñeco de llama tejido', 'Llama decorativa tejida artesanalmente.', 12800.00, 7, TRUE),
		('cooperativa.puna@example.test', 'Pan casero de maíz', 'Pan regional elaborado en horno de barro.', 3500.00, 0, TRUE),
		('cooperativa.puna@example.test', 'Muestra de tejido fuera de catálogo', 'Producto de demostración inactivo.', 1000.00, 0, FALSE),
		('cooperativa.quebrada@example.test', 'Vasija de cerámica de Tilcara', 'Vasija modelada y horneada artesanalmente.', 28500.00, 3, TRUE),
		('cooperativa.quebrada@example.test', 'Cuenco de cerámica esmaltada', 'Cuenco utilitario con esmalte artesanal.', 12500.00, 0, TRUE),
		('cooperativa.quebrada@example.test', 'Máscara ceremonial decorativa', 'Pieza decorativa inspirada en motivos andinos.', 24000.00, 2, TRUE),
		('cooperativa.quebrada@example.test', 'Lámpara de cerámica', 'Lámpara artesanal de arcilla local.', 39000.00, 1, TRUE),
		('cooperativa.quebrada@example.test', 'Pieza de cerámica fuera de catálogo', 'Producto de demostración inactivo.', 1000.00, 0, FALSE)
) AS datos(email_cooperativa, nombre, descripcion, precio, stock, activo)
JOIN usuarios ON usuarios.email = datos.email_cooperativa;

COMMIT;
