# Comparativa M1 · calcularTotal

## 1. Información general

- Proyecto: Feria Andina.
- Curso: AI Developer Accelerator & Professional Skills.
- Institución: Alkemy.
- Módulo: Developer Productivity con IA.
- Autor: Luciano Tupaq Sonqo Toconas.
- Fecha: 08/12/2026.

## 2. Objetivo

Comparar GitHub Copilot y Cursor mediante la implementación
de una misma funcionalidad, utilizando condiciones iniciales
equivalentes, criterios objetivos y una revisión crítica
del código generado.

La funcionalidad seleccionada consiste en calcular el importe
total de un carrito de compras, considerando cantidades,
precios, descuentos opcionales y redondeo decimal.

## 3. Herramientas utilizadas

| Característica | GitHub Copilot | Cursor |
|---|---|---|
| Entorno | Visual Studio Code | Cursor |
| Modo | Agent local | Agent local |
| Modelo | Selección automática, GPT-6 Lu… | Grok 4.6 Medium |
| Rama | m1/copilot | m1/cursor |
| Commit inicial | 56f7ed8 | 56f7ed8 |

El nombre completo del modelo de Copilot no pudo verificarse
porque aparecía truncado en la interfaz.

## 4. Metodología

Para garantizar condiciones de comparación equivalentes:

- Se utilizó el mismo repositorio.
- Ambas ramas partieron del commit 56f7ed8.
- Se utilizaron las mismas dependencias.
- Se proporcionó exactamente el mismo prompt.
- Se iniciaron conversaciones independientes.
- Se utilizaron los archivos de instrucciones del proyecto.
- No se realizaron correcciones manuales iniciales.
- Se conservaron las implementaciones originales.
- Se ejecutaron pruebas independientes idénticas.

### Entorno técnico

- Sistema operativo: Windows 11.
- Node.js: v26.2.0.
- npm: 12.2.3.
- TypeScript: 7.0.2.
- Vitest: 5.1.2.
- Git: 2.56.0.
- Visual Studio Code: 1.149.0.

## 5. Prompt utilizado

> Creá la función calcularTotal(items) en
> web/src/carrito/calcularTotal.ts.
>
> Cada item tiene { precio: number; cantidad: number;
> descuento?: number }, donde descuento va de 0 a 1.
>
> Devolvé el total redondeado a 2 decimales.
>
> Si alguna cantidad es negativa, lanzá un Error con
> el mensaje "Cantidad inválida".
>
> Agregá tests con Vitest para: carrito vacío, un producto
> con descuento y cantidad negativa.

## 6. Resultados obtenidos

| Criterio | Copilot | Cursor |
|---|---:|---:|
| Tiempo informado por el agente | 33 s | 24 s |
| Prompts utilizados | 1 | 1 |
| Archivos generados | 2 | 2 |
| Líneas incorporadas | 39 | 42 |
| Tests originales aprobados | 3/3 | 3/3 |
| Tests independientes aprobados | 12/13 | 12/13 |
| Total de tests aprobados | 15/16 | 15/16 |
| Porcentaje de aprobación | 93,75 % | 93,75 % |
| Errores de TypeScript | 0 | 0 |
| Correcciones humanas iniciales | 0 | 0 |
| Dependencias adicionales | 0 | 0 |

### 6.1. Tiempo de implementación

Cursor registró un tiempo de 24 segundos, mientras que
Copilot informó 33 segundos.

En esta ejecución, Cursor necesitó aproximadamente un
27,3 % menos de tiempo.

Este resultado corresponde a una única prueba y no permite
afirmar que una herramienta sea siempre más rápida.

### 6.2. Fidelidad a las instrucciones

Ambas herramientas respetaron las principales convenciones
observables de AGENTS.md:

- TypeScript estricto.
- Nombres descriptivos en español.
- Uso de camelCase y PascalCase.
- Ausencia de any.
- Separación de la lógica de negocio.
- Incorporación de pruebas automatizadas.
- Ausencia de dependencias innecesarias.
- Modificaciones limitadas a la tarea solicitada.

No se observaron contradicciones relevantes con las
instrucciones del repositorio.

### 6.3. Calidad del código

