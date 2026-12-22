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
