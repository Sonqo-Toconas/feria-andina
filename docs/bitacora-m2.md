# Bitácora M2 · Diseño de la API de pedidos

- Proyecto: Feria Andina.
- Curso: AI Developer Accelerator & Professional Skills — Alkemy.
- Módulo 2: Prompt Engineering para Desarrollo.
- Fecha de consolidación: 09/12/2026.
- Estado: revisión técnica consolidada, para validación final del desarrollador.

## Herramienta usada

- GitHub Copilot Chat: generación y refinamiento de las propuestas de diseño, en una conversación continua.
- ChatGPT: preparación de prompts, revisión crítica, identificación de inconsistencias y consolidación de la documentación.
- Git y GitHub: control de versiones y conservación de evidencias del proyecto.

Copilot informó inicialmente que no podía consultar los archivos del repositorio. Desde el refinamiento del contrato REST indicó disponer de `AGENTS.md` y `.github/copilot-instructions.md` adjuntos a la conversación, pero no de los demás archivos. Por ello, se incorporó el contexto necesario en los prompts y se revisó externamente la coherencia de sus respuestas. No se registra un modelo concreto de Copilot para M2 porque no se verificó.

## Cadena de prompts

Se realizaron cuatro pasos principales y dos refinamientos. Los identificadores se asignan a partir de P002, dado que P001 corresponde a la comparación de M1. Cada etapa tomó como contexto las decisiones revisadas en la anterior. Los textos siguientes reproducen los prompts preparados en el chat y las respuestas recibidas corresponden a esos intercambios. No se dispone de una exportación literal de los mensajes enviados desde Copilot para comprobar posibles modificaciones al pegarlos.

| ID | Intercambio | Resultado de revisión |
|---|---|---|
| P002 | Modelo de datos | Aceptación parcial; refinamiento requerido |
| P002.1 | Refinamiento del modelo | Modelo de cuatro entidades revisado |
| P003 | Contrato REST | Aceptación parcial; ejemplos y reglas por ajustar |
| P003.1 | Refinamiento del contrato | Contrato revisado con corrección final de PATCH |
| P004 | Arquitectura Express | Diseño revisado; precisiones incorporadas en P005 |
| P005 | Validaciones y errores | Diseño revisado y consolidado |

### Paso 1 · Modelo de datos

#### Prompt: P002

```text
# Paso 1 — Diseño del modelo de datos de Feria Andina

## Rol

Actúa como arquitecto de software y especialista en diseño de bases de datos relacionales con PostgreSQL, TypeScript, Node.js y Express.

## Objetivo

Diseñar el modelo de datos relacional necesario para implementar la API de pedidos del proyecto Feria Andina, considerando los requisitos del MVP del curso AI Developer Accelerator de Alkemy.

Este es el primer paso de una cadena incremental de prompts. El modelo de datos deberá ser revisado y aprobado antes de diseñar los endpoints.

## Contexto

Feria Andina es una aplicación web destinada a cooperativas de productores y artesanos de la Quebrada y la Puna jujeña.

El alcance mínimo establecido por Alkemy comprende:

- Dos roles: cooperativa y comprador, con login simple.
- ABM de productos con stock.
- Catálogo de productos.
- Creación y confirmación de pedidos por parte del comprador.
- Cambio de estado del pedido por parte de la cooperativa: recibido, preparado y entregado.
- Panel de ventas por producto y por mes.

Stack tecnológico:

- React, TypeScript, Redux Toolkit y CSS Modules.
- Node.js, Express y TypeScript.
- PostgreSQL.
- Vitest.

Consulta los siguientes archivos del repositorio:

- AGENTS.md.
- README.md.
- docs/architecture.md.
- docs/comparativa-m1.md.
- web/src/carrito/calcularTotal.ts.
- web/src/carrito/calcularTotal.comparativa.test.ts.

Ten en cuenta que algunos documentos pueden estar todavía incompletos.

El cálculo del carrito desarrollado en M1 contempla precios, cantidades, descuentos opcionales y redondeo decimal. Evalúa cómo se relaciona con el modelo de pedidos sin asumir que todas esas características sean requisitos obligatorios del backend.

## Restricciones

- Utilizar PostgreSQL como motor de base de datos.
- Diseñar únicamente las entidades necesarias para el MVP.
- Utilizar nombres descriptivos en español.
- Definir claves primarias y foráneas.
- Evitar duplicación innecesaria de información.
- Considerar la integridad referencial.
- Considerar la conservación del precio histórico de los productos vendidos.
- Considerar la precisión monetaria.
- Contemplar el control de stock.
- Contemplar los permisos asociados a ambos roles.
- Respetar los estados de pedidos establecidos por Alkemy.
- No incorporar funcionalidades ajenas al MVP.
- No seleccionar un ORM ni dependencias adicionales.
- No inventar requisitos del curso.
- Diferenciar requisitos obligatorios de decisiones técnicas propuestas.
- Identificar las decisiones de negocio que necesiten aprobación humana.
- No implementar endpoints, migraciones ni archivos de código.
- No modificar ningún archivo del repositorio.
- No realizar commits.

## Formato de salida

Presenta la propuesta utilizando Markdown con la siguiente estructura:

1. Interpretación de los requisitos.
2. Entidades propuestas y justificación.
3. Diccionario de datos de cada entidad, incluyendo nombre del campo, tipo PostgreSQL, restricciones y descripción.
4. Claves primarias y foráneas.
5. Relaciones y cardinalidades.
6. Diagrama entidad-relación mediante Mermaid.
7. Reglas de integridad de los datos.
8. Estrategia propuesta para stock y precios históricos.
9. Compatibilidad con las funcionalidades del MVP.
10. Supuestos, alternativas y decisiones pendientes de aprobación.

Limita la respuesta al diseño del modelo de datos. No avances al diseño de endpoints ni a la implementación.

Espera la revisión y aprobación del desarrollador antes de continuar.
```

