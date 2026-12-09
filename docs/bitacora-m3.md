# Bitácora M3 · Catálogo de Feria Andina

- Proyecto: Feria Andina.
- Curso: AI Developer Accelerator & Professional Skills — Alkemy.
- Rama documentada: `m3/catalogo`.
- Fecha de las verificaciones: 9 de diciembre de 2026.
- Estado: implementación revisada y documentada; validación académica pendiente de revisión del responsable del proyecto.

## Herramienta usada

**GitHub Copilot Chat en modo agente** se utilizó como herramienta de implementación. **ChatGPT** se utilizó como apoyo para la planificación y la revisión técnica. La metodología combinó requisitos definidos antes de editar, implementación asistida, revisión humana y técnica, auditoría del código, corrección de propuestas incompletas, ejecución de pruebas y separación de commits.

Las propuestas de ambas herramientas se distinguen de las decisiones finales, que permanecen bajo responsabilidad del desarrollador. Copilot pudo preparar cambios, identificar casos de prueba y aplicar correcciones; ChatGPT apoyó la planificación y revisión técnica. Cada propuesta se contrastó con el alcance, la arquitectura, el código existente y las verificaciones disponibles.

El proceso también incluyó:

- Revisión de los documentos de contexto y del historial de Git.
- Fragmentación de cambios por responsabilidad y de commits por funcionalidad.
- Auditoría posterior de archivos, pruebas, dependencias y estructura.
- Corrección de resultados parciales antes de considerar una solución terminada.
- Ejecución registrada de suites ordinarias, integración real y compilaciones.
- Restauración reversible de cambios temporales utilizados para comprobar pruebas.

No se registran modelos concretos de IA, métricas de productividad ni tiempos de ahorro porque no forman parte de una evidencia verificable en el repositorio.

## Decisiones sobre el código de la IA

### 1. Separación de Express y servidor

- Decisión: aceptar.
- Por qué: separar `app.ts` de `server.ts` permite construir Express con dependencias explícitas. Supertest permite comprobar Express sin iniciar manualmente el servidor de producción, abrir un puerto ni iniciar PostgreSQL.
- Qué cambié: se aceptó la separación entre construcción de la aplicación, apertura del puerto y conexión a PostgreSQL, tal como quedan implementadas en `api/src/app.ts` y `api/src/server.ts`.

Prompt relacionado: P007.

### 2. Manejo seguro de errores

- Decisión: ajustar.
- Por qué: una propuesta inicial no cubría con suficiente precisión JSON inválido, cuerpos excesivos y fallos internos de forma segura.
- Qué cambié: se reforzaron respuestas `400`, `413` y `500`, con mensajes controlados que no exponen credenciales ni detalles internos. Las pruebas HTTP correspondientes quedaron en `api/tests/app.test.ts` y `api/tests/productos.test.ts`.

Prompt relacionado: P007.1.

### 3. Repositorio de productos

- Decisión: aceptar.
- Por qué: el acceso a datos debe validar parámetros y construir SQL seguro sin mezclar HTTP con PostgreSQL.
- Qué cambié: se conservaron consultas parametrizadas, selección explícita de columnas, filtro por cooperativa y estado activo, orden ascendente y paginación en `api/src/repositorios/productos.repositorio.ts`. `api/src/servicios/productos.servicio.ts` convierte el `NUMERIC` recibido como texto a `number` para el DTO de visualización.

Prompt relacionado: P008.

### 4. Cobertura del backend

- Decisión: ajustar.
- Por qué: probar solamente respuestas correctas no comprobaba los límites ni la construcción real de las consultas.
- Qué cambié: se ampliaron las pruebas de parámetros inválidos, SQL, argumentos separados y comportamiento del servicio. La suite ordinaria alcanzó 59 pruebas en `api/tests/`; las pruebas de integración real están separadas.

Prompt relacionado: P008.1.

### 5. Exclusión de productos inactivos

- Decisión: ajustar.
- Por qué: la comprobación externa original usaba `every` sobre los nombres de productos inactivos y podía aprobar si solo una aparición incorrecta era detectada, según cuál evaluara la lista.
- Qué cambié: se sustituyó por `some`, que detecta la aparición de cualquiera de los productos inactivos. También se reforzaron DTO, unicidad, orden de IDs y cuerpos exactos de errores HTTP en las pruebas de integración de `api/tests/integracion/productos.integration.ts`.

