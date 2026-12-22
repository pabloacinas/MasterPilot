# MasterPilot — Plan experimental local

Revisión de alcance acordada el 22-12-2026. El propietario utilizará MasterPilot como herramienta experimental privada en su ordenador. El [plan integral anterior](docs/plan-publico-2026-12-22.md) conserva los criterios funcionales y experimentales que siguen vigentes; las condiciones de servicio público se sustituyen por las decisiones siguientes.

| Aspecto | Decisión vigente |
|---|---|
| Ejecución | Aplicación web local, sin lanzamiento público |
| Operador | Único investigador, Pablo |
| Código y datos | Repositorio GitHub privado y almacenamiento local |
| IA | Proveedores compatibles con claves introducidas desde la aplicación: Gemini, OpenAI compatible (incluido ApiMart) y otros adaptadores |
| Coste | Priorizar cuota gratuita; uso de créditos existentes únicamente autorizado por el usuario |
| GitHub | Conexión interactiva con credenciales locales, crear repositorios privados mediante acción explícita; observación autorizada separada |
| Arquitectura | Mantener React, Vite, TypeScript, Tailwind, Hono, Drizzle, Zod, Vitest, Playwright, Python/Pydantic/pytest; Node local y SQLite sustituyen los servicios Cloudflare |
| Autenticación | Sin registro abierto ni OAuth Google/GitHub para entrar a MasterPilot. Conexión GitHub y proveedores desde ajustes. |
| Idiomas | Español e inglés |
| Investigación | Conserva los 12 ensayos, evaluación y aprendizaje con aprobación humana |

## Secuencia de sprints

| Sprint | Alcance adaptado |
|---|---|
| 0 | Fundamentos monorepo, contexto versionado, pruebas y entorno local. Integración continua privada. |
| 1 | Proveedores configurables, claves protegidas, respuesta estructurada, recuperación, prueba real gratuita y métricas. |
| 2 | Espacio personal de proyectos, configuración interactiva IA/GitHub, preferencias, interfaz adaptable y estados de conexión. |
| 3 | Chat inteligente y memoria editable, historia, contradicciones, priorización y rectificaciones. |
| 4 | Especificación común, trazabilidad entre decisiones, requisitos, tareas, pruebas y evidencia. |
| 5 | Bocetos navegables seguros y aprobación explícita. |
| 6 | Arquitectura automática justificada. |
| 7 | Selección de agentes, restricciones, catálogo y estimaciones conservadoras. |
| 8 | Entrega coherente GitHub privado, ZIP y prompt. |
| 9 | Observación pasiva autorizada, Git/CLI y evaluación. |
| 10 | Dataset, entrenamiento local y aprobación/reversión de modelos. |
| 11 | Panel de investigación, seguridad, privacidad, copias y accesibilidad. |
| 12 | Preparación de una versión experimental local reproducible, documentación y prueba completa en el ordenador del investigador. |
| 13 | Tras elegir tres proyectos, 12 ejecuciones reales con Codex/Gemini siguiendo el diseño experimental original. |
| 14 | Informe, análisis y evolución profesional con evidencia real. |

Los criterios funcionales de los sprints 3–11 y fases 13–14 están detallados en el plan integral archivado y se conservan. Se eliminan los criterios de registro abierto, cuenta multiusuario, infraestructura remota, cuotas compartidas, publicación pública y disponibilidad sin ordenador encendido. El progreso real y pendientes se encuentran en docs/PROGRESS.md.

## Checklist de implementación

Estado a 22-12-2026, contrastado con el código y las verificaciones de la versión `77f6f6b`. Una casilla marcada indica que la funcionalidad descrita está implementada, con el alcance indicado. Las casillas pendientes incluyen tanto trabajo por iniciar como funcionalidades parciales que requieren ampliación o validación. Cada sprint se considerará terminado cuando cumpla todos sus criterios de aceptación vigentes.

### Sprint 0 — Fundamentos (completado)