#### Qué revisé

La primera respuesta propuso `usuarios`, `productos`, `pedidos` y `detalle_pedido`, identificadores BIGINT, precios NUMERIC(12,2), stock entero, baja lógica y conservación de precios históricos. Se evaluaron las relaciones, los roles, las cardinalidades, el control de stock y la cobertura del MVP.

#### Qué corregí y por qué

Las FK simples no impedían asociar un producto de una cooperativa distinta de la del pedido. Se pidió reforzar esa regla. También se optó por INTEGER IDENTITY para simplificar el tratamiento de IDs en JSON, se precisaron los roles y las restricciones de correo, fechas y precios, y se requirió una estrategia transaccional para el stock. Las decisiones sobre moneda, descuentos, reportes y persistencia del carrito se delimitaron explícitamente para no extender el MVP.

#### Prompt de refinamiento: P002.1

```text
# Paso 1.1 — Revisión y refinamiento del modelo de datos

He revisado tu propuesta inicial. Las cuatro entidades planteadas son adecuadas para el MVP, pero se requieren los siguientes ajustes antes de aprobar el diseño.

## Decisiones de diseño

- Mantener las entidades usuarios, productos, pedidos y detalle_pedido.
- Utilizar INTEGER GENERATED ALWAYS AS IDENTITY para los identificadores.
- Mantener una cuenta por cooperativa.
- Cada pedido debe pertenecer a una única cooperativa.
- Si el carrito contiene productos de distintas cooperativas, generar un pedido por cooperativa al confirmar.
- Mantener NUMERIC(12,2) para los importes monetarios.
- Utilizar pesos argentinos (ARS).
- Descontar el stock al confirmar el pedido.
- Aplicar baja lógica para los productos.
- Mantener los estados recibido, preparado y entregado.
- Calcular las estadísticas de ventas sobre pedidos entregados.
- No incorporar descuentos comerciales ni cancelaciones en el MVP.
- Mantener el carrito sin confirmar en el frontend mediante Redux, siempre que no se requiera persistir pedidos pendientes.

## Correcciones requeridas

1. Definir explícitamente que todos los productos de un pedido deben pertenecer a la cooperativa correspondiente.

2. Especificar las validaciones de roles, propiedad de recursos y autorización que deberá realizar el backend.

3. Garantizar que la creación del pedido, el detalle y la actualización del stock se realicen de manera transaccional, evitando sobreventas ante solicitudes concurrentes.

4. Establecer que los precios históricos deben obtenerse desde la base de datos y no desde los valores enviados por el comprador.

5. Definir una estrategia de cálculo monetario que evite errores de precisión de punto flotante.

6. Garantizar que los cambios de estado sean consecutivos, sin retrocesos y realizados únicamente por la cooperativa propietaria.

7. Definir la coherencia entre el estado del pedido y sus marcas de tiempo.

8. Incorporar normalización y unicidad del correo electrónico sin distinguir mayúsculas y minúsculas.

9. No permitir nombres vacíos y especificar cómo se actualizará actualizado_en.

10. Establecer que los precios y cantidades históricos no pueden modificarse después de confirmar un pedido.

11. Considerar la zona horaria America/Argentina/Jujuy para los reportes mensuales.

12. Diferenciar las restricciones garantizadas directamente por PostgreSQL de aquellas que deberán implementarse en la lógica de negocio.

13. Aclarar la relación entre la creación y la confirmación del pedido. Si la persistencia previa a la confirmación fuera necesaria para cumplir la consigna, identificarlo como una decisión pendiente.

## Formato de salida

Presenta nuevamente el modelo de datos completo, incluyendo:

- Entidades y diccionario de datos.
- Claves primarias y foráneas.
- Restricciones.
- Relaciones y cardinalidades.
- Diagrama entidad-relación Mermaid actualizado.
- Reglas de integridad.
- Estrategia de control de stock.
- Estrategia de precisión monetaria.
- Índices recomendados y su justificación.
- Decisiones técnicas incorporadas.
- Limitaciones y supuestos pendientes.

Explica brevemente qué cambió respecto de la propuesta anterior.

No implementes código, migraciones ni endpoints. No modifiques archivos ni realices commits.

Espera la revisión y aprobación antes de avanzar al diseño del contrato de la API.
```

#### Resultado de la revisión y continuidad

La segunda respuesta incorporó claves foráneas compuestas mediante `cooperativa_id` en el detalle, restricciones de estado y fechas, normalización del correo, precios históricos y confirmación atómica de todos los grupos del carrito. Se mantuvieron cuatro entidades y se trasladaron estas decisiones a P003. La revisión técnica consideró el modelo apto para continuar; la persistencia de borradores queda sujeta a los requisitos posteriores del integrador. No se ejecutaron migraciones.

### Paso 2 · Contrato de endpoints

#### Prompt: P003

