# Registro de progreso

Plan vigente: PLAN.md. Contexto anterior: docs/contexto-maestro-v2.md. El prototipo local previo (commit 49bab1a) es una referencia de UI y trazabilidad, no la aceptación de ningún sprint integral.

| Hito | Estado | Evidencia |
|---|---|---|
| Sprint 0 | Aceptado localmente | Monorepo, D1, compilación, 11 Vitest, 12 Playwright, 2 pytest; CI remoto configurado |
| Sprint 1 | En progreso | Requiere validar IA real, cuota y calidad; no se presuponen credenciales |
| Sprint 2–12 | Pendientes | Criterios de PLAN.md |
| Fase 13 | Pendiente de producto y selección de proyectos | Tres proyectos y 12 ejecuciones |
| Fase 14 | Pendiente de resultados | Informe y demostración |

## Decisiones de implementación

- Plan integral prevalece sobre alcance provisional. Mantener prototipo local funcional mientras se prepara base; chat y plataforma integral se desarrollarán en sus sprints.
- Repositorio remoto verificado como privado el 22-12-2026.
- Workers AI Free (10.000 neuronas UTC/día) vigente según documentación consultada. Llama 3.3 70B sigue disponible; tarifa publicada 26.668 neuronas/M tokens de entrada y 204.805 neuronas/M tokens de salida. Son valores de referencia, no consumo medido.
- Node 24, npm 11, Python 3.11, Codex CLI y Gemini CLI disponibles. Las variables de acceso Cloudflare/OpenRouter no están configuradas; se comprobará autenticación antes de inferencia real.

## Sprint 0 — verificación

Criterio local cumplido. D1 emulada y dry-run del paquete de producción, más pruebas en TESTING.md. CI activada por commits a main y PR. Los cuatro avisos moderados de npm audit afectan a la cadena de herramientas de desarrollo drizzle-kit → @esbuild-kit → esbuild 0.18.20; el árbol de producción no tiene avisos. Se mantuvo la versión estable y no se utiliza el servidor de desarrollo de ese esbuild. Revisar actualización antes de Sprint 11.
