# MasterPilot — Plan integral de desarrollo, lanzamiento y aprendizaje automático

Plan acordado el 22-12-2026. Sustituye el plan provisional. El contexto maestro v2 permanece en [docs/contexto-maestro-v2.md](docs/contexto-maestro-v2.md); para decisiones posteriores prevalece este plan. Registro persistente en [docs/PROGRESS.md](docs/PROGRESS.md). La numeración acordada abarca Sprint 0 a Sprint 12, seguidos de fases 13 y 14.

## 1. Objetivo y alcance

Construir una aplicación web pública que transforme una idea de software, incluso cuando esté poco definida, en un proyecto preparado para que un agente de IA lo implemente de principio a fin con la mínima intervención humana. MasterPilot se encarga del descubrimiento de requisitos, diseño funcional, arquitectura técnica, selección de agentes, planificación, documentación, predicción de resultados y evaluación posterior.

| Aspecto | Decisión |
|---|---|
| Producto | Servicio web público con registro abierto |
| Público objetivo | Personas con poca experiencia técnica y desarrolladores |
| Dispositivos | Android y escritorio, con diseño adaptable |
| Alcance | Proyectos de software de cualquier tipo |
| Validación inicial | Especialmente profunda en aplicaciones web |
| Experiencia | Chat adaptativo, ficha editable y bocetos navegables |
| Idiomas | Español e inglés |
| Entrega | Repositorio GitHub, ZIP y prompt autocontenido |
| Ejecución | Agente externo autónomo |
| Seguimiento | Observación pasiva autorizada |
| Presupuesto | Cero gasto adicional |
| Inteligencia artificial | Cuota gratuita compartida y opción de clave propia |
| Aprendizaje | Reentrenamiento automático con aprobación humana |
| Código fuente | Repositorio privado permanentemente |
| Experimentación | 12 ejecuciones iniciales con proyectos elegidos posteriormente |

## 2. Arquitectura técnica

| Componente | Tecnología |
|---|---|
| Frontend | React, TypeScript y Vite |
| Diseño | Tailwind CSS, componentes accesibles y Lucide |
| Estado y comunicación | TanStack Query y Zustand |
| Backend | TypeScript y Hono |
| Infraestructura | Cloudflare Workers y Static Assets |
| Base de datos | Cloudflare D1 y Drizzle ORM |
| Autenticación | Better Auth con Google y GitHub |
| Procesamiento asíncrono | Cloudflare Queues |
| IA compartida | Cloudflare Workers AI |
| IA mediante cuenta propia | OpenRouter con OAuth PKCE |
| Integración de repositorios | GitHub Apps y API REST de GitHub |
| Machine Learning | Python, pandas y scikit-learn |
| Validación de datos | Zod y Pydantic |
| Pruebas | Vitest, Playwright y pytest |
| Integración continua | GitHub Actions dentro de las cuotas gratuitas |

Monorepositorio modular con contratos compartidos entre frontend, backend, generación de documentos e instrumentación experimental.

~~~mermaid
flowchart TD
    A[Usuario] --> B[Aplicación web]
    B --> C[Entrevista adaptativa]
    C --> D[Memoria estructurada]
    D --> E[Validación funcional y bocetos]
    E --> F[Arquitectura técnica]
    F --> G[Selección de agentes y predicciones]
    G --> H[Generación y verificación]
    H --> I[GitHub / ZIP / Prompt]
    I --> J[Agente externo]
    J --> K[Software implementado]
    K -. Observación autorizada .-> L[Evaluación]
    L --> M[Dataset versionado]
    M --> N[Entrenamiento en Python]
    N --> O[Validación y aprobación]
    O --> G
~~~

### Estrategia de coste cero

Inicialmente se utilizarán las 10.000 neuronas gratuitas diarias de Workers AI, con Llama 3.3 70B para razonamiento y generación estructurada. [Precios](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Modelo](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/).