```text
# Paso 2 — Diseño del contrato de la API de pedidos

## Rol

Actúa como arquitecto de software y desarrollador backend especializado en Node.js, Express, TypeScript, PostgreSQL, diseño de APIs REST y seguridad de aplicaciones web.

## Objetivo

Diseñar el contrato REST de la API de pedidos de Feria Andina, utilizando como base el modelo de datos refinado en el paso anterior.

El modelo de datos anterior se considera aprobado para esta etapa de diseño, bajo las decisiones de negocio establecidas.

Este es el segundo paso de una cadena incremental de prompts. El contrato deberá ser revisado y aprobado antes de diseñar la estructura interna de Express.

## Contexto

Feria Andina es una aplicación web destinada a cooperativas de productores y artesanos de la Quebrada y la Puna jujeña.

El proyecto utiliza:

- React, TypeScript, Redux Toolkit y CSS Modules.
- Node.js, Express y TypeScript.
- PostgreSQL.
- Vitest.

El modelo relacional aprobado contiene cuatro entidades:

- usuarios.
- productos.
- pedidos.
- detalle_pedido.

Se mantienen las claves primarias, claves foráneas simples y compuestas, restricciones y relaciones establecidas en el modelo refinado del paso anterior.

### Decisiones aprobadas

- Identificadores INTEGER IDENTITY.
- Roles cooperativa y comprador.
- Una cuenta por cooperativa.
- Cada pedido pertenece a una única cooperativa.
- El carrito puede contener productos de varias cooperativas.
- Al confirmar, se genera un pedido por cooperativa.
- Toda la confirmación debe ser atómica.
- El stock se descuenta al confirmar.
- Los precios históricos se obtienen de PostgreSQL.
- Los importes se almacenan como NUMERIC(12,2).
- Los importes monetarios se representan como cadenas decimales en JSON.
- La moneda utilizada es ARS.
- Los estados permitidos son recibido, preparado y entregado.
- Las transiciones deben ser consecutivas y sin retrocesos.
- Los pedidos confirmados son inmutables, excepto por sus estados y fechas asociadas.
- Los carritos pendientes permanecen en Redux.
- No se incluyen descuentos comerciales ni cancelaciones en el MVP.

### Archivos de referencia

- AGENTS.md.
- README.md.
- docs/architecture.md.
- docs/api-pedidos.md.
- web/src/carrito/calcularTotal.ts.
- .agents/skills/nuevo-endpoint/SKILL.md.

Si no puedes acceder a estos archivos, informa esa limitación y utiliza el contexto aprobado en esta conversación. No inventes su contenido.

## Endpoints que deben diseñarse

1. POST /api/pedidos: confirmar el carrito y crear uno o varios pedidos.
2. GET /api/pedidos: listar pedidos correspondientes al usuario autenticado.
3. GET /api/pedidos/:id: consultar un pedido y sus detalles.
4. PATCH /api/pedidos/:id/estado: actualizar el estado de un pedido.

## Restricciones

- Respetar íntegramente el modelo relacional aprobado.
- Utilizar convenciones REST y respuestas JSON consistentes.
- Identificar los roles autorizados para cada endpoint.
- Obtener la identidad del usuario desde el contexto de autenticación, nunca desde un identificador enviado por el cliente.
- No seleccionar todavía un mecanismo específico de autenticación.
- No aceptar precios, subtotales ni totales enviados por el comprador como valores definitivos.
- Obtener los precios vigentes directamente de PostgreSQL.
- Validar cantidades enteras positivas.
- Rechazar productos duplicados dentro de una solicitud.
- Validar existencia, disponibilidad y stock.
- Considerar solicitudes concurrentes.
- Mantener la atomicidad al confirmar carritos multicooperativa.
- Impedir el acceso a pedidos ajenos.
- Restringir los cambios de estado a la cooperativa propietaria.
- Mantener la inmutabilidad de precios y cantidades históricas.
- Utilizar fechas en formato ISO 8601.
- No exponer hashes de contraseñas, información sensible ni errores internos.
- No incorporar funcionalidades ajenas al MVP.
- No seleccionar nuevas dependencias.
- No implementar código, consultas SQL, migraciones ni archivos.
- No realizar commits.

## Formato de salida

Presenta el diseño mediante Markdown con la siguiente estructura:

### 1. Convenciones generales de la API

- URL base.
- Formato JSON.
- Nombres de campos.
- Representación de identificadores.
- Representación de fechas.
- Representación de importes monetarios.
- Formato común de errores.

### 2. Resumen de endpoints

Tabla con método, ruta, objetivo y roles autorizados.

### 3. Contrato detallado de cada endpoint

Para cada endpoint especifica:

- Método HTTP y ruta.
- Objetivo.
- Roles autorizados.
- Parámetros de ruta.
- Parámetros de consulta, cuando corresponda.
- Body de la solicitud, cuando corresponda.
- Tipos de datos.
- Ejemplo JSON de solicitud.
- Ejemplo JSON de respuesta exitosa.
- Código HTTP de éxito.
- Códigos HTTP de error.
- Ejemplos JSON de errores.
- Reglas de autorización.
- Reglas de negocio.

En POST /api/pedidos incluye ejemplos de confirmación para una cooperativa y para múltiples cooperativas.

### 4. Formato de respuestas y errores

Define una estructura consistente para los errores, incluyendo un código identificable por el frontend y un mensaje comprensible.

Diferencia errores de validación, autenticación, autorización, recursos inexistentes, conflictos de negocio y errores internos.

### 5. Matriz de permisos

Presenta las operaciones autorizadas para compradores y cooperativas.

### 6. Flujo de confirmación de pedidos

Describe cómo se recibe el carrito, se validan los productos, se agrupan por cooperativa, se calculan los importes y se confirma la operación de manera atómica.

### 7. Transiciones de estados

Documenta las transiciones permitidas, las prohibidas y el comportamiento esperado ante solicitudes repetidas o concurrentes.

### 8. Trazabilidad con el modelo de datos

Indica qué entidades y campos intervienen en cada endpoint.

### 9. Supuestos y decisiones pendientes

Identifica inconsistencias, limitaciones y decisiones que requieren aprobación humana.

Limita la respuesta al contrato de la API. No avances al diseño de carpetas, controladores, servicios ni implementación.

Espera la revisión y aprobación del desarrollador antes de continuar.
```

#### Qué revisé

Se revisaron rutas, métodos, roles, propiedad, estructuras JSON, paginación, códigos HTTP, reglas de estado y compatibilidad con el modelo relacional.

#### Qué corregí y por qué

