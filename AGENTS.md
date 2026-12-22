# AGENTS.md — MasterPilot

## Contexto y ejecución

- Lee `PRODUCT.md`, `DESIGN.md` y `PLAN.md` antes de cambiar el producto. Mantén decisiones, requisitos, tareas, pruebas y evidencias trazables.
- Prioriza una experiencia sencilla para una persona sin conocimientos técnicos. Conserva la distinción entre decisiones confirmadas, delegadas y pendientes. No inventes métricas ni capacidades de agentes.
- No presupongas acceso a APIs de pago, cuentas, GitHub Apps o telemetría privada. No generes gastos sin autorización.
- Ejecuta `npm test` y `npm run build` antes de cerrar cambios de aplicación. Documenta qué se comprobó y qué queda pendiente.

## Diseño frontend (obligatorio)

Aplica ambas skills en **todas** las tareas que afecten interfaces, incluyendo planificación, implementación, revisión, CSS, componentes, responsive y accesibilidad. Lee sus instrucciones completas de estas rutas antes de actuar:

- `$impeccable` — `.agents/skills/impeccable/SKILL.md`.
- `$frontend-design` — `.agents/skills/frontend-design/SKILL.md`.

En caso de contradicción entre ambas, prevalece Impeccable. Las especificaciones explícitas del proyecto prevalecen sobre los criterios genéricos de estética. No actualices las skills silenciosamente: conserva sus archivos versionados y revisa cambios de versión.

1. Ejecuta el contexto de Impeccable desde la raíz (`.agents/skills/impeccable/scripts/impeccable context`, o en Windows `.agents/skills/impeccable/scripts/impeccable.cmd context`).
2. Para superficies nuevas realiza `shape` y lee los playbooks pertinentes de planificación y creación. Investiga productos profesionales reales, relaciona decisiones visuales con el propósito y público, y define o actualiza `DESIGN.md` antes de escribir interfaces.
3. Lee `reference/craft-floor.md` antes de editar UI. Implementa con los tokens y patrones de `DESIGN.md`. Usa jerarquía, tipografía, espaciado y color con intención. Cada degradado, tarjeta, sombra, radio o efecto decorativo necesita justificación funcional o visual.
4. Ejecuta la aplicación y examina capturas reales a tamaños de escritorio (1440×900), tablet (768×1024) y móvil (390×844, incluyendo anchuras estrechas cuando proceda). Usa Playwright o equivalente, con datos y estados representativos.
5. Completa `critique`, `audit` y `polish` leyendo sus playbooks. Comprueba accesibilidad, foco y teclado, contraste, jerarquía, legibilidad, consistencia, carga, errores, estados vacíos, recuperación y desbordamientos. Corrige los hallazgos y repite la verificación visual.
6. El hook oficial está en `.codex/hooks.json`. Codex puede exigir autorización desde `/hooks` en cada entorno. Cuando el hook no esté activo, ejecuta el detector manual de Impeccable sobre los archivos y la aplicación renderizada.
7. Guarda las decisiones duraderas y los resultados reproducibles, excluyendo capturas temporales, cachés, secretos y consentimientos locales. Las revisiones automáticas complementan la inspección visual real.

## Entrega

Antes de finalizar, verifica el recorrido completo afectado, registra las limitaciones reales y comprueba el estado de Git. Mantén la documentación de producto y el código coherentes.