- Reservar inicialmente el 30 % de la capacidad para administración y pruebas.
- Limitar cada cuenta pública al 35 % de la capacidad diaria total.
- Medir consumo real de un proyecto completo y ajustar límites antes del lanzamiento.
- Permitir conectar cuenta propia mediante [OpenRouter OAuth PKCE](https://openrouter.ai/docs/guides/overview/auth/oauth), explicando cuándo se utilizarían sus créditos.
- Guardar el progreso al agotarse la cuota.
- Ejecutar entrenamiento y experimentos controlados localmente.
- Mantener desactivada cualquier ampliación de pago sin autorización expresa.

El riesgo principal es conseguir suficiente calidad y capacidad dentro de las cuotas gratuitas; debe comprobarse durante los primeros sprints.

## 3. Plan de implementación

### Sprint 0 — Fundamentos del proyecto

- Inicializar el repositorio privado, estructura modular y configuración de desarrollo.
- Incorporar el documento de contexto como referencia versionada.
- Definir convenciones de código, arquitectura, contratos y decisiones técnicas.
- Configurar pruebas automáticas, integración continua y gestión de secretos.
- Preparar entornos local, pruebas y producción.
- Crear un registro persistente del progreso para poder retomar el desarrollo entre sesiones.

**Criterio de aceptación:** proyecto ejecutable localmente, compilación correcta y primera batería de pruebas superada.

### Sprint 1 — Viabilidad de la inteligencia artificial

Validar las decisiones de infraestructura antes de construir el resto del producto.

- Integrar Workers AI y OpenRouter mediante una interfaz común.
- Implementar respuestas estructuradas, validación y recuperación ante errores.
- Medir calidad en español e inglés, latencia, consumo y capacidad diaria.
- Probar extracción de requisitos, detección de contradicciones y generación de planes.
- Implementar límites de consumo y recuperación de sesiones interrumpidas.
- Preparar un proveedor simulado para las pruebas automatizadas.

**Criterio de aceptación:** completar un recorrido representativo desde una idea hasta un plan estructurado dentro del presupuesto gratuito, documentando sus limitaciones.

### Sprint 2 — Plataforma web y gestión de usuarios

- Diseñar la identidad visual de MasterPilot.
- Construir página de presentación, registro e inicio de sesión.
- Crear panel de proyectos con creación, edición, duplicación, archivado y eliminación.
- Preferencias de idioma, apariencia y proveedor de IA.
- Mostrar consumo disponible y estado de integraciones.
- Protección frente a abuso, aislamiento de cuentas y controles administrativos.

PWA adaptable, navegación táctil, modo claro y oscuro, detalles técnicos desplegables.

**Criterio de aceptación:** un usuario puede registrarse, crear un proyecto desde Android y continuar desde el escritorio sin perder información.

### Sprint 3 — Entrevista inteligente y memoria

Chat con ficha actualizada de usuarios, funcionalidades, restricciones, decisiones, dudas y supuestos. Estado de decisión: confirmada, propuesta, delegada, pendiente, en contradicción o sustituida. Mantener origen e historial.

Combinar razonamiento del modelo y reglas para priorizar preguntas por impacto, incertidumbre y dependencias, evitar repetición, detectar información incompleta/contradictoria, presentar alternativas y recomendaciones justificadas, permitir respuestas libres, delegación y rectificaciones, y detectar cuándo avanzar.

**Criterio de aceptación:** una conversación ambigua produce una especificación coherente y editable, mientras que una rectificación actualiza todos los elementos afectados.

### Sprint 4 — Especificación funcional y trazabilidad

| Entidad | Responsabilidad |
|---|---|
| Decisión | Registrar elecciones y procedencia |
| Requisito | Definir comportamientos esperados |
| Escenario | Situaciones normales y excepcionales |
| Componente | Representar la solución técnica |
| Tarea | Describir trabajo implementable |
| Prueba | Verificar criterios de aceptación |
| Evidencia | Asociar resultados observados |

Un grafo lógico sobre la base relacional detectará requisitos sin cobertura, dependencias circulares, incompatibilidades, decisiones pendientes y tareas sin justificación.

**Criterio de aceptación:** ningún requisito obligatorio podrá entregarse sin una tarea y un criterio de aceptación vinculados.

### Sprint 5 — Bocetos navegables y aprobación

- Pantallas representativas mediante componentes controlados.
- Navegación, formularios, estados vacíos, errores y permisos.
- Recorrer flujos principales con datos ficticios.
- Correcciones mediante conversación y edición directa.
- Sincronización de cambios visuales con requisitos.
- Representaciones equivalentes para proyectos sin interface (entradas y salidas de API o CLI).

Renderizar desde descripción estructurada, evitando ejecutar código arbitrario generado por modelos.

**Criterio de aceptación:** usuario puede comprobar cómo funcionará su aplicación y aprobar una versión explícita antes de la preparación técnica definitiva.

### Sprint 6 — Arquitectura automática del software

Transformar la especificación aprobada en una solución técnica justificada. Evaluar tecnologías, componentes, almacenamiento, contratos, integraciones, seguridad, infraestructura, pruebas, despliegue y restricciones económicas. Crear una biblioteca versionada de patrones técnicos y referencias oficiales. Recuperar documentación cuando mejore las recomendaciones frente a generación directa. Explicar decisiones a nivel comprensible y técnico.

**Criterio de aceptación:** generar arquitecturas viables para proyectos diferentes, respetando restricciones explícitas y justificando cada decisión relevante.

### Sprint 7 — Selección de agentes y motor predictivo inicial

Catálogo versionado de agentes, modelos y entornos con capacidades verificables de acceso a repositorios, ejecución de comandos, pruebas, delegación, disponibilidad, límites y telemetría.

Descartar configuraciones incompatibles y ordenarlas por éxito autónomo dentro de restricciones. Reglas y estimaciones conservadoras para recomendar configuración, responsabilidades, orden de ejecución/paralelismo, complejidad, consumo y duración previstos cuando haya fundamento, riesgos y nivel de incertidumbre. Perfiles de Codex, Gemini y configurable para otros.

**Criterio de aceptación:** recomendar una configuración compatible con los recursos reales del usuario, evitando probabilidades ficticias cuando falten datos.

### Sprint 8 — Planificación y generación de entregables

Generar desde una sola versión de la especificación README.md, SPEC.md, ARCHITECTURE.md, PLAN.md, TASKS.md, AGENTS.md, TESTING.md y cuando corresponda DESIGN.md, DATABASE.md y API.md. Incluir identificadores y referencias estructuradas en .masterpilot/, excluyendo conversaciones privadas y secretos.

Tres entregas:
1. Creación autorizada de repositorio privado nuevo en GitHub.
2. ZIP completo.
3. Prompt maestro autocontenido.

Permisos específicos de creación y escritura separados de observación. [GitHub REST](https://docs.github.com/en/rest/repos/repos#create-a-repository-for-the-authenticated-user).

**Criterio de aceptación:** tres entregas mantienen las mismas decisiones, requisitos y criterios de éxito y permiten iniciar el desarrollo con una única instrucción.

### Sprint 9 — Observación pasiva y evaluación automática

Seguimiento autorizado con GitHub Apps, webhooks y recolector local opcional. Antes de ejecutar, copia inmutable del plan, predicciones, configuración, presupuesto, criterios de aceptación y revisión inicial de Git.

| Fuente | Información |
|---|---|
| GitHub | Commits, revisiones y cambios |
| GitHub Actions | Compilaciones y pruebas |
| Registro del agente | Tareas, bloqueos y desviaciones declaradas |
| Codex CLI | Eventos y consumo disponibles |
| Gemini CLI | Eventos, estadísticas y latencia disponibles |
| Evaluador independiente | Cumplimiento de requisitos originales |

[Codex CLI](https://learn.chatgpt.com/docs/non-interactive-mode) · [Gemini CLI](https://geminicli.com/docs/cli/headless/).

Distinguir datos medidos, declarados, estimados o desconocidos. Android y nube podrán tener cobertura parcial. MasterPilot será observador durante la ejecución.

**Criterio de aceptación:** reconstruir una ejecución, identificar su resultado y compararlo con la predicción sin modificar el trabajo del agente.

### Sprint 10 — Dataset y aprendizaje automático

Construir sistema antes de los ensayos reales.

| Objetivo | Modelo inicial | Evaluación |
|---|---|---|
| Éxito autónomo | Regresión logística regularizada | Brier score y calibración |
| Consumo | Medianas y regresión regularizada | Error absoluto medio |
| Duración | Medianas y regresión regularizada | Error absoluto medio |

Árboles y boosting después, si datos lo justifican. Proceso: recepción autorizada, validación/depuración/deduplicación, variables disponibles antes de ejecutar, versionado, separación por proyecto/familia, entrenamiento, comparación, resultados para aprobación humana, publicación y reversión. Entrenamiento local Python; exportación interpretable por TypeScript. Las 12 ejecuciones iniciales validarán el proceso y son insuficientes para asumir generalización. El aprendizaje mejora predicciones y recomendaciones; entrenar un LLM propio queda fuera.

**Criterio de aceptación:** ciclo de entrenamiento, evaluación, aprobación y reversión con datos sintéticos, separados de los resultados experimentales.

### Sprint 11 — Panel de investigación y validación de producción

Espacio privado de administración con histórico, comparaciones entre agentes/configuraciones, predicciones frente a resultados, cumplimiento de requisitos, consumo/duración/intervenciones, análisis de fallos, versiones de datasets/modelos, exportación CSV/JSON/Markdown. Completar seguridad, accesibilidad, rendimiento, privacidad, copias de seguridad y recuperación ante errores.

**Criterio de aceptación:** aplicación funcional de extremo a extremo y panel preparado para recoger experimentos reproducibles.

### Sprint 12 — Lanzamiento público

- Desplegar subdominio gratuito de Cloudflare.
- Registro público, integraciones y cuotas.
- Privacidad, consentimiento y eliminación de datos.
- Separar permisos de observación, entrenamiento y publicación.
- Demostración con proyectos ficticios.
- Documentación en español e inglés.
- Seguimiento de errores, disponibilidad y consumo.
- Verificación escritorio y Android.

Código privado y administración restringida al propietario.

**Criterio de aceptación:** cualquier usuario puede registrarse y recorrer el flujo completo dentro de la capacidad disponible sin depender del ordenador del propietario.

## 4. Fases posteriores

### Fase 13 — Experimentación real con agentes

Comenzar cuando MasterPilot esté terminado y el propietario haya seleccionado tres proyectos independientes. Preparar ficha privada de intención original, respuestas posibles, requisitos obligatorios y pruebas independientes.

| Preparación | Codex | Gemini | Total |
|---|---:|---:|---:|
| Idea directa | 3 | — | 3 |
| Conversación convencional con ChatGPT | 3 | — | 3 |
| MasterPilot | 3 | 3 | 6 |
| Total | 9 | 3 | 12 |

Comparar primero preparación con Codex, reutilizar después los planes MasterPilot con Gemini. Entorno limpio, conservar fallos; fijar límites comparables por caso, hito y condiciones de parada previamente. Éxito autónomo = todos los criterios obligatorios cumplidos dentro del presupuesto y sin intervención tras arrancar.

Medir fidelidad, éxito autónomo, omisiones/malinterpretaciones, tiempo de preparación e implementación, consumo observable, intervenciones/bloqueos, calidad y precisión predictiva. Congelar versiones del producto y predictores durante cada tanda.

### Fase 14 — Informe, análisis y evolución

Informe profesional como posible base de TFM: motivación, arquitectura, metodología, entrevista, diseño experimental, resultados, análisis estadístico, limitaciones y mejoras. Demostración pública, diagramas, resultados anonimizados si hay autorización y presentación para portfolio. Resultados decidirán futuras ampliaciones: optimización de preguntas, selección avanzada de agentes, recuperación de documentación y predicción.

## 5. Ejecución autónoma y control de calidad

Cada sprint: revisar requisitos/dependencias, implementar funcionalidad, ejecutar pruebas automáticas/manuales, corregir, verificar criterios, actualizar documentación y progreso, y crear un commit estable antes de pasar al siguiente. Preservar bloqueos, verificaciones y decisiones. Skills de diseño obligatorias en interfaces según AGENTS.md.