El ejemplo inicial de POST solicitaba los productos 18 y 21, pero devolvía solo el 18; tampoco incluía una respuesta completa multicooperativa. Se pidieron ejemplos íntegros y verificación de cálculos. El POST omitía compradorId que sí aparecía en GET. Se unificaron estructuras, se completaron los metadatos de paginación y se precisaron límites y códigos. También se distinguió repetir PATCH de repetir POST: este último puede duplicar pedidos incluso si el frontend impide dobles clics.

#### Prompt de refinamiento: P003.1

```text
# Paso 2.1 — Revisión y refinamiento del contrato REST

He revisado el contrato de la API de pedidos. Los cuatro endpoints propuestos son adecuados para el MVP, pero se requieren algunos ajustes antes de aprobar el diseño.

## Decisiones de diseño

- Mantener los cuatro endpoints propuestos.
- Utilizar /api como URL base.
- Mantener camelCase para los campos JSON.
- Mantener las respuestas exitosas bajo la clave data.
- Mantener los errores bajo la clave error.
- Representar importes monetarios como cadenas decimales.
- Mantener la confirmación multicooperativa atómica.
- Responder 404 cuando un pedido no exista o no pertenezca al usuario autorizado.
- Mantener la paginación de los listados.
- Utilizar 20 registros por página de manera predeterminada y un máximo de 100.
- Considerar idempotente una solicitud PATCH que solicite el estado actual del pedido.
- No incorporar nuevas entidades, dependencias ni funcionalidades ajenas al MVP.

## Correcciones requeridas

1. Corregir los ejemplos JSON de POST /api/pedidos. La respuesta debe contener todos los productos incluidos en la solicitud.

2. Presentar dos ejemplos completos de solicitud y respuesta: confirmación de un carrito con productos de una cooperativa y confirmación de un carrito con productos de múltiples cooperativas.

3. Verificar matemáticamente todos los subtotales y totales de los ejemplos.

4. Completar la paginación con pagina, limite, totalRegistros y totalPaginas. Definir un orden estable por confirmadoEn descendente e id descendente. Los totales deben corresponder al conjunto autorizado y filtrado.

5. Definir estructuras de datos reutilizables para PedidoResumen, PedidoDetalle, LineaPedido, Paginacion y RespuestaError. No generar código TypeScript todavía.

6. Unificar los campos generales de los pedidos devueltos por POST y GET, incluyendo compradorId.

7. Especificar que una solicitud PATCH que repita el estado actual debe devolver 200 OK sin modificar las marcas de tiempo. Si solicita un salto de estado o un retroceso, devolver 409 Conflict.

8. Diferenciar la idempotencia de PATCH del riesgo de duplicación en POST. Para esta etapa, no agregar tablas ni mecanismos persistentes de idempotencia. Documentar el riesgo, evitar reintentos automáticos desde el frontend y considerar las claves de idempotencia como mejora futura.

9. Incorporar el código HTTP 415 para solicitudes POST y PATCH con tipos de contenido no admitidos.

10. Validar los identificadores y cantidades como enteros positivos dentro del rango INTEGER de PostgreSQL.

11. Establecer un máximo inicial de 100 productos distintos por carrito, como decisión técnica del MVP.

12. Rechazar campos desconocidos, valores no permitidos y cuerpos JSON malformados.

13. Definir que un listado sin resultados devuelve 200 OK con un arreglo vacío y los metadatos de paginación correspondientes.

14. Mantener la autorización mediante roles y propiedad de recursos en todas las operaciones.

15. Mantener los códigos de error estables y coherentes entre los endpoints.

## Formato de salida

Presenta nuevamente el contrato completo de la API incluyendo:

1. Convenciones generales.
2. Estructuras de datos reutilizables.
3. Tabla de endpoints.
4. Contrato detallado de cada endpoint.
5. Ejemplos JSON completos y coherentes.
6. Catálogo de errores y códigos HTTP.
7. Matriz de permisos.
8. Flujo de confirmación.
9. Transiciones de estados.
10. Trazabilidad con el modelo de datos.
11. Limitaciones y decisiones pendientes.
12. Cambios respecto de la propuesta anterior.

No implementes endpoints, controladores, servicios, middleware, migraciones ni consultas SQL.

No modifiques archivos ni realices commits.

Limita la respuesta al contrato REST y espera la revisión y aprobación del desarrollador antes de avanzar al diseño de la estructura Express.
```

#### Resultado de la revisión y continuidad

La respuesta refinada corrigió los ejemplos y permitió comprobar los subtotales: 2 × 1250.50 = 2501.00; 1 × 800.00 = 800.00; 3 × 420.25 = 1260.75. Los pedidos resultan de 3301.00 y 1260.75, con un total conjunto de 4561.75 ARS. La última contradicción era admitir únicamente preparado y entregado en el body de PATCH, pero prometer 409 al solicitar recibido como retroceso. Se corrigió admitiendo los tres estados conocidos: 400 para estado desconocido, 409 para transición prohibida, 200 para repetición o avance permitido. Esta corrección se incluyó explícitamente en P004. Se mantuvieron cuatro endpoints y cinco estructuras de respuesta reutilizables. La idempotencia persistente de POST quedó fuera de alcance, con su riesgo documentado.

### Paso 3 · Estructura en Express

#### Prompt: P004

