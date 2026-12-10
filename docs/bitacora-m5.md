# Bitácora M5 · Automatización y calidad

## Base de trabajo

La rama `m5/automatizacion` se basa en el merge M4 `8883037` (`Merge pull request #2 from Sonqo-Toconas/m4/calidad`). El trabajo se registró en el [PR #3](https://github.com/Sonqo-Toconas/feria-andina/pull/3). La demostración RED corresponde al commit `6b88562`; GREEN, que revierte el cambio intencional de la prueba, al commit `cef5aaf`. Se mantiene la versión `0.2.0`.

Se creó `D:/feria-andina-p035-clon-limpio` como clon fresco desde el repositorio local y se superpusieron los cambios versionables que se verifican en esta actividad. No se copiaron archivos ignorados, `.env` ni credenciales. El clon quedó aislado y sin instalaciones previas al comenzar las comprobaciones.

## README

La ejecución inicial de `npm run check` en ese clon se detuvo en lint por hallazgos que luego se corrigieron en P035.1; no se repitió `check` en el clon limpio tras esas correcciones. Typecheck, tests y build se ejecutaron por separado y pasaron allí; los `check` completos corregidos pasaron en el checkout de trabajo durante P036. Esta limitación no se extiende a la posterior ejecución GREEN de CI.


El README actualizado registra los comandos `lint` y `check`, las versiones mínimas compatibles Node.js `22.18+` o `24.11+`, la ausencia de despliegue y el estado real de M5. La instalación y los comandos se probaron en el clon fresco:

- `npm ci` de API: correcto, 295 paquetes auditados y 0 vulnerabilidades.
- `npm ci` de web: correcto, 265 paquetes auditados y 0 vulnerabilidades.
- Typecheck y build de ambos paquetes: correctos.
- Tests API: 142 aprobados en 9 archivos.
- Tests web: 100 aprobados en 8 archivos.
- `npm run check` de ambos paquetes: ejecutado; se detiene en lint por los hallazgos preexistentes descritos en Comprobaciones. Por eso se ejecutaron después typecheck, tests y build individualmente.
- Limitación: ese `npm run check` inicial del clon limpio no se repitió allí después de corregir lint; los resultados corregidos se obtuvieron en el checkout de trabajo durante P036.

No se ejecutó la suite de integración durante la verificación del README. Los comandos ordinarios de prueba no seleccionan los archivos `*.integration.ts` de PostgreSQL.

## OpenAPI

Se conserva el contrato en [OpenAPI](openapi.yaml), versión `0.2.0`, para salud, catálogo y pedidos. `POST /pedidos` documenta los códigos de respuesta existentes y aclara que la autenticación real aún no está integrada. M5 no modifica endpoints ni lógica de negocio.

## PR

Se incorporó el prompt [describir-pr](../.github/prompts/describir-pr.prompt.md), invocable como `/describir-pr`. Solicita revisar diffs staged/unstaged y commits reales, separar lo comprobado de lo pendiente y generar las secciones «Qué cambia», «Por qué», «Cómo probarlo» y «Riesgos y limitaciones». Está configurado en modo consulta y prohíbe editar archivos.

Se utilizó `/describir-pr` al preparar el PR #3. Su primera respuesta indicó que no tenía acceso al diff ni al historial; por ello, no se registra como una descripción satisfactoria ni se le atribuyen conclusiones sobre los cambios. El PR se documenta con sus commits reales y la evidencia de Actions indicada abajo.


## Versión

La versión permanece en `0.2.0` en los manifiestos y lockfiles de API y web. Se conserva la decisión documentada previamente: `0.1.0` era la versión base declarada, sin tags o releases que confirmen una publicación anterior. No se generó tag ni release.

El CHANGELOG separa funcionalidades implementadas, refactorizaciones, seguridad, documentación y casos borde cubiertos por pruebas. La cobertura de un caso borde no se presenta automáticamente como corrección de un error.

## Lint y scripts

Se agregaron `npm run lint` y `npm run check` en ambos paquetes. `check` ejecuta lint, typecheck, tests ordinarios y build en ese orden.

ESLint 10 usa el parser Babel 8 para analizar TypeScript 7 y TSX sin depender de un parser TypeScript cuya versión publicada declara soporte solo hasta TypeScript `<6.1`. En archivos TypeScript se desactivan únicamente las reglas core `no-undef` y `no-unused-vars`, que no interpretan correctamente tipos con este parser; el typecheck se mantiene como gate separado. El frontend suma las reglas recomendadas de React Hooks.

Dependencias de desarrollo añadidas:

- API: `eslint`, `@eslint/js`, `globals`, `@babel/core`, `@babel/eslint-parser` y `@babel/plugin-syntax-typescript`.
- Web: las anteriores, `@babel/plugin-syntax-jsx` y `eslint-plugin-react-hooks`.

No se añadieron dependencias de ejecución ni se cambió la versión del producto.

## Pipeline

El workflow [CI](../.github/workflows/ci.yml) se ejecuta en cada `pull_request` hacia `main`, con `ubuntu-latest` y permiso único `contents: read`. Instala Node.js 26, ejecuta `npm ci` para API y web, y verifica lint, typecheck, tests ordinarios y build en ambos paquetes. No usa secretos, PostgreSQL, migraciones, seeds ni despliegues.


Se consultaron las páginas oficiales de releases antes de fijar las referencias:

- [`actions/checkout` v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1), release en el repositorio oficial.
- [`actions/setup-node` v7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0), release en el repositorio oficial. El runtime de la action y el Node.js 26 del proyecto son compatibles con el runner Ubuntu actual.

Ejecuciones verificadas del workflow en el PR #3:

- [CI inicial](https://github.com/Sonqo-Toconas/feria-andina/actions/runs/48386287975): aprobada.
- [RED](https://github.com/Sonqo-Toconas/feria-andina/actions/runs/48400929150), commit `6b88562`: se cambió intencionalmente en `web/src/carrito/calcularTotal.test.ts` la expectativa de `180` a `181`. Backend: 142 pruebas aprobadas. Frontend: 99 aprobadas y una fallida por la diferencia esperada/recibida (`181`/`180`). Actions terminó con código 1.
- [GREEN](https://github.com/Sonqo-Toconas/feria-andina/actions/runs/48401204177), commit `cef5aaf`: se revirtió la expectativa alterada. Pasaron instalación, lint, typecheck, tests y build de API y web; 242 pruebas ordinarias aprobadas en total.

El experimento RED/GREEN verificó que el workflow detecta la regresión deliberada y vuelve a aprobar al restaurar la prueba. No ejecutó la suite de integración PostgreSQL.

## Comprobaciones

Entorno local: Node.js `v26.2.0`, npm `12.2.3`.

- P035.1 — lint API: aprobado; se resolvieron 6 usos inseguros de lanzamientos en `finally` y 5 errores que perdían el error capturado, sin desactivar reglas globales.
- P035.1 — lint web: aprobado; se eliminó el ajuste síncrono de estado dentro de un efecto y se anexó `cause` a las dos envolturas de errores.
- Ejecución inicial en el clon limpio: `npm run check` se detuvo en lint por los hallazgos corregidos en P035.1; no se presenta como fallo de tests, typecheck o build. Estos gates se ejecutaron aparte y pasaron, como se indica arriba.
- Ejecución corregida en el checkout de trabajo durante P036: `npm run check` de API aprobado; lint y typecheck pasaron, 142 pruebas en 9 archivos pasaron y el build terminó correctamente.
- Ejecución corregida en el checkout de trabajo durante P036: `npm run check` de web aprobado; lint y typecheck pasaron, 100 pruebas en 8 archivos pasaron y el build terminó correctamente.
- Comprobación diagnóstica adicional con `tsc --noUnusedLocals --noUnusedParameters`: web pasó; API detectó cuatro símbolos/imports sin uso (`PoolClient`, `LineaPedidoPersistida`, `ProductoBloqueado` y `ErrorNegocioPedido`). No se añadieron esos flags a los scripts ni se modificó código para corregirlos.
- `npm ci` de API y web en el clon fresco: aprobado; npm informó 0 vulnerabilidades para cada paquete.
- Revisión para PR: `git diff --check` no detectó errores de whitespace. `api/.env` y `api/.env.test` son archivos locales ignorados por Git, no rastreados ni incluidos en el diff; no hay archivos de entorno entre los cambios del PR.

Las correcciones conservaron los rollbacks y liberaciones de clientes PostgreSQL: los errores secundarios se registran o agregan fuera de `finally`, y el error principal conserva prioridad. Las envolturas de errores usan `ErrorOptions.cause` o `AggregateError` con su causa. El catálogo usa una cooperativa derivada válida al cambiar las opciones, evitando `setState` síncrono en el efecto y conservando la selección y consulta observables.

Los manifiestos continúan incluyendo cambios de lint y scripts correspondientes a P035. Los lockfiles tienen cambios de resolución/versionado asociados a esas dependencias de desarrollo; no se añadieron dependencias de ejecución ni se cambió la versión del producto.

El prompt [describir-pr](../.github/prompts/describir-pr.prompt.md) está ubicado en el formato `.github/prompts/*.prompt.md`, reconocido por VS Code 1.149.1. En el listado CLI no apareció una extensión Copilot instalada como extensión separada; no se confirma una integración Copilot externa que la CLI no exponga. Su primera respuesta careció de acceso al diff y al historial, por lo que no se considera evidencia ni descripción final.

No se ejecutó la suite de integración PostgreSQL ni se hicieron migraciones o seeds. Durante P036 el desarrollador no proporcionó un resultado real de esa integración, así que permanece pendiente y no se registra como aprobada ni fallida. CI tampoco ejecutó esa suite.

## Integración PostgreSQL pendiente

Solicito al desarrollador configurar manualmente `api/.env.test` en su entorno local para apuntar exclusivamente a la base de pruebas existente `feria_andina_test`. No se leyó, imprimió ni copió ninguna credencial del repositorio principal. No se ejecutó la suite de integración, no se consultaron bases y no se ejecutaron migraciones ni seeds sobre bases existentes.

La integración permanece pendiente hasta que el desarrollador configure ese archivo local y verifique que la base de pruebas existente está preparada. No se propone crear, recrear ni reutilizar otra base.

## Cierre documental

El PR #3 y los resultados de sus tres ejecuciones quedan registrados arriba. La instalación limpia conserva la limitación descrita en la sección README: `npm run check` no se repitió en ese clon tras corregir lint, aunque sus gates restantes se ejecutaron por separado y los checks completos corregidos pasaron en el checkout de trabajo. Las pruebas PostgreSQL siguen pendientes; CI no las ejecuta y no se presentan como aprobadas.

## Criterio: scripts o IA

Se usan scripts para verificaciones repetibles y deterministas: lint, tipos, tests y build. Se usa IA para resumir cambios y ayudar a redactar riesgos o contexto, siempre limitada por el diff y los commits disponibles. La IA no reemplaza resultados de comandos ni convierte supuestos en evidencia.

## Reflexiones personales · 9 de diciembre de 2026

### Aprendizaje sobre documentación

La verificación desde un clon limpio permitió detectar instrucciones incompletas en el README, especialmente la configuración de PostgreSQL y las migraciones necesarias.

### Aprendizaje sobre CI

El pipeline permitió comprobar que un cambio incorrecto en una prueba impide continuar con la compilación. Al revertirlo, todas las verificaciones volvieron a aprobar.

### Cuándo utilizar scripts y cuándo utilizar IA

Utilizaría scripts para comprobaciones repetibles, como lint, tests y compilación. Reservaría la IA para redactar documentación, analizar cambios y explicar riesgos, verificando siempre sus resultados.

## Verificación final P038

Se han completado los ajustes documentales requeridos por P038. Se conservan las tres evidencias reales de GitHub Actions del PR #3: ejecución inicial aprobada, RED y GREEN. Los enlaces y el contenido mantienen coherencia con los resultados verificados. La versión documentada permanece en `0.2.0`. No se presentan como aprobadas las pruebas de integración PostgreSQL pendientes ni se inventan comprobaciones adicionales.