- [x] Repositorio GitHub privado, monorepositorio modular y entorno de desarrollo local.
- [x] React, TypeScript, Vite, Tailwind, Hono, Node.js, SQLite, Drizzle y contratos Zod compartidos.
- [x] Contexto, arquitectura, sistema de diseño, plan y registro de progreso versionados.
- [x] Gestión local de secretos, migraciones de base de datos y configuración de pruebas.
- [x] Vitest, Playwright, pytest e integración continua en GitHub Actions.
- [x] Skills Impeccable y Frontend Design instaladas y obligatorias según AGENTS.md.
- [x] Arranque local, compilación y primera batería de pruebas verificados.

### Sprint 1 — Viabilidad de la inteligencia artificial (funcional, validación pendiente)

- [x] Interfaz común para Gemini nativo, Anthropic nativo y APIs compatibles con OpenAI, incluido ApiMart.
- [x] Configuración interactiva de claves, URL, modelo y facturación. Almacenamiento cifrado de credenciales.
- [x] Consulta de modelos, comprobación de conexión y confirmación de operaciones que pueden consumir créditos.
- [x] Respuestas estructuradas, validación y proveedor simulado para pruebas.
- [x] Extracción de requisitos, detección de contradicciones y generación de planes con IA real.
- [x] Recuperación del progreso ante errores de proveedor y registro de latencia y tokens disponibles.
- [x] Dos recorridos sintéticos gratuitos con Gemini, uno en español y otro en inglés, completados y aprobados.
- [ ] Ampliar la evaluación de calidad, consumo y latencia a proyectos de distinto tipo y complejidad.
- [ ] Incorporar límites de consumo configurables y comprobar el comportamiento ante agotamiento de cuota en los escenarios pertinentes.

### Sprint 2 — Plataforma personal de proyectos (en progreso)

- [x] Identidad visual y sistema de diseño documentados.
- [x] Creación, renombrado, duplicación, archivado y eliminación de proyectos locales.
- [x] Preferencias de tema claro, oscuro o del sistema, idioma del encargo y proveedor de IA.
- [x] Configuración y estado de las conexiones con proveedores de IA y GitHub.
- [x] Interfaz adaptable comprobada mediante Playwright en escritorio, tablet y dos tamaños móviles.
- [ ] Traducción completa de la interfaz y sus mensajes al inglés.
- [ ] Información más completa sobre disponibilidad, saldo y consumo de cada proveedor cuando sus APIs la ofrezcan.
- [ ] Completar el refinamiento de gestión de proyectos, navegación y estados de interfaz.

### Sprint 3 — Entrevista inteligente y memoria (en progreso)

- [x] Entrevista mediante IA con requisitos, preguntas abiertas, contradicciones y supuestos.
- [x] Respuestas libres y rectificaciones, con historial de aclaraciones, fecha y descubrimiento anterior.
- [x] Recuperación del contexto y reanudación del análisis, conservando el avance entre sesiones.
- [x] Bloqueo de aprobación mientras existan contradicciones o preguntas pendientes.
- [ ] Ficha de proyecto editable con usuarios, funcionalidades, restricciones, decisiones, dudas y supuestos.
- [ ] Modelo completo de decisiones con procedencia, versiones y estados (confirmada, propuesta, delegada, pendiente, en contradicción o sustituida).
- [ ] Priorización determinista de preguntas por impacto, incertidumbre y dependencias, evitando repeticiones.
- [ ] Alternativas comprensibles, recomendaciones justificadas, delegación de decisiones y detección sólida de cuándo avanzar.
- [ ] Propagación verificable de rectificaciones a todos los elementos afectados y aceptación con conversaciones de distinta complejidad.

### Sprint 4 — Especificación funcional y trazabilidad (en progreso)

- [x] Contratos estructurados para requisitos, arquitectura, tareas, dependencias y pruebas de aceptación.
- [x] Identificadores y referencias entre requisitos, tareas y pruebas.
- [x] Detección de referencias inválidas, identificadores duplicados, dependencias circulares y requisitos obligatorios sin cobertura.
- [x] Validación de cobertura de requisitos antes de aprobar y exportar el plan.
- [ ] Modelo relacional completo de decisiones, requisitos, escenarios, componentes, tareas, pruebas y evidencias.
- [ ] Grafo persistente de trazabilidad y detección de incompatibilidades y cambios entre entidades.
- [ ] Edición avanzada de la especificación y verificación integral de la trazabilidad.