```text
# Paso 3 — Diseño de la arquitectura del backend Express

## Rol

Actúa como arquitecto de software y desarrollador backend especializado en Node.js, Express, TypeScript, PostgreSQL, APIs REST, arquitectura por capas y pruebas automatizadas.

## Objetivo

Diseñar la estructura interna del backend de Feria Andina utilizando el modelo relacional y el contrato REST refinados y revisados en los pasos anteriores.

Este es el tercer paso de una cadena incremental de prompts. La arquitectura deberá ser revisada y aprobada antes de definir detalladamente las validaciones y el manejo de errores.

## Contexto

Feria Andina es una aplicación web destinada a cooperativas de productores y artesanos de la Quebrada y la Puna jujeña.

Stack tecnológico:

- React, TypeScript, Redux Toolkit y CSS Modules.
- Node.js, Express y TypeScript.
- PostgreSQL.
- Vitest.
- Git y GitHub.
- GitHub Actions.

El modelo relacional contiene cuatro entidades:

- usuarios.
- productos.
- pedidos.
- detalle_pedido.

Mantener las restricciones, relaciones y claves foráneas compuestas definidas en el modelo refinado.

### Contrato REST aprobado para esta etapa

- POST /api/pedidos.
- GET /api/pedidos.
- GET /api/pedidos/:id.
- PATCH /api/pedidos/:id/estado.

Mantener las estructuras PedidoResumen, PedidoDetalle, LineaPedido, Paginacion y RespuestaError.

Conservar camelCase en JSON, snake_case en PostgreSQL, fechas ISO 8601 UTC, importes como cadenas decimales, moneda ARS y respuestas bajo data o error.

### Corrección final del contrato

La URL base será /api.

El endpoint PATCH aceptará como valores de entrada los tres estados conocidos: recibido, preparado y entregado.

- Un estado desconocido devuelve 400 ESTADO_INVALIDO.
- Repetir el estado actual devuelve 200 sin modificar fechas.
- Avanzar al estado inmediatamente siguiente devuelve 200.
- Retroceder o saltar estados devuelve 409 TRANSICION_ESTADO_NO_PERMITIDA.

Esta corrección resuelve la contradicción entre los valores admitidos y las transiciones prohibidas de la propuesta anterior.

### Decisiones de negocio

- Una cuenta por cooperativa.
- Una cooperativa por pedido.
- El carrito puede contener productos de varias cooperativas.
- La confirmación genera un pedido por cooperativa.
- La operación completa debe ser atómica.
- El stock se descuenta al confirmar.
- Los precios históricos se obtienen de PostgreSQL.
- Los pedidos confirmados no permiten modificar sus líneas.
- Los compradores solamente pueden consultar sus propios pedidos.
- Las cooperativas solamente pueden gestionar sus pedidos.
- El cambio de estado corresponde a la cooperativa propietaria.
- El carrito sin confirmar permanece en Redux.
- No se incluyen descuentos comerciales ni cancelaciones.
- El máximo inicial es de 100 productos distintos por carrito.
- Las solicitudes POST no tienen idempotencia persistente en esta etapa.

### Archivos de referencia

- AGENTS.md.
- .github/copilot-instructions.md.
- README.md.
- docs/architecture.md.
- docs/api-pedidos.md.
- .agents/skills/nuevo-endpoint/SKILL.md.
- .agents/skills/debug-error/SKILL.md.
- .agents/skills/refactor-seguro/SKILL.md.

Si no puedes consultar alguno de estos archivos, informa la limitación y utiliza el contexto aprobado de esta conversación. No inventes su contenido.

## Restricciones

- Mantener una arquitectura por capas sencilla.
- Separar rutas, controladores, servicios, repositorios y middleware.
- Utilizar TypeScript en modo estricto.
- Utilizar nombres descriptivos en español para la lógica de negocio.
- Evitar dependencias circulares.
- No incluir reglas de negocio en las rutas.
- No incluir consultas SQL directamente en los controladores.
- Centralizar el manejo de errores.
- Definir la responsabilidad de cada capa.
- Coordinar las transacciones desde la capa de servicios.
- Utilizar una misma conexión transaccional durante toda la confirmación del carrito.
- Garantizar el rollback de todos los pedidos y cambios de stock cuando falle la operación.
- Considerar bloqueos de filas en orden estable y actualizaciones condicionales para prevenir sobreventas.
- Proteger los cambios de estado concurrentes.
- Diferenciar autenticación, autorización por rol y autorización por propiedad del recurso.
- Utilizar consultas parametrizadas.
- Evitar operaciones monetarias definitivas con números de punto flotante.
- Rechazar valores monetarios no finitos, incluyendo NaN.
- Considerar que los totales derivados pueden superar la precisión de NUMERIC(12,2) utilizada para precios unitarios.
- No exponer información sensible.
- No seleccionar todavía un ORM, mecanismo de autenticación o biblioteca de validación.
- No incorporar dependencias adicionales.
- No implementar funcionalidades ajenas al MVP.
- No crear ni modificar archivos.
- No generar implementaciones completas, migraciones ni consultas SQL.
- No realizar commits.

## Formato de salida

Presenta el diseño en Markdown con la siguiente estructura:

### 1. Enfoque arquitectónico

Explica la arquitectura propuesta, sus ventajas y sus limitaciones para el MVP.

### 2. Estructura de carpetas

Presenta un árbol de directorios para api/, incluyendo los archivos necesarios para pedidos, configuración, tipos, errores, middleware y pruebas.

Diferencia los archivos necesarios de los componentes previstos para etapas posteriores.

### 3. Responsabilidades por capa

Describe qué debe hacer cada archivo principal y qué responsabilidades no le corresponden.

### 4. Mapeo de endpoints

Presenta una tabla que relacione cada endpoint con su ruta, controlador, servicio y repositorio.

Aclara cómo se montan las rutas de Express bajo /api sin duplicar prefijos.

### 5. Middleware

Describe los middleware necesarios, su responsabilidad y su orden de ejecución.

Incluye autenticación, autorización por rol, validación, procesamiento de JSON y manejo centralizado de errores.

No selecciones todavía bibliotecas ni mecanismos de autenticación concretos.

### 6. Flujo de las solicitudes

Describe el recorrido completo de las cuatro operaciones de pedidos desde la recepción HTTP hasta la respuesta.

Incluye un diagrama Mermaid para la confirmación multicooperativa.

### 7. Gestión de transacciones

Explica cómo se coordinarán la creación de pedidos, las líneas, los precios históricos y el descuento de stock.

Indica cómo se prevendrán sobreventas, inconsistencias y actualizaciones concurrentes de estados.

### 8. Tipos y contratos internos

Identifica los tipos, DTO y estructuras necesarias.

Diferencia los modelos de persistencia de los objetos utilizados en las respuestas HTTP.

No escribas declaraciones TypeScript completas.

### 9. Estrategia de pruebas

Propón pruebas unitarias y de integración para los cuatro endpoints, las reglas de negocio, la autorización y las transacciones.

Identifica qué debería probarse en cada capa.

### 10. Seguridad y configuración

Describe el tratamiento de variables de entorno, conexiones a PostgreSQL, consultas parametrizadas y errores internos.

### 11. Decisiones pendientes y limitaciones

Identifica las cuestiones que requieren aprobación humana o que deberán resolverse durante la implementación.

### 12. Trazabilidad

Relaciona la arquitectura propuesta con el modelo de datos y los contratos REST aprobados.

Limita la respuesta al diseño arquitectónico. No avances a la implementación ni desarrolles todavía el catálogo exhaustivo de validaciones y errores, que corresponde al cuarto paso.

Espera la revisión y aprobación del desarrollador antes de continuar.
```

