# GitHub Copilot — Feria Andina

## Contexto

Feria Andina es una aplicación web para cooperativas de
productores y artesanos de la Quebrada y la Puna jujeña,
desarrollada como proyecto integrador del curso Alkemy
AI Developer Accelerator & Professional Skills.

Consultar AGENTS.md para conocer las instrucciones
generales del repositorio.

## Stack tecnológico

- Frontend: React, TypeScript y Vite.
- Gestión de estado: Redux Toolkit.
- Estilos: CSS Modules.
- Backend: Node.js, Express y TypeScript.
- Base de datos: PostgreSQL.
- Testing: Vitest.
- Control de versiones: Git y GitHub.
- CI/CD: GitHub Actions.

Incorporar las tecnologías progresivamente según los
requerimientos de cada módulo del curso.

No incorporar dependencias, frameworks o herramientas
adicionales sin justificación y aprobación humana.

## Comandos disponibles

Ejecutar desde web/:

- npm ci
- npm test
- npm run test:watch
- npm run typecheck

## Convenciones de desarrollo

- Utilizar TypeScript en modo estricto.
- Usar camelCase para variables y funciones.
- Usar PascalCase para tipos, interfaces y componentes.
- Utilizar nombres descriptivos en español para la
  lógica de negocio.
- Evitar any salvo justificación técnica.
- Mantener funciones pequeñas y reutilizables.
- Separar la lógica de negocio de la interfaz.
- Validar entradas y manejar errores.
- Evitar duplicaciones y complejidad innecesaria.

## Testing y calidad

- Crear tests con Vitest para la lógica de negocio.
- Considerar casos normales, casos borde y entradas
  inválidas.
- Ejecutar npm test y npm run typecheck.
- Informar errores y resultados reales.
- No alterar pruebas para ocultar fallos.

## Seguridad y privacidad

- No incluir credenciales, tokens ni claves de API.
- Utilizar variables de entorno para datos sensibles.
- No versionar archivos .env ni node_modules/.
- No exponer información personal o sensible.
- Validar las entradas de usuarios y servicios.

## Restricciones

- No modificar archivos ajenos a la tarea.
- No instalar dependencias sin autorización.
- No cambiar la arquitectura ni el stack sin aprobación.
- No implementar funcionalidades no solicitadas.
- No realizar commits, push ni merges sin autorización.
- No inventar resultados, pruebas ni evidencias.
- Utilizar Conventional Commits cuando se autorice
  la creación de commits.

## Flujo de trabajo

1. Analizar los requisitos.
2. Implementar cambios pequeños y enfocados.
3. Ejecutar las verificaciones correspondientes.
4. Resumir los archivos modificados y las decisiones.
5. Informar errores, limitaciones y riesgos detectados.

La aceptación de los cambios y las decisiones finales
corresponden al desarrollador.