# Registro de progreso

## Estudio conversacional · 23 de diciembre de 2026

El flujo principal utiliza el proveedor seleccionado desde la primera pregunta. La migración 0006 guarda el estudio en SQLite y respeta los proyectos existentes. Se han verificado reintentos, delegación, rectificaciones, revisión semántica y entrega privada. El [plan](../PLAN.md) y las [pruebas](../TESTING.md) recogen las limitaciones. Para retomar, completar la prueba de uso y la comparación independiente del hito 6. La fase de investigación sigue aplazada.

## Prueba de conexión y catálogo en Ajustes

Probar conexión consulta el catálogo con el borrador o la clave guardada y muestra el resultado junto al botón. La clave nueva solo se guarda al confirmar el perfil. El catálogo Gemini incluye los modelos de generación y recorre todas las páginas. En proveedores compatibles, la lista refleja los modelos anunciados por su endpoint. La prueba comprueba acceso al catálogo, sin inferencia.

## Reanudación y diagnóstico de Opus 5.6

El flujo de estudio omite el parámetro de límite de salida al llamar a Opus 5.6 mediante ApiMart. Se aplican los límites del proveedor. Los intentos fallidos registran el código y, cuando están disponibles, el estado HTTP, el motivo de finalización, el límite de salida y el consumo. Se excluyen cuerpos de error y textos de respuesta. Una simulación reproduce el truncamiento de ApiMart y verifica que se retoma la arquitectura conservando la entrevista. No se hicieron llamadas de pago.

La traza del proyecto de prueba mostró un corte de ApiMart a 8 192 tokens sin límite enviado por MasterPilot. Al retomar una operación que terminó por truncamiento, el estudio solicita una respuesta más compacta para el mismo esquema, con todos los requisitos obligatorios. La simulación comprueba este cambio y la conservación de la entrevista. No se repitió la llamada real.

Un segundo intento volvió a cortarse a 8 192 tokens con la instrucción de brevedad. Para Opus 5.6 en ApiMart, la especificación y la implementación se generan en tres secciones cada una. Se guarda cada resultado validado antes de solicitar el siguiente. La revisión recibe el encargo ensamblado y sigue siendo obligatoria para aprobar. Una prueba simula el truncamiento de una sección intermedia, comprueba la reanudación desde esa sección y aprueba el paquete completo.

La arquitectura terminó por secciones, pero el endpoint compatible volvió a truncar los requisitos a 8 192 tokens. El flujo de estudio con Opus 5.6 usa ahora la API de mensajes de Claude en ApiMart. Este endpoint exige que se envíe max_tokens, por lo que se solicita el máximo publicado por Anthropic, 128 000 tokens. Se conserva el borrador por secciones. Una prueba simula una respuesta de más de 8 192 tokens facturados y el manejo del motivo de parada nativo, sin llamadas de pago.

## Arranque local y validación del plan

El arranque conjunto espera a que la API responda después de abrir SQLite. Se comprobó en frío el orden de arranque y el acceso a la API mediante el proxy de Vite. La generación por secciones registra rutas de campos inválidos y comprueba la cobertura y referencias antes de ensamblar. Los criterios de aceptación conservan el texto detallado que devuelve el proveedor. Las pruebas simuladas cubren la recuperación de un hito inválido conservando las secciones previas.

Con la autorización del propietario, se completaron las secciones del encargo real hasta la revisión. ApiMart devolvió HTTP 402 al reintentar la revisión. La aplicación conserva el paquete candidato y distingue este rechazo de una caída de red. La aprobación queda pendiente.

## Límites de generación local

El estudio envía el historial completo y no fija un máximo de salida para Gemini ni para Chat Completions. Claude Messages requiere ese parámetro y utiliza el máximo publicado o devuelto por el proveedor. Las llamadas del estudio pueden continuar más allá del tiempo de espera anterior y cada intento activo renueva su reserva de sesión. El recorrido avanza hasta completar las secciones o recibir un fallo, y el usuario puede pedir otra corrección manual si la revisión detecta bloqueos. Siguen vigentes las cuotas y las restricciones del proveedor, la confirmación de uso de créditos y la validación del encargo.