#### Qué revisé

Se examinó la separación de rutas, middleware, controladores, servicios y repositorios; el montaje bajo /api; el diseño de DTO; la transacción única y los bloqueos; las responsabilidades de autorización; y las pruebas unitarias, HTTP y de persistencia.

#### Qué corregí y por qué

- Se cambió el orden de middleware para autenticar y autorizar por rol antes de procesar el body en las rutas protegidas. Se agregó la verificación del tipo de contenido antes de parsear JSON.
- Se precisó que la conexión transaccional debe liberarse siempre después de finalizar, para evitar fugas de conexiones.
- El diagrama de Copilot presentaba una lectura previa al bloqueo, mientras que la explicación escrita indicaba leer y bloquear primero. Se adoptó la segunda estrategia para validar stock y precio sobre los datos vigentes protegidos.
- Los totales derivados no deben restringirse a NUMERIC(12,2), pues el precio multiplicado por la cantidad puede superar ese rango.
- Se propusieron archivos de pruebas específicos de middleware de validación y repositorios. Las garantías de concurrencia e integridad requieren PostgreSQL real, no solamente mocks.

#### Resultado de la revisión y continuidad

Se mantuvo la arquitectura por capas y se trasladaron las precisiones directamente al prompt P005, sin solicitar una nueva versión íntegra. El diseño fue considerado técnicamente apto para el siguiente paso. Todavía no se implementaron archivos de backend ni se instalaron dependencias.

### Paso 4 · Validaciones y errores

#### Prompt: P005