Copilot utilizó una interfaz ItemCarrito y una solución
basada en some() y reduce().

Cursor utilizó un tipo ItemCarrito y una estructura
iterativa mediante for...of.

Ambas implementaciones presentan una complejidad temporal
O(n) y una complejidad espacial auxiliar O(1).

Sin embargo, Copilot puede recorrer el arreglo dos veces:
primero para validar las cantidades y luego para calcular
el total.

Cursor realiza ambas operaciones en un único recorrido,
lo que facilita la incorporación de futuras validaciones.

### 6.4. Calidad de las pruebas

Ambas herramientas generaron los tres tests solicitados.

Copilot utilizó un producto con precio 19.99, cantidad 2
y descuento 0.15, esperando un resultado de 33.98.

Cursor utilizó un producto con precio 100, cantidad 2
y descuento 0.1, esperando un resultado de 180.

El caso de Copilot resulta más completo porque comprueba
simultáneamente la aplicación del descuento y el
redondeo decimal.

El caso de Cursor verifica el descuento, pero no permite
detectar una implementación que omita el redondeo.

## 7. Evaluación independiente

Se ejecutó una batería de 13 pruebas adicionales,
idénticas para ambas implementaciones.

| Caso evaluado | Copilot | Cursor |
|---|---|---|
| Carrito vacío | Aprobado | Aprobado |
| Producto sin descuento | Aprobado | Aprobado |
| Descuento parcial | Aprobado | Aprobado |
| Descuento del 100 % | Aprobado | Aprobado |
| Descuento del 0 % | Aprobado | Aprobado |
| Cantidad cero | Aprobado | Aprobado |
| Cantidad negativa | Aprobado | Aprobado |
| Cantidad negativa entre varios productos | Aprobado | Aprobado |
| Múltiples productos | Aprobado | Aprobado |
| Redondeo decimal | Aprobado | Aprobado |
| Precisión de punto flotante | Aprobado | Aprobado |
| Redondeo después de sumar | Aprobado | Aprobado |
| Redondeo monetario de 1.005 | Fallido | Fallido |

Ambas herramientas aprobaron 12 de las 13 pruebas
independientes.

## 8. Revisión crítica

### 8.1. Problema identificado

Las dos implementaciones utilizaron:

```typescript
return Math.round(total * 100) / 100;
```

Esta operación puede producir resultados incorrectos
debido a la representación binaria de los números
decimales en JavaScript.

Por ejemplo:

```javascript
Math.round(1.005 * 100) / 100;
// Resultado: 1
// Resultado monetario esperado: 1.01
```

El problema no fue detectado por los tests originales
de ninguno de los asistentes.

### 8.2. Selección de la implementación

Se seleccionó la implementación de Cursor como base
para la rama principal.

La decisión se fundamentó en:

- Su estructura iterativa y facilidad de mantenimiento.
- La validación y acumulación en un único recorrido.
- El cumplimiento de los requisitos principales.
- Su menor tiempo de generación en esta prueba.

También se incorporó el caso de redondeo decimal
utilizado por Copilot en las pruebas independientes.

### 8.3. Corrección aplicada

Con asistencia de ChatGPT y supervisión humana,
se incorporó una tolerancia proporcional al total:

```typescript
const tolerancia =
  Number.EPSILON * Math.max(1, Math.abs(total));

return Math.round((total + tolerancia) * 100) / 100;
```

Esta modificación compensa pequeños errores de
representación decimal en los casos evaluados.

La corrección no requirió instalar nuevas dependencias.

Además, se agregaron dos pruebas de regresión:

- Redondeo monetario de 10.075 a 10.08.
- Redondeo de 1.0049 a 1.

### 8.4. Resultado de la versión revisada

| Verificación | Resultado |
|---|---|
| Tests originales | 3/3 |
| Tests independientes y de regresión | 15/15 |
| Total de tests | 18/18 |
| Porcentaje de aprobación | 100 % |
| Errores de TypeScript | 0 |
| Duración de Vitest | 207 ms |

Los resultados fueron verificados localmente mediante
npm test y npm run typecheck.

### 8.5. Casos borde pendientes

