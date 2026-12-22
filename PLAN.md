# Plan de implementación

## Punto de partida

El contexto maestro v2 define visión y recorrido; deja por acordar MVP, stack, primera prueba, orden de entrega y protocolo experimental. Dada la autorización para avanzar de manera autónoma, se elige un primer corte reversible para demostrar el recorrido completo sin costes ni credenciales. Las decisiones tecnológicas y experimentales quedan sujetas a validación posterior.

## Primera entrega

- M1: skills, dirección de diseño, contexto de producto y reglas de trabajo versionados.
- M2: entrevista guiada adaptativa basada en reglas explícitas. Idea libre, decisiones de producto y restricciones, respuestas propias o delegadas, persistencia local y rectificación.
- M3: revisión explícita y generación coherente del paquete portable (`README.md`, `SPEC.md`, `ARCHITECTURE.md`, `PLAN.md`, `TASKS.md`, `AGENTS.md`, `TESTING.md`, representación JSON y prompt). Comprobación de cobertura de requisitos, dependencias y pruebas. El agente de ejecución se recomienda según acceso declarado, sin presuponer soporte de subagentes.
- M4: probar motor, exportaciones y recorrido completo en escritorio, tablet y móvil. Registrar resultados y limitaciones.

## Arquitectura inicial

React y TypeScript sobre Vite; componentes web, motor funcional independiente de la vista, almacenamiento del navegador. La entrevista de reglas es determinista y repetible: sirve para validar el flujo; no representa razonamiento semántico de un LLM. La primera vía de entrega será portable, mediante descargas y prompt autocontenido, sin modificar repositorios terceros. El paquete conserva decisiones, requisitos, tareas y pruebas identificados. El caso ilustrativo de reservas permite probar decisiones y excepciones, sin considerarlo aún caso experimental definitivo.

## Continuación de la visión

- Sustituir/ampliar el motor de reglas con un adaptador LLM y validación de salidas estructuradas, una vez acordado el proveedor y verificado el acceso.
- Establecer arquitectura de persistencia y seguridad, autenticación e integración GitHub autorizada para generar repositorios y observar hitos.
- Definir con el investigador los casos, rúbrica privada de intención, grupos A/B/C, entorno, presupuesto y condiciones de parada antes de realizar experimentos. Conservar ejecuciones fallidas y distinguir datos medidos, estimados, declarados y desconocidos.
- Explorar telemetría, catálogo de capacidades de agentes y modelos predictivos solo cuando haya datos adecuados. Separar entrenamiento y evaluación por familia de proyectos.

No se presentan resultados de investigación en esta primera entrega. El criterio inicial es un recorrido funcional y verificable, con estados y limitaciones acreditados.

## Estado de la primera entrega (22-12-2026)

M1–M4 completados para el alcance local descrito. El recorrido demostrable y la exportación portable están implementados. Los resultados reproducibles, la revisión visual y las limitaciones de las comprobaciones figuran en [TESTING.md](TESTING.md). Las fases posteriores requieren concretar capacidades reales, integración y diseño experimental antes de afirmar resultados científicos.
