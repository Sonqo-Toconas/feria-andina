---
description: Genera una descripción de PR basada en cambios y commits reales.
mode: ask
---

Analiza el estado actual del repositorio y prepara una descripción de pull request usando únicamente evidencia disponible en el diff y en los commits reales.

Antes de redactar, revisa el estado de Git, los cambios staged y unstaged, el diff respecto de la rama base `main` si está disponible y los commits del rango de la PR. Distingue claramente cambios locales sin commit de cambios ya confirmados. Si la rama base o el rango no se puede determinar, indícalo y no supongas contenido.

Devuelve exactamente estas secciones:

## Qué cambia
Resume los cambios observables, sin atribuir funcionalidad que no aparezca en el diff o commits.

## Por qué
Explica el propósito deducible de los cambios; marca como supuesto cualquier motivación que no esté documentada.

## Cómo probarlo
Incluye solo comandos y resultados que estén respaldados por la configuración o por ejecuciones reales visibles. Separa lo ejecutado de lo pendiente y no inventes resultados.

## Riesgos y limitaciones
Señala riesgos, requisitos previos, funcionalidades pendientes y verificaciones no realizadas que surjan de la evidencia.

No inventes cambios, motivaciones, resultados ni enlaces. No edites, crees ni modifiques archivos; limita la respuesta a la descripción solicitada.