Prompt relacionado: P009.1.

### 6. Estructura de Redux

- Decisión: descartar la estructura redundante y conservar el contenido útil.
- Por qué: se detectaron carpetas paralelas `web/app/` y `web/catalogo/` fuera de `web/src/`.
- Qué cambié: se retiraron cuatro archivos paralelos vacíos y una prueba adicional fuera de la estructura correcta. La prueba útil de `web/app/store.test.ts` se integró en `web/src/app/store.test.ts`. Se conservaron las 26 pruebas existentes y la cantidad de archivos de prueba pasó de cinco a cuatro para esa revisión.

Prompt relacionado: P011.1.

### 7. Protección frente a solicitudes simultáneas

- Decisión: aceptar.
- Por qué: respuestas antiguas pueden llegar después de cambiar de cooperativa o página y sobrescribir la selección vigente.
- Qué cambié: se conserva `solicitudActivaId` y la comparación con `action.meta.requestId` en `web/src/catalogo/catalogoSlice.ts`. También se utiliza `AbortSignal` para cancelar solicitudes mediante el thunk y el efecto del componente.

Prompt relacionado: P012.

### 8. Pruebas del catálogo asíncrono

- Decisión: ajustar.
- Por qué: una implementación inicial tenía 47 pruebas frontend, pero no cubría todas las concurrencias ni algunos casos de recuperación y validación HTTP solicitados; además faltaba documentación suficiente.
- Qué cambié: se incorporaron promesas controladas, restauración de mocks mediante `afterEach` y los casos de concurrencia y recuperación faltantes. El resultado revisado alcanzó 70 pruebas frontend.

Prompt relacionado: P012.1.

### 9. TarjetaProducto

- Decisión: aceptar.
- Por qué: el stock y el precio tienen reglas visuales independientes y deben expresarse mediante un componente presentacional tipado.
- Qué cambié: se implementó `web/src/catalogo/componentes/TarjetaProducto.tsx` con props tipadas, formato monetario ARS mediante `Intl.NumberFormat`, CSS Modules y disponibilidad explícita. Con stock cero muestra `Sin stock` y omite el precio. Se agregaron diez pruebas en `TarjetaProducto.test.tsx`, llevando el frontend a 80 pruebas.

Prompt relacionado: P013.

### 10. Dependencias del efecto de Catalogo

- Decisión: ajustar.
- Por qué: depender del objeto `cooperativaSeleccionada` provocaba nuevas solicitudes cuando las props recreaban objetos con los mismos IDs.
- Qué cambié: se sustituyó la dependencia por el identificador y se agregó una prueba con `rerender` en `web/src/catalogo/componentes/Catalogo.test.tsx`. También se corrigieron regiones accesibles redundantes, la separación visual del título y el estado inicial de carga. El frontend alcanzó 100 pruebas.

Prompt relacionado: P014.1.

## Prueba de los tests

### Prueba de código roto deliberadamente

Como comprobación de la eficacia de las pruebas se modificó temporalmente `web/src/catalogo/componentes/TarjetaProducto.tsx`:

- Original: `{tieneStock && (`.
- Modificado: `{true && (`.

La regla vulnerada fue que los productos sin stock no deben mostrar el precio.

Los resultados reales quedaron registrados en [evidencias/m3/prueba-codigo-roto.txt](evidencias/m3/prueba-codigo-roto.txt):

| Estado | Resultado |
|---|---|
| Código original | 10 pruebas aprobadas, salida `0` |
| Código roto | 8 aprobadas y 2 fallidas, salida `1` |
| Código restaurado | 10 aprobadas, salida `0` |
| Suite completa restaurada | 100 pruebas aprobadas, salida `0` |
| TypeScript | Correcto |
| Build | Correcto |

Las dos pruebas fallidas fueron:

1. `no muestra el precio cuando no hay stock`.
2. `actualiza la disponibilidad y oculta el precio al recibir stock cero`.

Ambas detectaron la aparición indebida del precio de `$ 48.500,00`.