Se identificaron otros casos que podrían requerir
validaciones adicionales:

- Precios negativos.
- Descuentos inferiores a 0 o superiores a 1.
- Valores NaN.
- Valores infinitos.
- Importes excesivamente grandes.
- Cantidades fraccionarias según las reglas del negocio.
- Precisión decimal en operaciones monetarias complejas.

Estas situaciones no fueron incorporadas en esta etapa
porque requieren definir reglas de negocio adicionales.

La tolerancia aplicada mejora los casos evaluados,
pero no garantiza una aritmética decimal exacta para
todas las operaciones financieras.

## 9. Seguridad, privacidad y control de versiones

Se configuró .gitignore para excluir dependencias,
variables de entorno, credenciales, archivos temporales
y otros recursos innecesarios.

También se crearon:

- AGENTS.md.
- .github/copilot-instructions.md.

Estos archivos establecen convenciones de desarrollo,
restricciones para los asistentes, criterios de calidad
y normas de privacidad.

Las implementaciones originales se conservaron en ramas
independientes y se utilizaron commits descriptivos.

No se incorporaron credenciales ni claves de API al
código del repositorio.

## 10. Evidencias

- [Repositorio Feria Andina](https://github.com/Sonqo-Toconas/feria-andina)
- [Commit inicial](https://github.com/Sonqo-Toconas/feria-andina/commit/56f7ed8)
- [Implementación original de Copilot](https://github.com/Sonqo-Toconas/feria-andina/commit/3dfa2af)
- [Implementación original de Cursor](https://github.com/Sonqo-Toconas/feria-andina/commit/4ebd616)
- [Versión revisada](https://github.com/Sonqo-Toconas/feria-andina/tree/main)
- [Instrucciones generales](../AGENTS.md)
- [Instrucciones de Copilot](../.github/copilot-instructions.md)
- [Pruebas independientes y de regresión](../web/src/carrito/calcularTotal.comparativa.test.ts)

## 11. Limitaciones de la comparación

Las herramientas utilizaron modelos diferentes, por lo
que las diferencias observadas no pueden atribuirse
exclusivamente al editor o asistente.

Además, los tiempos fueron informados por cada agente
y podrían utilizar métodos de medición diferentes.

La evaluación se realizó sobre una única funcionalidad
y no constituye una prueba general de rendimiento.

## 12. Para qué tarea usaría cada herramienta

### GitHub Copilot

Utilizaría Copilot para tareas de desarrollo cotidiano
dentro de Visual Studio Code, implementación de funciones,
generación de pruebas unitarias y modificaciones acotadas.

En esta experiencia se destacó por generar una prueba
que verificaba tanto el descuento como el redondeo decimal.

### Cursor

Utilizaría Cursor para implementar funcionalidades,
realizar refactorizaciones y efectuar modificaciones
que requieran analizar varios archivos del proyecto.

En esta experiencia generó una implementación iterativa
fácil de mantener y obtuvo un menor tiempo de generación.

### Criterio de selección

La elección de una herramienta dependerá de la complejidad
de la tarea, la calidad de los resultados y las posibilidades
de integración con el entorno de desarrollo.

Estas preferencias se basan en la experiencia realizada
y no representan una superioridad general de una
herramienta sobre la otra.

## 13. Conclusión

GitHub Copilot y Cursor demostraron ser herramientas
capaces de generar una implementación funcional a
partir de instrucciones claras y acotadas.

Cursor presentó un menor tiempo de generación y una
estructura de código que se consideró conveniente
para continuar el desarrollo.

Copilot se destacó por generar un caso de prueba
que también verificaba el redondeo decimal.

Sin embargo, ambas herramientas presentaron la misma
limitación de precisión monetaria, detectada únicamente
mediante pruebas independientes.

La revisión posterior permitió corregir el problema
y obtener una versión que aprobó las 18 pruebas.

La experiencia demuestra que el valor de los asistentes
de inteligencia artificial no depende únicamente de
su capacidad para generar código, sino también de la
calidad de las instrucciones, la evaluación crítica,
las pruebas automatizadas y la supervisión humana.

La responsabilidad sobre las decisiones técnicas y
la aceptación del código corresponde al desarrollador.