### Sprint 5 — Bocetos navegables y aprobación (pendiente)

- [ ] Generar y renderizar bocetos seguros mediante descripciones estructuradas y componentes controlados.
- [ ] Representar navegación, formularios, permisos, errores y estados vacíos con datos ficticios.
- [ ] Permitir recorrer los flujos principales, corregirlos mediante conversación y edición directa y sincronizar cambios con los requisitos.
- [ ] Representaciones equivalentes de entradas y salidas para proyectos de API, CLI y otros proyectos sin interfaz gráfica.
- [ ] Aprobación explícita de los bocetos antes de la preparación técnica definitiva.

### Sprint 6 — Arquitectura automática (en progreso)

- [x] Generación inicial de componentes de arquitectura con justificaciones por IA.
- [x] Inclusión de la arquitectura en el plan aprobado y los documentos exportados.
- [ ] Evaluación sistemática de tecnologías, almacenamiento, contratos, integraciones, seguridad, infraestructura, pruebas, despliegue y restricciones económicas.
- [ ] Biblioteca versionada de patrones técnicos y referencias oficiales, con recuperación de documentación cuando aporte valor.
- [ ] Explicación de decisiones en niveles funcional y técnico, y validación de arquitecturas de diferentes tipos de proyectos.

### Sprint 7 — Selección de agentes y motor predictivo (pendiente)

- [ ] Catálogo versionado y verificable de agentes, modelos y entornos, con perfiles de Codex, Gemini y perfiles configurables.
- [ ] Filtrado de configuraciones incompatibles según capacidades, acceso, herramientas, recursos y límites.
- [ ] Recomendación de agentes, distribución de responsabilidades, dependencias de ejecución y paralelismo.
- [ ] Estimación fundamentada de complejidad, consumo, duración, riesgos de bloqueo e incertidumbre.
- [ ] Validación de las recomendaciones sin presentar probabilidades carentes de datos.

### Sprint 8 — Planificación y entregables (en progreso)

- [x] Aprobación y almacenamiento de una versión inmutable de la especificación y el plan.
- [x] Generación desde la versión aprobada de README.md, SPEC.md, ARCHITECTURE.md, PLAN.md, TASKS.md, AGENTS.md, TESTING.md, PROMPT.md y `.masterpilot/plan.json`.
- [x] Descarga en ZIP y copia de prompt maestro autocontenido, con referencias estructuradas compartidas.
- [x] Conexión interactiva de GitHub mediante CLI autorizada o token personal.
- [x] Creación explícita de repositorios privados mediante la API de GitHub, con escritura e idempotencia verificadas mediante pruebas simuladas.
- [ ] Completar el detalle de planificación, incluyendo fases, hitos y responsables recomendados.
- [ ] Generar DESIGN.md, DATABASE.md y API.md específicos del proyecto cuando corresponda.
- [ ] Verificar de forma integral la exclusión de datos privados y la equivalencia de las tres vías de entrega.
- [ ] Validar la creación y escritura de un repositorio privado real cuando el operador solicite una entrega, con permisos separados de observación.
- [ ] Comprobar que un agente externo puede iniciar el desarrollo con una única instrucción y cumplir los criterios de éxito.

### Sprint 9 — Observación pasiva y evaluación automática (pendiente)

- [ ] Consentimiento y permisos específicos para observación mediante GitHub Apps, webhooks y recolector local cuando corresponda.
- [ ] Copia inmutable previa a la ejecución con plan, configuración, predicciones, presupuesto, criterios de aceptación y revisión inicial de Git.
- [ ] Recogida de commits, cambios, revisiones y resultados de GitHub Actions.
- [ ] Recolección de registros de agentes, eventos de Codex CLI, Gemini CLI y métricas disponibles.
- [ ] Evaluador independiente de los requisitos originales y clasificación de la procedencia de las mediciones.
- [ ] Reconstrucción de ejecuciones y comparación de sus resultados con las predicciones, manteniendo la observación pasiva.

