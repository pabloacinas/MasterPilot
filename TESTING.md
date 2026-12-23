# Verificación

## Protocolo de aceptación de la fase 1

Comparar conversaciones independientes en MasterPilot, ChatGPT convencional y Codex Plan. Usar la misma idea y revelar una respuesta solo cuando sea pertinente. Máximo de diez minutos activos por entrevista, sin gasto adicional, sin datos personales. Registrar tiempo activo, pasos manuales hasta el repositorio, preguntas técnicas evitables, requisitos críticos y correcciones. Para la lectura ciega, quitar marcas de origen y comparar intención, reglas observables y cobertura de pruebas. Para ejecutar, usar el mismo agente, presupuesto y entorno limpio con una instrucción. Conservar fallos y dejar pendientes las alternativas sin acceso autorizado.

1. Juego web de supervivencia por oleadas para directos. Juego individual con retos verbales. Comprobar progresión, derrota, reinicio y ausencia de servicios de pago.
2. Reservas de restaurante. Comparar reducir ausencias frente a evitar esperas. Solo el responsable puede cancelar reservas ajenas. Comprobar dos peticiones simultáneas, permisos y liberación de mesa tras una cancelación. Rectificar el plazo y delegar la implementación.
3. Herramienta de terminal con enunciado reservado para la evaluación. Comprobar resultado válido, entrada inválida, código de salida y preservación de los originales.

La comprobación funcional del producto y la comparación entre alternativas se registran por separado.

[Historial del prototipo](docs/prototipo-verificacion.md).

## Comprobaciones del 23 de diciembre de 2026

| Prueba | Resultado |
|---|---|
| Vitest | 24 casos entre contratos, dominio y API. Incluyen reintentos, concurrencia, delegación, cambios parciales, aprobación y aislamiento de copias. |
| Playwright | 16 casos con servicios simulados en Chromium a 1440, 768, 390 y 320 píxeles. Capturas locales de conversación, borrador y conexiones. |
| Impeccable | Dos revisiones independientes, auditoría y pulido de foco, contraste, estados y navegación. Detector sin hallazgos en apps/web/src. |
| pytest | 2 pruebas históricas de contratos. Investigación aplazada. |
| Compilación | TypeScript y Vite correctos. Vite avisa sobre directivas de módulos de dependencias. |

## Validaciones externas con datos ficticios

Se usó el perfil gratuito de Gemini. Las pruebas automáticas de CI usan simulaciones. No se usaron créditos de ApiMart.

- Juego de supervivencia. Un plan genérico recreado recibió tres bloqueos. Una primera revisión del encargo nuevo pasó por alto la derrota y el reinicio. Se corrigió el encargo y se añadieron controles de progresión, derrota y reinicio incluso con dictamen favorable del modelo. La [entrega privada autorizada](https://github.com/pabloacinas/masterpilot-validacion-fase1/commit/81a871de7e8510e8db2d6682d79967b0189ce6c5) incluye diez archivos verificados contra el ZIP. Se comprobó también el prompt. La entrega contiene el encargo para el agente. El videojuego aún requiere ejecución y pruebas independientes.
- Repetición con studio-6 y Gemini. Al indicar solo profesión, formato y género, una versión anterior asumía acceso al chat. Tras corregir las instrucciones ofreció elegir entre acción, táctica y eventos sorpresa. Al delegar mantuvo los eventos recomendados y produjo una prueba que verifica una alerta al minuto y un efecto de diez segundos. Esta repetición se realizó en memoria y dejó intacta la publicación anterior.
- Revisión adversarial en memoria. Al reemplazar por separado las tareas y las pruebas del juego por las de reservas, el revisor bloqueó ambas variantes. Pasó por alto una rectificación a Android nativo que conservaba el arranque en navegador. Tras destacar la última corrección en las instrucciones y el contexto, detectó la incompatibilidad en la repetición. Una ejecución correcta no garantiza detección universal.
- Reservas. La primera serie perdió una prioridad e inventó un porcentaje. Se reforzó la trazabilidad del objetivo y la validación de cifras. Al repetir, reducir ausencias llevó a recordatorios y cinco pruebas. Evitar esperas llevó a confirmación inmediata y siete pruebas. Hubo interrupciones transitorias del proveedor. Ambas variantes completaron la revisión. El recuento de pruebas por sí solo no mide la calidad.
- Terminal en inglés. Se aprobó una propuesta para fusionar CSV por identificador de transacción conservando los originales. Queda por comprobar con el agente el tratamiento de filas inválidas y el código de salida.

## Pendiente

La comparación requiere sesiones independientes de ChatGPT y Codex Plan, participación de una persona sin experiencia técnica, evaluación ciega y ejecución de los encargos bajo las mismas condiciones. No se ha medido una ventaja frente a las alternativas.
