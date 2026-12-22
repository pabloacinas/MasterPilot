# MasterPilot

Herramienta web local y privada de experimentación para convertir ideas de software en encargos implementables por agentes de IA. El [plan revisado](PLAN.md) y el [registro de progreso](docs/PROGRESS.md) establecen el alcance y las evidencias de cada sprint.

## Arranque local

Requisitos: Node.js 24+, npm. Python 3.11 se utiliza para investigacion.

    npm ci
    npm run dev

Abre http://127.0.0.1:5173. La API local responde en http://127.0.0.1:8787/api/health. SQLite aplica las migraciones al arrancar. Para ejecutar cada proceso por separado usa npm run dev:web o npm run dev:api.

## Conexiones y flujo experimental

1. Abre Ajustes, elige el tipo de proveedor, URL base, modelo y facturación, e introduce tu propia clave. Gemini y Anthropic tienen adaptadores nativos; OpenAI, ApiMart, OpenRouter y otros servicios compatibles usan el adaptador OpenAI.
2. Guarda y selecciona el perfil. Puedes consultar modelos o probar una conexion. Las operaciones de credito requieren confirmacion.
3. En GitHub, vincula una sesión local de gh CLI o introduce un token personal autorizado para crear y escribir repositorios privados. La aplicacion verifica la identidad antes de mostrar la conexion.
4. Abre Asistente de IA, escribe idea y contexto, resuelve preguntas y contradicciones, y genera el plan provisional. Cuando el plan cumpla los controles, puedes aprobar y descargar el paquete, copiar el prompt o crear el repositorio privado.

Los proyectos, métricas y credenciales se guardan en la carpeta .masterpilot-local de tu perfil de usuario. SQLite y el fichero de clave del cifrado permanecen fuera del repositorio. La variable MASTERPILOT_DATA_DIR permite usar otro directorio de datos. Para una copia completa, conserva la base de datos y la clave en un lugar privado; nunca los subas a GitHub.

## Validación

    npm test
    npm run build
    npx playwright install chromium
    npm run test:e2e -- --workers=2

Para Python, crea y activa un entorno virtual y ejecuta:

    python -m pip install -r ml/requirements.txt
    npm run test:ml

Las capturas de Playwright se generan en apps/web/test-results/. GitHub Actions ejecuta las comprobaciones en el repositorio privado.

## Documentación

- [Arquitectura](ARCHITECTURE.md)
- [Producto](PRODUCT.md)
- [Diseño](DESIGN.md) y [reglas de agentes](AGENTS.md)
- [Progreso](docs/PROGRESS.md), [plan original archivado](docs/plan-publico-2026-12-22.md) y [contexto maestro](docs/contexto-maestro-v2.md)
- [Pruebas y evidencias](TESTING.md)
