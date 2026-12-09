# AGENTS.md — Feria Andina

## Contexto del proyecto

Feria Andina es una aplicación web destinada a cooperativas
de productores y artesanos de la Quebrada y la Puna jujeña.

El proyecto se desarrolla en el marco del curso AI Developer
Accelerator & Professional Skills de Alkemy.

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

## Estructura del repositorio

- web/: aplicación frontend.
- web/src/: código fuente del frontend.
- web/public/: recursos estáticos.
- api/: aplicación backend.
- api/src/: código fuente del backend.
- api/tests/: pruebas del backend.
- docs/: documentación técnica y evidencias académicas.
- .github/: configuración de GitHub y automatizaciones.

## Comandos disponibles

Desde la carpeta web/:

- npm ci: instalar las dependencias registradas.
- npm test: ejecutar las pruebas automatizadas.
- npm run test:watch: ejecutar pruebas en modo observación.
- npm run typecheck: comprobar los tipos de TypeScript.

## Convenciones de código

- Utilizar TypeScript en modo estricto.
- Usar nombres descriptivos en español para la lógica de negocio.
- Usar camelCase para variables y funciones.
- Usar PascalCase para tipos, interfaces y componentes.
- Mantener funciones pequeñas y con una responsabilidad clara.
- Evitar el uso de any salvo justificación técnica.
- Separar la lógica de negocio de la interfaz de usuario.
- Validar los datos de entrada y manejar los errores.
- Evitar duplicaciones y complejidad innecesaria.

## Pruebas y calidad

- Incorporar tests para la lógica de negocio.
- Considerar casos normales, casos borde y entradas inválidas.
- Ejecutar las pruebas y verificar los tipos antes de finalizar.
- Informar los resultados reales de las verificaciones.
- No modificar tests únicamente para ocultar errores.

## Control de versiones

- Realizar cambios pequeños y enfocados.
- Utilizar Conventional Commits: feat, fix, docs, test,
  refactor, chore y ci.
- Revisar el diff antes de aceptar los cambios.
- Trabajar en ramas independientes cuando corresponda.
- No realizar commits, push ni merges sin autorización.

## Seguridad y privacidad

- Nunca incluir credenciales, tokens ni claves de API.
- Utilizar variables de entorno para datos sensibles.
- No versionar archivos .env ni node_modules/.
- No exponer datos personales o información sensible.
- Validar las entradas recibidas desde usuarios y servicios.

## Restricciones para asistentes de IA

- No modificar archivos ajenos a la tarea solicitada.
- No instalar dependencias sin autorización.
- No cambiar el stack ni la arquitectura sin justificación
  y aprobación humana.
- No inventar resultados de pruebas ni evidencias.
- No implementar funcionalidades que no fueron solicitadas.
- Consultar ante requisitos ambiguos o decisiones importantes.
- Explicar los cambios realizados, sus motivos y los riesgos.

## Flujo de trabajo

1. Analizar la tarea y sus requisitos.
2. Proponer una solución acotada.
3. Implementar los cambios necesarios.
4. Ejecutar las verificaciones correspondientes.
5. Presentar un resumen de los cambios y resultados.

La IA actúa como asistente de desarrollo. Las decisiones
finales y la aceptación del código corresponden al desarrollador.   