```text
# Paso 4 — Diseño de validaciones y manejo de errores

## Rol

Actúa como arquitecto de software y desarrollador backend especializado en Node.js, Express, TypeScript, PostgreSQL, seguridad de APIs REST, validación de datos y pruebas automatizadas.

## Objetivo

Diseñar el sistema de validaciones y manejo de errores de la API de pedidos de Feria Andina, utilizando el modelo relacional, el contrato REST y la arquitectura Express revisados en los pasos anteriores.

Este es el cuarto y último paso de la cadena incremental de prompts.

El resultado deberá permitir consolidar posteriormente el documento docs/api-pedidos.md.

## Contexto

Feria Andina es una aplicación web para cooperativas de productores y artesanos de la Quebrada y la Puna jujeña.

Stack tecnológico:

- React, TypeScript, Redux Toolkit y CSS Modules.
- Node.js, Express y TypeScript.
- PostgreSQL.
- Vitest.
- Git y GitHub.
- GitHub Actions.

### Modelo de datos

Mantener las cuatro entidades aprobadas:

- usuarios.
- productos.
- pedidos.
- detalle_pedido.

Respetar las claves foráneas simples y compuestas, las restricciones de integridad y los precios históricos.

### Contrato REST

Mantener los cuatro endpoints:

- POST /api/pedidos.
- GET /api/pedidos.
- GET /api/pedidos/:id.
- PATCH /api/pedidos/:id/estado.

Mantener las estructuras PedidoResumen, PedidoDetalle, LineaPedido, Paginacion y RespuestaError.

Las respuestas exitosas utilizan la clave data y las respuestas de error utilizan la clave error, con los campos code, message y details.

### Reglas de negocio

- Roles cooperativa y comprador.
- Una cooperativa por pedido.
- Confirmación multicooperativa atómica.
- Descuento del stock al confirmar.
- Precios obtenidos directamente de PostgreSQL.
- Precios históricos y cantidades inmutables.
- Máximo de 100 productos distintos por carrito.
- Identificadores y cantidades enteros positivos dentro del rango INTEGER.
- Rechazo de productos duplicados.
- Rechazo de campos desconocidos.
- Importes en ARS representados como cadenas decimales.
- Paginación predeterminada de 20 registros y máximo de 100.
- Los pedidos ajenos deben responder 404.
- Los estados conocidos son recibido, preparado y entregado.
- Repetir el estado actual devuelve 200 sin modificar fechas.
- Saltar estados o retroceder devuelve 409.
- Un estado desconocido devuelve 400.
- No se incluyen descuentos comerciales ni cancelaciones.
- No existe idempotencia persistente para POST.

### Arquitectura Express revisada

Mantener la separación entre rutas, middleware, controladores, servicios, repositorios, tipos, configuración y utilidades.

Incorporar las siguientes precisiones de la revisión del paso anterior:

1. En las rutas protegidas, comprobar autenticación y rol antes de procesar el cuerpo de la solicitud.
2. Verificar Content-Type antes del procesamiento JSON en las operaciones que requieren body.
3. Centralizar el manejo de errores.
4. Utilizar una única conexión de PostgreSQL por transacción.
5. Liberar siempre la conexión después del commit o rollback, incluso cuando ocurra un error.
6. Leer y bloquear los productos en orden estable antes de efectuar las validaciones definitivas de disponibilidad, precio y stock.
7. Proteger los cambios de estado concurrentes mediante una operación atómica que compruebe el estado actual.
8. Utilizar NUMERIC(12,2) para precios unitarios, pero no limitar los subtotales y totales derivados a ese mismo rango.
9. Utilizar aritmética decimal exacta para los importes definitivos.
10. Incluir pruebas específicas de middleware de validación y repositorios.
11. Verificar concurrencia, rollback e integridad mediante pruebas reales contra PostgreSQL.

### Archivos de referencia

- AGENTS.md.
- .github/copilot-instructions.md.
- docs/architecture.md.
- docs/api-pedidos.md.
- .agents/skills/nuevo-endpoint/SKILL.md.
- .agents/skills/debug-error/SKILL.md.
- .agents/skills/refactor-seguro/SKILL.md.
- web/src/carrito/calcularTotal.comparativa.test.ts.

Si no puedes acceder a los archivos, informa la limitación. No inventes su contenido.

## Restricciones

- Mantener los contratos y decisiones aprobados anteriormente.
- Diferenciar validación estructural, autenticación, autorización, reglas de negocio e integridad de base de datos.
- Especificar en qué capa se realiza cada validación.
- Mantener códigos de error estables y consistentes.
- No aceptar identidades ni precios definitivos proporcionados por el cliente.
- No confiar únicamente en validaciones del frontend.
- No exponer credenciales, hashes, consultas SQL, stack traces ni información sensible.
- No revelar la existencia de pedidos ajenos.
- No modificar las fechas originales ante solicitudes PATCH repetidas.
- No permitir confirmaciones parciales de carritos multicooperativa.
- No utilizar números de punto flotante para cálculos monetarios definitivos.
- Rechazar valores monetarios no finitos, incluidos NaN e infinitos.
- Considerar límites del tamaño de las solicitudes y proponer cómo responder cuando se superen.
- No seleccionar un ORM, biblioteca de validaciones ni mecanismo concreto de autenticación.
- No agregar entidades ni funcionalidades innecesarias.
- No implementar código, migraciones, consultas SQL ni archivos de pruebas.
- No modificar archivos ni realizar commits.

## Formato de salida

Presenta el diseño en Markdown con la siguiente estructura:

### 1. Estrategia general de validación

Explica los niveles de validación, su orden de ejecución y las responsabilidades de cada capa.

### 2. Validaciones comunes

Especifica las reglas para:

- Autenticación.
- Roles.
- Identificadores.
- Parámetros de ruta.
- Parámetros de consulta.
- Content-Type.
- JSON malformado.
- Campos desconocidos.
- Tamaño de solicitudes.
- Valores monetarios.
- Propiedad de recursos.

Define la prioridad de errores cuando una solicitud incumple varias condiciones.

### 3. Validaciones por endpoint

Para cada uno de los cuatro endpoints, presenta una tabla que contenga:

- Campo o condición.
- Regla de validación.
- Capa responsable.
- Código HTTP.
- Código de error.
- Comportamiento esperado.

### 4. Reglas de integridad de negocio

Detalla las reglas relacionadas con:

- Disponibilidad de productos.
- Cantidades.
- Stock.
- Precios históricos.
- Agrupación por cooperativa.
- Atomicidad.
- Inmutabilidad.
- Propiedad de pedidos.
- Transiciones de estados.
- Coherencia de fechas.
- Prevención de sobreventas.

### 5. Matriz de transiciones

Presenta una matriz completa de los nueve posibles pares entre estado actual y estado solicitado.

Distingue las operaciones exitosas sin cambios, los avances permitidos y los conflictos.

Incluye el comportamiento ante solicitudes concurrentes.

### 6. Catálogo definitivo de errores

Define cada error con:

- Código HTTP.
- Código interno estable.
- Mensaje comprensible.
- Condición que lo genera.
- Información permitida en details.
- Endpoints en los que puede ocurrir.

Conserva los códigos aprobados anteriormente. Si propones códigos adicionales, justifica su necesidad y distínguelos de los requisitos ya aprobados.

### 7. Ejemplos de respuestas de error

Incluye ejemplos JSON para:

- Solicitud inválida.
- Producto duplicado.
- Usuario no autenticado.
- Rol no autorizado.
- Pedido inexistente o ajeno.
- Producto inexistente.
- Producto inactivo.
- Stock insuficiente.
- Transición prohibida.
- Conflicto concurrente.
- Tipo de contenido no admitido.
- Error interno.

### 8. Manejo centralizado de errores

Describe cómo se traducirán los errores de validación, servicios y PostgreSQL a respuestas HTTP consistentes.

Diferencia los errores conocidos de los inesperados.

Explica qué información puede registrarse internamente y cuál nunca debe enviarse al cliente.

### 9. Estrategia de pruebas

Presenta una matriz de pruebas con:

- Identificador del caso.
- Endpoint o componente.
- Datos de entrada.
- Condición inicial.
- Resultado esperado.
- Código HTTP o error esperado.
- Tipo de prueba: unitaria o integración.

Incorpora casos normales, casos borde, entradas inválidas, autorización, concurrencia y rollback multicooperativa.

Identifica las pruebas que requieren PostgreSQL real.

### 10. Trazabilidad

Relaciona las validaciones y errores con las entidades, restricciones, endpoints y componentes arquitectónicos aprobados.

### 11. Limitaciones y decisiones pendientes

Identifica riesgos y decisiones que deberán resolverse durante la implementación.

No presentes resultados de pruebas que todavía no se han ejecutado.

Limita la respuesta al diseño de validaciones y manejo de errores.

Espera la revisión y aprobación del desarrollador antes de consolidar la documentación definitiva.
```

