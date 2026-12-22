# MasterPilot

MasterPilot prepara un encargo de desarrollo a partir de una idea. Guía una entrevista, registra las decisiones, permite revisar el alcance y genera archivos y un prompt portable para un agente de programación.

## Ejecutar en local

Requisitos: Node.js 24 o superior y npm.

    npm ci
    npm run dev

Abre la dirección de Vite (habitualmente http://localhost:5173). No se necesitan credenciales ni servicios de pago. Los borradores se conservan en el almacenamiento del navegador.

## Primera entrega

- Entrevista con reglas de seguimiento, incluida la rama ilustrativa de reservas.
- Respuestas libres, alternativas, delegación de decisiones y recuperación de borradores.
- Revisión explícita con posibilidad de corregir decisiones.
- Propuesta técnica y de organización del agente basada en las restricciones declaradas.
- Descarga de nueve documentos y datos estructurados como ZIP, descarga individual y copia del prompt.
- Comprobación automática de cobertura de requisitos, referencias y ciclos de dependencias.

El motor de reglas sirve para validar la experiencia de la primera entrega. El proyecto contempla ampliar el descubrimiento y diseño técnico con un LLM, autorización de GitHub, observación experimental y eventualmente ML. Véase [PLAN.md](PLAN.md) para el alcance y las decisiones pendientes.

## Pruebas

    npm test
    npx playwright install chromium
    npm run test:e2e
    npm run build

Las pruebas de navegador comprueban cuatro viewports, accesibilidad automatizada, recorrido completo, recuperación, revisión y exportación. Las capturas se generan en test-results/.

## Diseño y contribución

[PRODUCT.md](PRODUCT.md) describe la intención del producto, [DESIGN.md](DESIGN.md) el sistema visual y [AGENTS.md](AGENTS.md) el procedimiento obligatorio de trabajo. Impeccable y Frontend Design se incluyen en .agents/skills/ y pueden ser descubiertas en Codex desde la raíz. El hook oficial se encuentra en .codex/hooks.json; Codex puede requerir aprobación desde /hooks. El detector se puede ejecutar manualmente con:

    npx impeccable detect src/
    npx impeccable detect http://localhost:5173

Referencias oficiales: [Impeccable](https://github.com/pbakaus/impeccable) y [Anthropic Frontend Design](https://github.com/anthropics/skills/tree/main/skills/frontend-design).
