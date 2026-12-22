# Arquitectura de MasterPilot

PLAN.md define el stack y los criterios. El producto está diseñado como un monorepositorio de npm con módulos TypeScript independientes y un componente de investigación Python.

## Estructura

| Ruta | Responsabilidad |
|---|---|
| apps/web | React/Vite, Tailwind, Lucide. Estado de servidor TanStack Query y estado de UI Zustand a medida que se construya la plataforma. El prototipo local previo sirve de referencia de diseño y recorrido. |
| apps/api | Worker TypeScript/Hono, rutas /api; Drizzle y D1; los servicios de identidad, IA, colas, GitHub y evaluación crecerán por sprint. |
| packages/contracts | Contratos de intercambio Zod y tipos derivados. Sin acceso a DB, navegador ni secretos de proveedores. |
| packages/domain | Reglas de negocio independientes del transporte y almacenamiento; motor preliminar de requisitos y entrega portable como referencia. |
| ml | Python 3.11, Pydantic, pandas y scikit-learn. Contratos y tests; entrenamiento y publicación en Sprint 10. |
| docs | Contexto versionado, progreso, decisiones y evidencia. |

## Direcciones de dependencia

Web → contracts/domain; API → contracts/domain; domain → contracts cuando se definan contratos funcionales compartidos. El API y web nunca importan implementación entre sí. Python intercambia datos mediante contratos y JSON versionados.

Los servidores autenticarán y autorizarán cada acceso a datos de proyectos antes de exponerlos. El estado local del prototipo no es el almacenamiento de las cuentas del servicio público. Las futuras ejecuciones de agentes permanecen externas. Las integraciones de observación y entrenamiento tendrán consentimientos independientes.

## Entornos

- Desarrollo: Vite 127.0.0.1:5173, proxy /api al Worker de Wrangler 127.0.0.1:8787. D1 emulada y migraciones exclusivamente locales. No hay IA remota configurada todavía.
- Pruebas: Vitest en Node para dominio/contratos, Workers Vitest/Miniflare con almacenamiento aislado para API, Playwright para web, pytest para investigación. Fixtures y proveedores simulados, sin credenciales de producción.
- Producción: un Worker con Static Assets y rutas /api dirigidas al backend. Plantilla versionada apps/api/wrangler.production.example.jsonc; el ID de D1 es un marcador local de ejemplo. Configuración final e identificadores reales cuando se provisionen recursos gratuitos autorizados. No ejecutar despliegues con la plantilla de ejemplo.

El comando de compilación empaqueta el frontend y ejecuta un dry-run del Worker. Se ha comprobado también el dry-run de la plantilla de producción con activos de Vite.

## Persistencia y contratos

Drizzle es la fuente de schema SQL; versionar las migraciones generadas, aplicar mediante Wrangler por entorno. Nunca editar histórico aplicado. Endpoint inicial GET /api/health devuelve contrato Zod y comprueba D1. Los errores REST tienen code y message. La procedencia de medidas es medida/declarada/estimada/desconocida (el valor desconocido es null).

## Secretos y costes

Los secretos del Worker se gestionan con .dev.vars local (gitignore) y bindings de secretos Cloudflare en producción; los del frontend no se exponen. No colocar credenciales en variables VITE_*, en URL, en registros o en repositorio. OAuth y GitHub Apps se configurarán con sus cuentas autorizadas. Cada proveedor de IA debe distinguir costes de cuota compartida y de la cuenta del usuario.

Mantener el plan Free de Workers y las otras cuotas gratuitas mientras se valida el rendimiento. No realizar actualización de plan, compra de créditos ni despliegue de pago sin autorización. Consultar documentación oficial de [Workers](https://developers.cloudflare.com/workers/platform/pricing/), [D1](https://developers.cloudflare.com/d1/best-practices/local-development/), [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) y [OpenRouter](https://openrouter.ai/docs/guides/overview/auth/oauth).

## Convenciones

- TypeScript estricto, nombres explícitos, módulos de responsabilidad definida y validación de entradas/salidas.
- Los textos de producto se localizan en español e inglés; las APIs usan claves de datos estables.
- Tests cercanos al módulo, scripts comunes desde la raíz y un único package-lock.json.
- Git privado; cambios reproducibles, PR y commits asociados al sprint, CI de solo lectura y sin despliegue automático hasta Sprint 12.