#### Qué revisé

Se verificaron las capas de validación, las entradas permitidas, el catálogo de errores, los nueve pares de estados, los ejemplos JSON, el tratamiento de la concurrencia, la protección de datos y los casos de prueba previstos. El diseño final conserva el contrato de los pasos anteriores y distingue la autorización por rol de la autorización por propiedad.

#### Qué corregí y por qué

- Se propuso un límite inicial de 32 KiB (32768 bytes) para los bodies JSON y se incorporó el error 413 CUERPO_DEMASIADO_GRANDE. El tamaño concreto no fue un requisito de Alkemy ni una decisión de Copilot; surgió de la revisión asistida.
- Se decidió no añadir por ahora un manejo específico de 405 para métodos no soportados, manteniendo el foco en los cuatro endpoints.
- Se eliminó la ambigüedad de ignorar o rechazar precios del cliente: los campos no autorizados se rechazan con 400.
- Se distinguió la sintaxis de los parámetros textuales de la validación numérica del JSON ya parseado. No se promete detectar la notación exponencial original si el parser no la conserva.
- Se precisó el uso de importes finitos y cálculos exactos, sin limitar los totales derivados al tamaño del precio unitario.
- Se mantuvo 200 sin modificar fechas cuando una operación concurrente ya haya alcanzado el estado solicitado, y 409 para transiciones prohibidas o conflictos reales, según corresponda.
- Se mantuvo como riesgo pendiente la duplicación por reintento de POST, ya que deshabilitar un botón y evitar reintentos automáticos no garantiza la idempotencia del servidor.

#### Resultado de la revisión y consolidación

Se consideró suficiente el diseño sin otro refinamiento. Los resultados revisados se integraron en [docs/api-pedidos.md](api-pedidos.md), que contiene el modelo relacional, los cuatro endpoints, la arquitectura Express, las validaciones, el catálogo de errores y los casos de prueba previstos. Las decisiones propuestas por los asistentes se dejan sujetas a la validación final del desarrollador. No se ejecutaron las pruebas de backend, ni se implementaron las transacciones o las restricciones documentadas.

## Una decisión que tomó el equipo (y no la IA)

El desarrollador indicó expresamente: «Quiero que el proyecto utilice las tecnologias que se piden». A partir de esa indicación se priorizó el stack presentado en el curso, seleccionando PostgreSQL y CSS Modules en lugar de mantener el motor SQL indefinido y el CSS sin modularizar previstos en M1. Se conservaron React, TypeScript, Vite, Redux Toolkit, Node.js, Express y Vitest.

La decisión de priorizar las tecnologías de la formación fue humana; la propuesta concreta de PostgreSQL y CSS Modules se elaboró con asistencia de IA a partir de los materiales de Alkemy. No se afirma que todas las herramientas del stack sean exigencias explícitas del MVP. Se pospuso la elección del ORM o controlador de base de datos, mecanismo de autenticación y biblioteca de validación hasta que corresponda implementar.

## Qué skill usaría más y por qué

**Reflexión propuesta para revisión personal del desarrollador:** usaría principalmente [debug-error](../.agents/skills/debug-error/SKILL.md), porque permite reproducir un error, identificar su causa raíz, aplicar una corrección acotada y verificar que no haya regresiones. En M1, ambas implementaciones del carrito superaban sus pruebas originales, pero fallaban al redondear 1.005. La prueba independiente detectó el defecto y después de la corrección se registraron 18 de 18 pruebas aprobadas. Este caso muestra por qué una respuesta de IA debe verificarse más allá de las pruebas que ella misma genera.

La skill [nuevo-endpoint](../.agents/skills/nuevo-endpoint/SKILL.md) será particularmente útil cuando se implemente el contrato de pedidos; [refactor-seguro](../.agents/skills/refactor-seguro/SKILL.md) permitirá mejorar código existente sin modificar su comportamiento.

## Reflexión final

- **¿Qué parte del prompt cambió más la calidad de la respuesta?** El contexto y las restricciones acumuladas permitieron conservar las decisiones anteriores y evitar que los asistentes inventaran requisitos. El formato de salida hizo posible comparar ejemplos y detectar contradicciones.
- **¿En qué paso apareció el error más importante?** La revisión del modelo detectó que las claves foráneas simples no garantizaban que el pedido y los productos pertenecieran a la misma cooperativa. Las claves compuestas del refinamiento proporcionan una garantía relacional explícita en el diseño.
- **¿Qué prompt recomendaría a alguien que empieza?** La skill debug-error, por su flujo reproducir, diagnosticar, corregir y verificar. Estas respuestas son propuestas de reflexión y deben representar la experiencia del desarrollador antes de entregar.

## Evidencias y limitaciones

- [Diseño consolidado de la API de pedidos](api-pedidos.md).
- [Instrucciones generales](../AGENTS.md) y [reglas de Copilot](../.github/copilot-instructions.md).
- [Biblioteca de prompts](prompts.md).
- [Comparativa M1](comparativa-m1.md) y [commit de corrección del carrito](https://github.com/Sonqo-Toconas/feria-andina/commit/21e574c).
- La cadena documenta seis respuestas recibidas y revisadas, no seis implementaciones. Los casos de prueba de M2 son planificados y no ejecutados.
- No se incorporan credenciales, tokens, datos de sesión ni archivos .env en estos prompts. La revisión de privacidad de todo el repositorio corresponde a la auditoría previa a la entrega.