## Historial del prototipo

El plan anterior corresponde a la revisión local del 22-12-2026. El plan público anterior queda archivado en docs/plan-publico-2026-12-22.md. Repositorio GitHub privado.

| Hito | Estado | Evidencia y pendientes |
|---|---|---|
| Sprint 0 | Aceptado localmente | Monorepo, SQLite, migraciones, CI, pruebas y contexto versionado. |
| Sprint 1 | Recorrido inicial comprobado | Gemini gratuito ejecutado en ES y EN; perfiles protegidos, reintentos, métricas, validación; medir consumo y calidad en mas casos. |
| Sprint 2 | En progreso | Proyectos locales con creación, renombrado, duplicación, archivo, borrado; conexiones IA/GitHub, tema y preferencias. Resta refinamiento e interfaz completamente bilingue. |
| Sprint 3/4 | Primer recorrido funcional | Extracción, preguntas, conflictos, aclaraciones, tareas y pruebas con referencias. Resta memoria completa, grafo persistente, prioridades y edición avanzada. |
| Sprint 5 | Pendiente | Bocetos navegables controlados. |
| Sprint 6 | Inicial | Arquitectura generada y justificada; resta biblioteca de patrones y validación profunda. |
| Sprint 7 | Pendiente | Catálogo de agentes y predicciones. |
| Sprint 8 | Primer recorrido funcional | Aprobación inmutable, ZIP, prompt y creación privada con GitHub API. Escritura externa validada simulada. Resta entrega integral y prueba real por acción del operador. |
| Sprint 9-12 | Pendientes | Observación, evaluación, aprendizaje, investigación y version local reproducible. |
| Fase 13 | Pendiente | Selección de tres casos y 12 ejecuciones reales. |
| Fase 14 | Pendiente | Informe y análisis a partir de resultados reales. |

## Evidencia de IA real gratuita

Fecha: 22-12-2026. Perfil Gemini 3.5 Flash-Lite, clave gratuita. Dos casos ficticios, registrados como sintéticos; excluidos de ensayos reales.

- Español, reservas de mesas: detectó una contradicción y se detuvo. Tras aclarar la aceptación expresa, generó cuatro requisitos, cuatro tareas y cuatro pruebas, cero conflictos y preguntas pendientes. Se aprobó una version y se recuperaron nueve archivos de entrega por API local.
- Inglés, gestión de almacén: se reanudó tras un fallo temporal, cinco requisitos, cinco tareas y cinco pruebas, tres preguntas pendientes. Se verificó el bloqueo de la aprobación. Tras una aclaración del investigador con decisiones ficticias de autenticación, auditoría y alojamiento local, conservó cinco requisitos, generó cinco tareas y cinco pruebas, sin preguntas ni conflictos pendientes, y permitió aprobar la nueva versión.
- Memoria: las aclaraciones se almacenan aparte del contexto inicial, con fecha y descubrimiento anterior. Las peticiones al modelo mantienen el historial de respuestas y el descubrimiento previo más reciente. Se comprueba que una idea con contexto del máximo tamaño admite rectificaciones.
- Se registran tokens y latencia reportados por el proveedor por cada paso. No hay suficientes casos para estimar calidad o capacidad general.
- ApiMart: consulta autenticada de catálogo (250 modelos); no se realizó inferencia con credito.
- GitHub: sesión CLI local conectada y usuario comprobado. Creacion privada, árbol, commit e idempotencia probados con respuestas simuladas; no se creó un repositorio externo de prueba.

## Costes y almacenamiento

Los servicios Cloudflare fueron retirados de la ruta activa al cambiar el alcance. SQLite, secretos cifrados y mediciones quedan en el ordenador. Solo se llama a proveedores con credito mediante confirmación explicita en la interfaz. Ningún secreto se incluye en el repositorio ni en las entregas. Impeccable y Frontend Design siguen disponibles a nivel de repositorio.
