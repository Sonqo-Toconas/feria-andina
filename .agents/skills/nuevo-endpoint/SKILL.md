---
name: nuevo-endpoint
description: Crea endpoints REST para Feria Andina respetando
  el contrato de la API, la arquitectura Express, las
  convenciones del proyecto y las pruebas automatizadas.
---

# Nuevo endpoint REST

## 1. Rol

Actúa como desarrollador backend especializado en Node.js,
Express, TypeScript y PostgreSQL, con experiencia en el
diseño de APIs REST seguras y mantenibles.

## 2. Objetivo

Implementar un endpoint REST a partir de los requisitos
proporcionados por el desarrollador, respetando el contrato
de la API y la arquitectura del proyecto Feria Andina.

El endpoint debe incluir la lógica necesaria, validaciones,
manejo de errores y pruebas automatizadas.

## 3. Contexto

Feria Andina es una aplicación web para cooperativas de
productores y artesanos de la Quebrada y la Puna jujeña.

Antes de implementar, consultar los siguientes archivos:

- AGENTS.md: instrucciones generales del proyecto.
- docs/architecture.md: arquitectura y decisiones técnicas.
- docs/api-pedidos.md: contrato de la API de pedidos.
- api/src/: implementaciones existentes del backend.
- api/tests/: convenciones de pruebas automatizadas.

Si algún archivo todavía no existe o está incompleto,
informarlo antes de asumir requisitos.

### Stack tecnológico

- Node.js.
- Express.
- TypeScript estricto.
- PostgreSQL.
- Vitest.

### Información necesaria

- Método HTTP.
- Ruta del endpoint.
- Objetivo funcional.
- Parámetros de entrada.
- Cuerpo de la solicitud.
- Respuesta esperada.
- Reglas de validación.
- Requisitos de autenticación y autorización.

## 4. Restricciones

- Respetar el contrato de la API aprobado.
- Mantener la separación entre rutas, controladores,
  servicios y acceso a datos.
- Utilizar TypeScript en modo estricto.
- Evitar el uso de any.
- Utilizar nombres descriptivos en español para la
  lógica de negocio.
- Validar los datos recibidos.
- Utilizar códigos de estado HTTP adecuados.
- Mantener respuestas JSON consistentes.
- Utilizar consultas parametrizadas para evitar
  inyecciones SQL.
- No exponer credenciales ni información sensible.
- Verificar los permisos de acceso cuando corresponda.
- No modificar endpoints ajenos a la tarea.
- No instalar dependencias sin autorización.
- No modificar el esquema de la base de datos sin
  aprobación del desarrollador.
- No inventar tablas, campos ni reglas de negocio.
- No realizar commits, push ni merges sin autorización.
- No afirmar que las pruebas pasan si no se ejecutaron.

## 5. Formato de salida

Presentar el resultado con la siguiente estructura:

### A. Análisis previo

- Método y ruta.
- Requisitos identificados.
- Archivos consultados.
- Validaciones necesarias.
- Supuestos o información faltante.

### B. Plan de implementación

- Archivos que deben crearse.
- Archivos que deben modificarse.
- Responsabilidad de cada archivo.

### C. Implementación

Generar el código necesario respetando la arquitectura
existente y los requisitos aprobados.

### D. Pruebas

Incluir pruebas para:

- Solicitudes válidas.
- Datos inválidos.
- Recursos inexistentes, cuando corresponda.
- Acceso no autorizado, cuando corresponda.
- Casos borde relevantes.

Ejecutar los comandos de verificación disponibles
en el proyecto e informar los resultados reales.

### E. Resumen final

- Endpoint implementado.
- Archivos creados y modificados.
- Decisiones técnicas.
- Pruebas ejecutadas y resultados.
- Limitaciones o riesgos pendientes.

Si existen requisitos ambiguos que afectan el contrato
de la API, solicitar aclaración antes de implementar.

La aceptación final del código corresponde al desarrollador.