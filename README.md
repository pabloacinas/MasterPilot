# MasterPilot

Herramienta web local y privada de experimentación para convertir ideas de software en encargos implementables por agentes de IA. El [plan revisado](PLAN.md) y el [registro de progreso](docs/PROGRESS.md) establecen el alcance y las evidencias de cada sprint.

## Arranque local

Requisitos: Node.js 24+, npm. Python 3.11 se utiliza para investigacion.

    npm ci
    npm run dev

Abre http://127.0.0.1:5173 cuando Vite muestre la dirección. El arranque conjunto espera a que la API termine las migraciones de SQLite y responda en http://127.0.0.1:8787/api/health. Para ejecutar cada proceso por separado usa npm run dev:api primero y npm run dev:web después.

## Conexiones y flujo experimental

1. Abre Ajustes, elige el tipo de proveedor, URL base, modelo y facturación, e introduce tu propia clave. Gemini y Anthropic tienen adaptadores nativos; OpenAI, ApiMart, OpenRouter y otros servicios compatibles usan el adaptador OpenAI.
2. Guarda y selecciona el perfil. Puedes consultar modelos o probar una conexion. Las operaciones de credito requieren confirmacion.
3. Vuelve a la conversación y cuenta tu idea y a quién va dirigida. Elige una propuesta, añade matices o responde con tus palabras. Puedes delegar una pregunta o el resto del encargo.
4. Abre el resumen, corrige lo necesario y pulsa **Preparar y revisar el encargo**. Si se interrumpe el servicio, usa **Retomar proyecto**. Una corrección invalida la aprobación anterior.
5. Examina los archivos y aprueba la versión revisada. Puedes descargar el ZIP o copiar el encargo completo. Para crear un repositorio privado, conecta GitHub desde Ajustes mediante gh CLI o un token autorizado, comprueba la cuenta y el nombre y confirma la publicación por separado.
6. Abre el repositorio o el ZIP descomprimido en tu agente y copia la instrucción inicial. Si el agente carece de acceso a los archivos, utiliza el encargo completo.

La aplicación funciona localmente. El proveedor elegido recibe el contenido necesario del proyecto. Evita introducir secretos en la conversación. La entrevista y la revisión requieren un modelo disponible.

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
