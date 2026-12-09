# Arquitectura del sistema — Feria Andina

- Proyecto: Feria Andina.
- Curso: AI Developer Accelerator & Professional Skills.
- Estado: diseño inicial de M2 extendido con catálogo y confirmación transaccional de pedidos durante M3/M4; limitaciones actuales en [Bitácora M4](bitacora-m4.md).

## 1. Objetivo del sistema

Feria Andina es una aplicación web destinada a cooperativas
de productores y artesanos de la Quebrada y la Puna jujeña.

Su objetivo es facilitar la comercialización de productos
regionales, la administración de inventarios, la gestión
de pedidos y la consulta de estadísticas de ventas.

## 2. Alcance del MVP

### Compradores

- Iniciar sesión.
- Consultar el catálogo de productos.
- Incorporar productos al carrito.
- Confirmar pedidos.
- Consultar sus pedidos y estados.

### Cooperativas

- Iniciar sesión.
- Administrar sus productos.
- Gestionar el stock.
- Consultar los pedidos recibidos.
- Actualizar los estados de sus pedidos.
- Consultar ventas por producto y por mes.

### Fuera del alcance inicial

- Pagos electrónicos.
- Facturación.
- Gestión de envíos.
- Descuentos comerciales.
- Cancelación de pedidos.
- Notificaciones automáticas.
- Aplicaciones móviles nativas.

## 3. Stack tecnológico

| Área | Tecnología |
|---|---|
| Frontend | React |
| Lenguaje | TypeScript |
| Empaquetador | Vite |
| Estado global | Redux Toolkit |
| Estilos | CSS Modules |
| Backend | Node.js y Express |
| Base de datos | PostgreSQL |
| Testing | Vitest |
| Control de versiones | Git y GitHub |
| CI/CD | GitHub Actions |

Las tecnologías se incorporarán progresivamente según
los requerimientos de cada módulo del curso.

## 4. Arquitectura general

Se propone una aplicación web cliente-servidor con
frontend y backend independientes dentro del mismo
repositorio.

La comunicación entre ambos componentes se realizará
mediante una API REST que intercambia datos JSON.

El backend será responsable de las reglas de negocio,
la autorización, la integridad de los datos y las
operaciones sobre PostgreSQL.

```mermaid
flowchart TD
    U[Compradores y cooperativas]
    F[React + TypeScript + Vite]
    R[Redux Toolkit]
    C[CSS Modules]
    A[API REST - Express]
    S[Servicios de negocio]
    P[Repositorios]
    DB[(PostgreSQL)]

    U --> F
    F --- R
    F --- C
    F <-->|HTTP / JSON| A
    A --> S
    S --> P
    P <--> DB
```

## 5. Arquitectura del frontend

El frontend estará organizado en componentes reutilizables,
páginas, funcionalidades, servicios de comunicación con
la API y gestión de estado.

Redux Toolkit se utilizará para el estado global que
necesite compartirse entre componentes.

El carrito sin confirmar se mantendrá en el frontend.

CSS Modules permitirá encapsular los estilos de los
componentes y evitar conflictos entre clases.

La estructura definitiva del frontend se establecerá
durante su implementación.

## 6. Arquitectura del backend

El backend utilizará una arquitectura por capas.

| Capa | Responsabilidad |
|---|---|
| Rutas | Definir endpoints y métodos HTTP. |
| Middleware | Autenticación, autorización y validaciones. |
| Controladores | Adaptar solicitudes y respuestas HTTP. |
| Servicios | Aplicar reglas de negocio y coordinar transacciones. |
| Repositorios | Gestionar el acceso a PostgreSQL. |
| Tipos | Definir contratos y estructuras de datos. |
| Configuración | Administrar entorno y conexiones. |
| Utilidades | Proporcionar operaciones reutilizables. |

Los controladores no ejecutarán consultas SQL directamente.

Los servicios no dependerán de objetos HTTP de Express.

Los repositorios utilizarán consultas parametrizadas.

## 7. Modelo de datos

El modelo inicial contiene cuatro entidades:

- usuarios.
- productos.
- pedidos.
- detalle_pedido.

```mermaid
erDiagram
    USUARIOS ||--o{ PRODUCTOS : ofrece
    USUARIOS ||--o{ PEDIDOS : compra
    USUARIOS ||--o{ PEDIDOS : gestiona
    PEDIDOS ||--|{ DETALLE_PEDIDO : contiene
    PRODUCTOS ||--o{ DETALLE_PEDIDO : integra
```