El hash SHA-256 original y restaurado fue:

```text
55633F7696EBDB74D342D639A2B78136F5523AECF3B3B9E6B3E3A89E4CD67407
```

El archivo se restauró byte por byte mediante PowerShell. La verificación confirmó que el archivo original y el restaurado eran idénticos. No se realizó ningún commit de la modificación incorrecta.

### Resultados técnicos registrados

Backend:

- 59 pruebas ordinarias en 3 archivos, sin dependencias reales de PostgreSQL.
- 10 pruebas de integración en 1 archivo, ejecutadas contra PostgreSQL real.
- Las pruebas ordinarias y la integración son resultados distintos: las primeras usan dobles y Supertest en memoria; las segundas utilizan el repositorio real y PostgreSQL.

Frontend:

- 100 pruebas en 8 archivos.
- Las pruebas frontend utilizan Vitest, Testing Library y mocks de `fetch` para no realizar solicitudes HTTP reales.

Verificación completa de M3.14:

- 169 pruebas aprobadas en 12 archivos.
- 59 backend ordinarias + 10 integración backend + 100 frontend.
- TypeScript correcto y build correcto.

La interfaz fue visualizada en el navegador y mostró 20 productos de Puna Clara, precios en ARS y productos agotados. Esta observación no confirma que hayan sido ejecutadas todas las pruebas manuales posibles de navegación, dispositivos móviles y recuperación de conexión.

## Lo que sumaría al AGENTS.md

Las siguientes reglas se presentan como propuestas para futuras incorporaciones. No fueron incorporadas a `AGENTS.md` durante esta etapa:

- Mantener todo el código frontend y sus pruebas dentro de `web/src/`.
- Revisar archivos inesperados, vacíos o fuera de la estructura antes de aceptar cambios de IA.
- Restaurar mocks globales mediante `afterEach` y limpiar el DOM entre pruebas frontend.
- Probar operaciones asíncronas con promesas controladas en lugar de temporizadores arbitrarios.
- No considerar una suite aprobada como evidencia suficiente de que todos los requisitos fueron implementados.
- Verificar el comportamiento de las pruebas mediante una modificación temporal y reversible cuando la regla lo justifique.
- Distinguir explícitamente pruebas unitarias, HTTP simuladas e integración real con PostgreSQL.
- Registrar resultados históricos sin presentarlos como ejecuciones repetidas en el momento de documentar.

## Historial de implementación

Los seis commits fueron verificados mediante `git log`:

| Hash | Asunto |
|---|---|
| `597ef9ce86ffb2a944e2e88c368c8b5a6e0a4f0b` | `feat: add PostgreSQL catalog schema and demo data` |
| `59e9c89f747fad8039964e94543b74f4865c77e4` | `chore: configure M3 development environment and backend` |
| `51697487067b0cfa0020162359dcccd7bd25724a` | `feat: implement products catalog API with PostgreSQL integration tests` |
| `c0a6f3d90700f1c8d8b51869ef1335779152045c` | `feat: configure React and Vite frontend infrastructure` |
| `a0ece43747984345efcf1e84112c05d9ecbd3384` | `feat: implement Redux catalog state and asynchronous product loading` |
| `06a8fd2c484bbaf99092d57968b7ec3720c5752b` | `feat: implement responsive product catalog interface` |

## Límites y pendientes

- La configuración de cooperativas usada por la interfaz es temporal y estática; no constituye una funcionalidad definitiva.
- La autenticación, administración de productos y pedidos siguen pendientes.
- No se implementaron caché, reintentos automáticos ni persistencia del catálogo.
- La verificación manual completa en navegador, dispositivos móviles y recuperación de conexión permanece pendiente.
- Los datos de integración dependen de PostgreSQL local, `api/.env.test` válido y el seed previamente aplicado.

## Referencias

- [README del proyecto](../README.md)
- [Arquitectura](architecture.md)
- [Backend](backend.md)
- [API de productos](api-productos.md)
- [Base de datos](base-datos.md)
- [Frontend](frontend.md)
- [Catálogo Redux](catalogo-redux.md)
- [Biblioteca de prompts](prompts.md)
- [Bitácora general](bitacora.md)
- [Bitácora M2](bitacora-m2.md)