### Sprint 10 — Dataset y aprendizaje automático (pendiente salvo fundamentos)

- [x] Estructura Python, contratos Pydantic de medición y pruebas básicas.
- [ ] Recepción autorizada de ejecuciones, validación, depuración, eliminación de duplicados y extracción de variables previas a la ejecución.
- [ ] Versionado del dataset y separación de datos sintéticos, datos reales y grupos por proyecto o familia.
- [ ] Regresión logística regularizada para éxito autónomo, evaluada mediante Brier score y calibración.
- [ ] Predicción de consumo y duración mediante medianas y regresión regularizada, evaluada mediante MAE.
- [ ] Entrenamiento local automatizado, comparación con los modelos y reglas vigentes y presentación de resultados para aprobación humana.
- [ ] Exportación de predictores a un formato interpretable por TypeScript, publicación de versiones aprobadas y reversión.
- [ ] Validación del ciclo completo de aprendizaje con datos sintéticos independientes de los ensayos reales.

### Sprint 11 — Panel de investigación y validación integral (pendiente)

- [ ] Panel privado con histórico, comparaciones entre agentes y configuraciones, predicciones frente a resultados y cumplimiento de requisitos.
- [ ] Medición y análisis de consumo, duración, intervenciones, bloqueos y fallos.
- [ ] Gestión y consulta de versiones de datasets y modelos, con exportación CSV, JSON y Markdown.
- [ ] Revisión integral de seguridad, accesibilidad, rendimiento, privacidad, copias de seguridad y recuperación ante errores.
- [ ] Verificación de extremo a extremo y preparación para recoger experimentos reproducibles.

### Sprint 12 — Versión experimental local (pendiente salvo fundamentos)

- [x] Aplicación web ejecutable localmente con instrucciones de arranque y datos persistentes en SQLite.
- [x] Repositorio privado, proveedores configurables y conexiones operativas para el recorrido inicial.
- [ ] Versión experimental reproducible con todos los sprints funcionales integrados.
- [ ] Gestión de consentimiento y eliminación de datos, con permisos independientes para observación, entrenamiento y publicación de modelos.
- [ ] Demostración completa con proyectos ficticios y documentación en español e inglés.
- [ ] Seguimiento local de errores, disponibilidad y consumo, con comprobación completa en el ordenador del investigador y revisión responsive final.

### Fase 13 — Experimentación real (pendiente)

- [ ] Seleccionar tres proyectos independientes y preparar sus fichas privadas, requisitos obligatorios y pruebas de evaluación.
- [ ] Definir entornos limpios, presupuestos comparables, hitos, condiciones de parada y versiones congeladas del producto y los predictores.
- [ ] Realizar tres ejecuciones de Codex a partir de ideas directas.
- [ ] Realizar tres ejecuciones de Codex a partir de conversaciones convencionales con ChatGPT.
- [ ] Realizar tres ejecuciones de Codex con planes de MasterPilot.
- [ ] Realizar tres ejecuciones de Gemini con los mismos planes de MasterPilot.
- [ ] Evaluar las doce ejecuciones, conservar los fallos y medir fidelidad, éxito autónomo, calidad técnica, consumo, duración, intervenciones y precisión predictiva.

### Fase 14 — Informe, análisis y evolución (pendiente)

- [ ] Analizar los resultados experimentales y sus limitaciones, incluyendo análisis estadístico.
- [ ] Elaborar el informe profesional con motivación, arquitectura, metodología, resultados y propuestas de mejora.
- [ ] Preparar diagramas, demostración y presentación para portfolio, con resultados anonimizados cuando exista autorización.
- [ ] Definir futuras ampliaciones según la evidencia obtenida.

**Evidencia de la versión actual:** 18 pruebas Vitest, 20 Playwright y 2 pytest superadas, compilación correcta e integración continua de GitHub satisfactoria. Los dos casos de IA empleados hasta ahora son sintéticos. Los detalles se conservan en [TESTING.md](TESTING.md) y [docs/PROGRESS.md](docs/PROGRESS.md).
