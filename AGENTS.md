# AGENTS.md — MasterPilot

## Contexto y ejecución

- Lee PLAN.md como plan integral vigente, PRODUCT.md, docs/PROGRESS.md y ARCHITECTURE.md antes de cambiar el producto. DESIGN.md gobierna los cambios de interfaz.
- El contexto original versionado está en docs/contexto-maestro-v2.md; para decisiones posteriores prevalece PLAN.md.
- Sigue el orden de los sprints y sus criterios de aceptación. Mantén progreso persistente, verificaciones, decisiones, bloqueos y commits estables. El prototipo local anterior no acredita la aceptación de sprints posteriores.
- Prioriza una experiencia sencilla. Conserva estados y procedencia de las decisiones, y trazabilidad de requisitos, tareas, pruebas y evidencias. No inventes métricas ni capacidades de agentes.
- El código permanece privado. No incluyas secretos ni conversaciones privadas en Git. No actives recursos de pago, compra de créditos o ampliación de cuotas sin autorización expresa. Las pruebas ordinarias usan proveedores simulados, salvo prueba real de viabilidad autorizada y dentro del presupuesto.
- Ejecuta las pruebas del módulo afectado, npm test y npm run build, además de Playwright o pytest cuando corresponda. Documenta qué se comprobó y qué queda pendiente. Las fases 13 y 14 requieren el producto completo y la elección de casos por el propietario.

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
