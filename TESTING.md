# Verificación

[Historial del prototipo](docs/prototipo-verificacion.md).

## Versión experimental local

| Comprobacion | Resultado |
|---|---|
| Vitest | 18 pruebas de contratos, dominio, proveedores, SQLite, memoria, aprobación y GitHub |
| Playwright | 20 pruebas en escritorio, tablet y dos anchos móviles |
| pytest | 2 pruebas de contratos de medicion |
| TypeScript y Vite | Compilación correcta |
| SQLite | Migraciones locales y pruebas en memoria |
| Gemini gratuito | Dos casos sintéticos en ES y EN; conflicto, reanudación y aprobación verificados |
| GitHub | Identidad real comprobada y publicación privada simulada |
| ApiMart | Catálogo de modelos consultado; cero inferencias de credito |

La interfaz se revisó con Impeccable, dos evaluaciones independientes y capturas reales. Se corrigieron los defectos prioritarios: conservación de borradores al cambiar de proveedor, foco al abrir proyectos, información de facturación y datos enviados, errores de consulta, estado de aprobación y preguntas pendientes. Se comprobaron tema claro y oscuro con axe en los cuatro anchos. Las capturas son locales y estan excluidas de Git.

Las pruebas automatizadas simulan las llamadas externas y utilizan credenciales ficticias; no consumen créditos de proveedores ni crean repositorios reales.
