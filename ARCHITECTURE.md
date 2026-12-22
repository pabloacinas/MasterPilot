# Arquitectura local

La revisión de PLAN.md elimina infraestructura Cloudflare y registro abierto. La aplicación se ejecuta en el ordenador del investigador con el repositorio de código privado.

## Módulos

- apps/web: React/Vite, Tailwind, Lucide, TanStack Query y Zustand; interfaz de trabajo local.
- apps/api: Hono sobre Node 24, escucha en loopback; SQLite mediante better-sqlite3 y Drizzle; migraciones versionadas. El proxy Vite enruta /api al backend.
- packages/contracts: contratos Zod para API, proveedores, descubrimiento y planificación; tipos derivados.
- packages/domain: reglas de proyecto y documentos.
- ml: Python local con Pydantic, pandas y scikit-learn.
- docs: contexto, decisiones, progreso, pruebas y diseño experimental.

## Gestión de acceso y secretos

No se configura una identidad de aplicación multiusuario. Tanto el backend como Vite se limitan a 127.0.0.1. El backend verifica host, origen y formato de mutaciones; nunca expone las claves en respuestas. Los datos se guardan en la carpeta privada del usuario indicada por MASTERPILOT_DATA_DIR o en su directorio personal por defecto. Los secretos se cifran con AES-256-GCM y una clave local, con permisos de archivo restrictivos; la protección depende también del acceso a la cuenta del sistema operativo. Los archivos de datos y claves no pertenecen a Git.

Proveedores nativos Gemini y Anthropic y cualquier API compatible con OpenAI con endpoint configurable. Se valida HTTPS (o loopback local), se pide confirmación de créditos para llamadas que puedan ser de pago y se registran tokens y latencia reportados sin inventar costes. La IA devuelve JSON validado y se conserva la fase completada si la siguiente falla.

GitHub se conecta mediante sesión de GitHub CLI ya autorizada o un PAT introducido por el investigador. El token se usa en el backend. La creación privada es una acción explícita desde la entrega; las credenciales se usan solo con GitHub. El MCP oficial de GitHub puede añadirse al agente ejecutor según sus capacidades, sin necesidad de incluirlo en MasterPilot.

## Entornos

- Desarrollo y uso: npm run dev, Vite en 5173 y Hono en 8787, ambos en 127.0.0.1.
- Pruebas: Vitest con SQLite temporal/en memoria, proveedores simulados, Playwright y pytest. CI privada en GitHub sin despliegue ni secretos.
- Versión experimental: compilación local y distribución reproducible para el ordenador del propietario. Sin publicación web.

El checkpoint anterior de Cloudflare quedó en Git y el plan público en docs/plan-publico-2026-12-22.md.
