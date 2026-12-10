# Impacto y estimaciones — Módulo 6

Esta matriz registra trabajo que está implementado en el repositorio. Los tamaños M/L son estimaciones relativas que ya figuraban en el [plan](plan.md), no horas. No se proporcionaron tiempos reales de trabajo; quedan pendientes. Los resultados de pruebas son duración/verificación técnica, no estimaciones del esfuerzo humano.

| Tarea realizada | Estimación relativa documentada | Tiempo real de trabajo | Errores y retrabajo con evidencia |
|---|---:|---|---|
| US01 — Login, sesión expirable, restauración de identidad y cierre de sesión. | M | Pendiente de dato del desarrollador. | No hay un registro suficiente para cuantificar errores o retrabajos de esta tarea. |
| US02 — Alta, consulta, actualización y baja lógica de productos propios. | L | Pendiente de dato del desarrollador. | No hay un registro suficiente para cuantificar errores o retrabajos de esta tarea. |
| US03 — Carrito frontend y confirmación transaccional con control de stock. | L | Pendiente de dato del desarrollador. | No hay un registro suficiente para cuantificar errores o retrabajos de esta tarea. |
| US04 — Historial, detalle y transición de pedidos `recibido → preparado → entregado`. | M | Pendiente de dato del desarrollador. | Incidencia documentada en P041: al pasar a `preparado`, estado y `preparado_en` debían persistirse juntos para satisfacer `pedidos_fechas_estado_coherentes_ck`. La corrección los actualiza en una sentencia y añade una regresión de integración PostgreSQL. No se conserva duración ni número de intentos. |
| US05 — Resumen de ventas entregadas por producto y mes. | M | Pendiente de dato del desarrollador. | No hay un registro suficiente para cuantificar errores o retrabajos de esta tarea. |
| US06 — Interfaz para el recorrido de comprador y cooperativa. | M | Pendiente de dato del desarrollador. | La demo se grabó, según confirmación del desarrollador. No se proporcionó un registro de incidencias visuales, revisiones humanas ni retrabajos. |

## Verificación final

El 10/12/2026 se reportaron 161 pruebas backend en 15 archivos, 109 frontend en 10 archivos y 33 de integración PostgreSQL en 2 archivos: 303 aprobadas. Lint, typecheck y build finalizaron con código 0; `git diff --check` no informó errores. El [registro M6](bitacora-m6.md) conserva el detalle. No se extrapolan estos resultados a tiempos personales ni a preparación para producción.

Pendientes para completar el análisis de esfuerzo: estimaciones en horas, tiempos reales por tarea, cantidad de intentos de corrección fuera de P041 y revisiones humanas, si las hubo. No se inventan issues ni identificadores.