Se utilizarán claves primarias, claves foráneas y
restricciones de integridad para mantener la consistencia
de los datos.

Los precios unitarios se almacenarán mediante NUMERIC(12,2).
Los importes definitivos se calcularán con aritmética
decimal exacta.

## 8. API de pedidos

| Método | Endpoint | Responsabilidad |
|---|---|---|
| POST | /api/pedidos | Confirmar el carrito. |
| GET | /api/pedidos | Listar pedidos autorizados. |
| GET | /api/pedidos/:id | Consultar un pedido. |
| PATCH | /api/pedidos/:id/estado | Actualizar su estado. |

El diseño detallado se encuentra en:

[Diseño de la API de pedidos](api-pedidos.md)

## 9. Reglas de negocio principales

- Cada producto pertenece a una cooperativa.
- Cada pedido corresponde a un comprador y una cooperativa.
- Un carrito puede contener productos de varias cooperativas.
- La confirmación genera un pedido por cooperativa.
- Toda la confirmación se ejecuta de manera atómica.
- El stock se descuenta al confirmar.
- Los precios definitivos se obtienen desde PostgreSQL.
- Los precios históricos y cantidades confirmadas son inmutables.
- Los productos se eliminan mediante baja lógica.
- Los compradores solamente acceden a sus propios pedidos.
- Las cooperativas solamente gestionan sus propios recursos.

### Estados de los pedidos

```mermaid
stateDiagram-v2
    [*] --> recibido
    recibido --> preparado
    preparado --> entregado
    entregado --> [*]
```

No se permiten saltos ni retrocesos entre estados.

Repetir el estado actual no modifica las fechas del pedido.

## 10. Seguridad

- No almacenar contraseñas en texto plano.
- Utilizar variables de entorno para datos sensibles.
- No versionar credenciales ni archivos .env.
- Validar todas las entradas recibidas.
- Verificar roles y propiedad de los recursos.
- Utilizar consultas parametrizadas.
- No confiar en los importes proporcionados por el frontend.
- No exponer detalles internos en las respuestas de error.

La autenticación real sigue pendiente. El servidor actual
resuelve identidad ausente para pedidos y responde `401`;
las pruebas HTTP inyectan identidades confiables únicamente
como dependencias de prueba. La emisión de eventos de rechazo
no equivale a monitoreo persistente ni alertas.

## 11. Estrategia de calidad

Se utilizará Vitest para las pruebas automatizadas.

### Pruebas unitarias

- Funciones de negocio.
- Validaciones.
- Cálculos monetarios.
- Transiciones de estados.
- Servicios aislados.

### Pruebas de integración

- Endpoints REST.
- Persistencia.
- Autorización.
- Restricciones relacionales.
- Transacciones.
- Concurrencia y control de stock.

Las garantías de PostgreSQL deberán verificarse mediante
pruebas ejecutadas contra una base de datos de pruebas.

### Integración continua

Se prevé incorporar GitHub Actions para automatizar
las verificaciones del proyecto.

## 12. Uso de inteligencia artificial

El desarrollo utilizará asistentes de IA bajo supervisión
humana.

Las instrucciones generales se encuentran en AGENTS.md.

La biblioteca de Agent Skills incluye:

- nuevo-endpoint.
- debug-error.
- refactor-seguro.

Las propuestas generadas deberán revisarse y verificarse
antes de incorporarlas al proyecto.

## 13. Decisiones pendientes

- Controlador de PostgreSQL u ORM.
- Mecanismo de autenticación.
- Biblioteca de validaciones.
- Estrategia definitiva de despliegue.
- Configuración de integración continua.
- Prevención persistente de pedidos duplicados.
- Requisitos adicionales de los siguientes módulos.

## 14. Estado de implementación

### M1

Se implementó la función calcularTotal y se verificó
mediante 18 pruebas automatizadas aprobadas.

### M2

Se diseñó el modelo de datos, el contrato REST,
la arquitectura Express y las validaciones de pedidos.

El diseño todavía no representa un backend implementado.
Las pruebas de integración y concurrencia están previstas,
pero aún no se han ejecutado.

## 15. Documentación relacionada

- [Comparativa M1](comparativa-m1.md)
- [Diseño de la API](api-pedidos.md)
- [Bitácora M2](bitacora-m2.md)
- [Biblioteca de prompts](prompts.md)
- [Bitácora general](bitacora.md)
- [Instrucciones para asistentes](../AGENTS.md)