# Arquitectura local

La revisión de PLAN.md elimina infraestructura Cloudflare y registro abierto. La aplicación se ejecuta en el ordenador del investigador con el repositorio de código privado.

## Módulos

- apps/web: React/Vite, Tailwind, Lucide, TanStack Query y Zustand; interfaz de trabajo local.
- apps/api: Hono sobre Node 24, escucha en loopback; SQLite mediante better-sqlite3 y Drizzle; migraciones versionadas. El proxy Vite enruta /api al backend.
- packages/contracts: contratos Zod para API, proveedores, descubrimiento y planificación; tipos derivados.
- packages/domain conserva las reglas del prototipo para pruebas históricas. La web y la API de entrega emplean el flujo de estudio.
- ml: Python local con Pydantic, pandas y scikit-learn.
- docs: contexto, decisiones, progreso, pruebas y diseño experimental.

## Ciclo de una versión

La aplicación abre AiWorkspace. El comando de turno incluye la revisión esperada. La API reserva la sesión en SQLite antes de llamar al proveedor y comprueba la identidad del intento al guardar. Una interrupción conserva la operación pendiente y la respuesta del cliente. El registro de eventos guarda modelo, versión de instrucciones y salida validada de cada operación nueva.

El módulo consultant comparte instrucciones y esquemas entre adaptadores. Studio gestiona entrevista, especificación, tareas y revisión. Una corrección conserva los resultados anteriores en el historial y vuelve a revisar incluso los cambios de redacción. Los identificadores de requisito enlazan escenarios y componentes con tareas y pruebas. El límite de contexto de las respuestas recientes es de 24 000 caracteres además del resumen, idea y datos de la operación. Los límites de salida son por operación. La capacidad real depende del modelo escogido.

La aprobación escribe una copia inmutable en la misma transacción que la referencia vigente del proyecto. Los archivos proceden de package.ts. La descarga comprueba de nuevo la versión antes de crear el ZIP en el navegador. GitHub recibe los archivos del servidor previa confirmación de cuenta, nombre y privacidad. Se verifica el commit y el contenido de cada archivo. Una publicación anterior permanece independiente de nuevas ediciones.

## Gestión de acceso y secretos

No se configura una identidad de aplicación multiusuario. Tanto el backend como Vite se limitan a 127.0.0.1. El backend verifica host, origen y formato de mutaciones; nunca expone las claves en respuestas. Los datos se guardan en la carpeta privada del usuario indicada por MASTERPILOT_DATA_DIR o en su directorio personal por defecto. Los secretos se cifran con AES-256-GCM y una clave local, con permisos de archivo restrictivos; la protección depende también del acceso a la cuenta del sistema operativo. Los archivos de datos y claves no pertenecen a Git.

Proveedores nativos Gemini y Anthropic y cualquier API compatible con OpenAI con endpoint configurable. Se valida HTTPS (o loopback local), se pide confirmación de créditos para llamadas que puedan ser de pago y se registran tokens y latencia reportados sin inventar costes. La IA devuelve JSON validado y se conserva la fase completada si la siguiente falla.

GitHub se conecta mediante sesión de GitHub CLI ya autorizada o un PAT introducido por el investigador. El token se usa en el backend. La creación privada es una acción explícita desde la entrega; las credenciales se usan solo con GitHub. El MCP oficial de GitHub puede añadirse al agente ejecutor según sus capacidades, sin necesidad de incluirlo en MasterPilot.

## Entornos

- Desarrollo y uso: npm run dev, Vite en 5173 y Hono en 8787, ambos en 127.0.0.1.
- Pruebas: Vitest con SQLite temporal/en memoria, proveedores simulados, Playwright y pytest. CI privada en GitHub sin despliegue ni secretos.
- Versión experimental: compilación local y distribución reproducible para el ordenador del propietario. Sin publicación web.

El checkpoint anterior de Cloudflare quedó en Git y el plan público en docs/plan-publico-2026-12-22.md.
