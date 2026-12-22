# MasterPilot

Servicio web público en desarrollo para convertir ideas de software en proyectos implementables por agentes de IA. El [plan integral](PLAN.md) establece los sprints, stack, restricciones y criterios de aceptación; el [progreso](docs/PROGRESS.md) permite retomar el trabajo. El código de MasterPilot es privado.

## Desarrollo local

Requisitos: Node.js 24+, npm, Python 3.11 para el módulo de investigación.

    npm ci
    npm run db:migrate:local
    npm run dev

Web: http://127.0.0.1:5173 . API: http://127.0.0.1:8787/api/health (también a través del proxy Vite). El prototipo de entrevista y exportación permanece disponible como referencia hasta construir la plataforma integral.

Para trabajar solo en frontend o API: npm run dev:web o npm run dev:api.

## Validación

    npm test
    npm run build
    npx playwright install chromium
    npm run test:e2e -- --workers=2

Python (en un entorno virtual dedicado):

    python -m venv .venv

Activa el entorno virtual y ejecuta:

    python -m pip install -r ml/requirements.txt
    npm run test:ml

Se generan capturas en apps/web/test-results/. CI ejecuta pruebas y compilaciones en GitHub Actions con los límites descritos en el plan.

## Configuración

- [Arquitectura y entornos](ARCHITECTURE.md)
- [Producto](PRODUCT.md)
- [Sistema de diseño](DESIGN.md) y [reglas de agentes](AGENTS.md)
- [Registro de progreso](docs/PROGRESS.md) y [contexto maestro v2](docs/contexto-maestro-v2.md)
- [Pruebas y evidencias](TESTING.md)

La interfaz utiliza las skills Impeccable y Frontend Design incluidas en .agents/skills/. Los recursos remotos se activarán únicamente en el sprint correspondiente, con credenciales autorizadas y sin generar gastos.
