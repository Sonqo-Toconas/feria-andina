# Bitácora M6 · MVP Feria Andina

## Alcance implementado

Se completó el recorrido obligatorio para comprador y cooperativa reutilizando la API, sus servicios y el cliente HTTP existentes:

- Login y cierre de sesión con restauración de identidad desde cookie; las vistas disponibles dependen del rol.
- Comprador: catálogo, carrito con cantidades y total, confirmación de pedido y consulta del historial.
- Cooperativa: alta, edición y baja lógica de productos; consulta de pedidos y transición secuencial `recibido → preparado → entregado`; ventas por producto y mes con rango de fechas.
- La UI muestra errores de API y mantiene la confirmación y cambios de inventario/estado en el servidor.

La lista de cooperativas del catálogo público continúa siendo estática, como en la implementación previa. No se agregaron pagos, envíos, registro público ni otras funcionalidades opcionales.

## Verificación final

El 10 de diciembre de 2026 se registraron estos resultados locales:

- Backend: 161 pruebas aprobadas en 15 archivos.
- Frontend: 109 pruebas aprobadas en 10 archivos.
- Integración PostgreSQL: 33 pruebas aprobadas en 2 archivos.
- Total: 303 pruebas aprobadas.
- Lint, typecheck y build de ambos paquetes: aprobados.
- Los tres comandos de verificación finalizaron con código 0; `git diff --check` no reportó errores.

La evidencia de ejecución se conserva en [verificación final M6](evidencias/m6/verificacion-final.txt). Las suites ordinarias no sustituyen las pruebas de integración: estas se ejecutaron por separado contra PostgreSQL.

## Preparación local para la demo

La base de desarrollo debe tener migraciones 001 y 002, seed de catálogo y luego `003_sesiones.sql`. Si ya están aplicadas 001 y 002, ejecutar solamente 003 una vez; no recrear bases ni repetir migraciones.

Con `api/.env` local configurado para `feria_andina`, `NODE_ENV=development` y PostgreSQL local, compilar API y ejecutar `node --env-file=.env scripts/configurar-contrasenas-demo.mjs` desde `api/`. El script solicita las claves de cada cuenta sin eco y solo modifica los hashes de los tres usuarios demo; cada persona define y conserva localmente las contraseñas. No se documentan claves compartidas.

## Demo

La grabación de la demo fue completada, según confirmación del desarrollador. El detalle exacto de las pantallas y pasos incluidos en el video no se registró aquí.

El siguiente guion se conserva como referencia del recorrido previsto, no como una transcripción de la grabación:

1. Iniciar PostgreSQL local, comprobar que la migración de sesiones y las cuentas demo están listas, y levantar API y web en terminales separadas según el README.
2. Entrar como `comprador.demo@example.test`, explorar el catálogo, agregar una pieza, ajustar cantidad y confirmar el pedido; mostrarlo en «Mis pedidos».
3. Cerrar sesión e ingresar como `cooperativa.puna@example.test`; mostrar el inventario, crear o editar un producto y abrir «Pedidos».
4. Avanzar un pedido recibido a preparado y luego a entregado; abrir «Ventas» y seleccionar un rango que incluya la entrega.

Las contraseñas no forman parte de esta bitácora. Antes de grabar, comprobar manualmente que la fecha del pedido entregado queda dentro del rango de ventas seleccionado.

## Incidente de estados de pedido — P041

Al marcar un pedido como preparado, la fila debía satisfacer la restricción PostgreSQL `pedidos_fechas_estado_coherentes_ck`: el estado `preparado` requiere `preparado_en` informado y `entregado_en` nulo. La causa del error era cambiar el estado sin persistir la fecha de preparación como parte de la misma actualización; así se intentaba dejar una combinación de columnas que la restricción rechaza.

P041 corrigió la transición con un único `UPDATE` que escribe el estado nuevo y, al entrar en `preparado`, asigna `preparado_en`. La prueba añadida en `api/tests/integracion/pedidos.integration.ts` recorre confirmación, avance a preparado y entrega contra PostgreSQL real; comprueba el `200`, la fecha devuelta y persistida, que la fecha se conserva al entregar, y que solicitudes ajenas, saltos y retrocesos se rechazan. La misma prueba verifica el efecto de la entrega en el resumen de ventas.

La verificación final no conserva una salida RED ni el texto del error previo a P041; la causa se documenta a partir de la restricción SQL, la implementación corregida y las aserciones de integración.

## Cierre

El MVP M6 y la grabación de demo están completados. Las contraseñas de demostración se configuran localmente mediante el script documentado en el README y no se incluyen en esta bitácora ni en el repositorio. El proyecto no incorpora despliegue ni se declara listo para producción.