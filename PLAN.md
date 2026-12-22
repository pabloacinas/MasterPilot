# MasterPilot — Plan de producto conversacional

**Propuesta del 23 de diciembre de 2026 · Pendiente de acordar con Pablo.** El desarrollo queda en pausa hasta revisar este plan. La fase 1 concentra el trabajo de producto. La fase 2 queda aplazada hasta una decisión expresa.

## Qué debe conseguir

Una persona sin conocimientos de programación describe una idea, entiende las decisiones que cambiarán su experiencia y puede comprobar qué va a recibir. MasterPilot descubre omisiones relevantes, resuelve las decisiones delegadas y entrega a un agente externo un proyecto que pueda implementar y verificar con una sola instrucción inicial.

La ventaja buscada frente a ChatGPT y Codex en modo Plan es **mayor fidelidad a la intención con menos esfuerzo del usuario**. Mantener el hilo al rectificar, descubrir un problema antes de desarrollar y convertir expectativas vagas en pruebas observables son beneficios que hay que demostrar. La cantidad de preguntas, archivos o llamadas al modelo carece de valor por sí sola.

## Diagnóstico comprobado

En [MasterPilot 1bc2481](https://github.com/pabloacinas/MasterPilot/tree/1bc248102787a6aa98cd40141debf08dad41ec50) hay dos recorridos independientes.

- La [pantalla principal](apps/web/src/main.tsx) abre el panel `project`, conserva datos en el navegador y llama a `newProject`, `questions`, `approve` y `documents` del [motor antiguo](packages/domain/src/engine.ts). Cada pregunta se convierte en un requisito, una tarea y una prueba. La secuencia de preguntas determina las dependencias.
- El [asistente](apps/web/src/ai-workspace.tsx) utiliza sesiones SQLite y dos operaciones de IA, descubrimiento y plan. Ya comparte instrucciones entre adaptadores, pero el [contrato actual](packages/contracts/src/ai.ts) solo exige descripciones breves de componentes, tareas y pruebas. El [exportador](apps/api/src/ai/export.ts) todavía genera instrucciones de planificación genéricas. Convertir ese panel en portada dejaría estos problemas abiertos.
- Las pruebas de [flujo principal](apps/web/tests/flow.spec.ts) y [conexiones](apps/web/tests/connections.spec.ts) recorren caminos distintos. Los 40 resultados previos acreditan comprobaciones parciales. Falta demostrar que la inteligencia interviene desde la primera idea y mejora el contenido entregado.
- La ruta de GitHub acepta archivos suministrados por el navegador. La aprobación y la procedencia deben comprobarse en el servidor para todas las entregas.

### Caso de regresión obligatorio — supervivencia por oleadas

En la [entrega d37925f](https://github.com/pabloacinas/zombies-prueba-masterpilot/tree/d37925f023fc731c3bc831e394f299465c51ac82), se reconstruyó el proyecto a partir de la idea, las decisiones, el identificador y la fecha de aprobación de `masterpilot.json`. El motor antiguo reprodujo **9 de 9 archivos** con los mismos identificadores de objeto Git, sin inferencia. La tarea T-02 pide resolver qué debe hacer el juego. P-02 repite la decisión delegada. Ninguna permite probar una oleada.

El defecto está en cómo se obtienen las decisiones. Una vez aprobadas, conviene que la generación de archivos sea reproducible. Una entrega nueva debe requerir una entrevista, una especificación y una revisión semántica con IA que queden registradas para esa versión.

## Decisiones de producto propuestas

- Una sola conversación por proyecto. Inicio directo con la idea, acceso a proyectos y ajustes, resumen editable bajo demanda y entrega dentro de la misma conversación. Desaparecen el cuestionario principal y el botón para cambiar a otro asistente.
- Preguntar sobre consecuencias que la persona pueda juzgar. La IA elige herramientas, arquitectura y pruebas dentro de las restricciones. Mostrar detalles técnicos bajo demanda. Solicitar autorización antes de gastar, publicar o conceder permisos.
- Tratar la delegación como el encargo de decidir. Registrar la elección concreta, sus motivos, consecuencias y posibilidad de rectificación. Una instrucción de “decidir más adelante” deja la decisión abierta.
- Mantener la aplicación privada y local, el presupuesto sin gasto adicional, los encargos en español e inglés y las tres vías de entrega. Conservar el alcance general con validación inicial profunda en juegos y aplicaciones web.
- Priorizar ejemplos de uso y resultados observables. Incorporar bocetos controlados cuando ayuden a resolver una ambigüedad visual. El diseño debe describir la experiencia específica incluso sin boceto.
- Evitar un grafo independiente y una biblioteca exhaustiva de patrones como requisitos previos. Empezar con relaciones explícitas y versiones en SQLite. Incorporar documentación técnica oficial cuando una decisión dependa de compatibilidad, límites o versiones inciertas.

## Fase 1 — Producto funcional

Los hitos se ejecutan en orden tras acordar el plan. Cada uno termina con una demostración desde la interfaz, pruebas de regresión, actualización de evidencias y un commit estable. El primer recorrido completo debe existir antes de ampliar el diseño o añadir más tipos de proyecto.

### 1. Unificar el recorrido y cerrar las vías de entrega antiguas

- [ ] Capturar como caso negativo la entrega de zombis y definir antes del cambio qué fallos debe detectar la nueva versión. Usar datos ficticios en CI.
- [ ] Hacer que la entrada principal cree o reanude una única sesión persistente. El navegador presenta el estado y la API dirige entrevista, síntesis, revisión, aprobación y entrega.
- [ ] Retirar el motor de preguntas y documentos antiguos de las nuevas sesiones. Conservar lectura y recuperación de borradores del navegador y sesiones SQLite anteriores. Ofrecer importar sus datos como antecedentes revisables, respetando los originales y evitando duplicados.
- [ ] Guardar por operación la revisión de entrada, proveedor, modelo, versión de instrucciones, resultado validado y métricas disponibles. Separar simulaciones y pruebas de las sesiones de uso real.
- [ ] Conservar el borrador ante falta de clave, cuota, desconexión o respuesta inválida. Permitir configurar, cambiar de proveedor o reintentar sin perder respuestas ni duplicar turnos. Impedir que un fallo genere una entrega genérica.

**Aceptación.** Playwright empieza en la portada, sin entrar en un asistente aparte. Una respuesta específica del proveedor de prueba cambia la siguiente pregunta y el paquete final. Con el proveedor desconectado, el borrador se recupera y la aprobación nueva queda bloqueada. Repetir manualmente con Gemini gratuito y comprobar la procedencia de la versión generada.

### 2. Diseñar la entrevista y la memoria del proyecto

- [ ] Definir instrucciones comunes versionadas para el rol de arquitecto, lenguaje sencillo, intención, restricciones, preguntas, recomendaciones, delegación, rectificaciones, límites de autonomía, síntesis y revisión. Añadir instrucciones por operación y contratos de salida. Los adaptadores traducen el protocolo de cada proveedor.
- [ ] Usar una memoria editable con objetivos, personas, recorridos, reglas, diseño, datos, restricciones, exclusiones, dudas y supuestos. Vincular cada decisión a su origen y registrar si está propuesta, confirmada, delegada, pendiente, en conflicto o sustituida.
- [ ] Elegir la siguiente pregunta por su impacto, incertidumbre y dependencias. Mostrar una cuestión importante por turno, el motivo, una recomendación contextual y alternativas con consecuencias. Admitir texto libre, varias respuestas en un mensaje, “decide tú” y correcciones espontáneas.
- [ ] Detectar información ya aportada y distinguir dudas bloqueantes de detalles reversibles. Terminar cuando pueda describirse y probarse el recorrido principal y las decisiones relevantes estén resueltas o delegadas con una elección concreta.
- [ ] Al rectificar, conservar las decisiones ajenas al cambio, mostrar qué se ha modificado e invalidar únicamente las partes afectadas y la aprobación vigente. Proteger la sesión frente a respuestas tardías o revisiones simultáneas.

**Aceptación.** Dos conversaciones con la misma idea y respuestas diferentes producen preguntas y decisiones diferentes. Una descripción completa permite saltar preguntas. Una persona que delega toda la técnica recibe elecciones justificadas. Una corrección posterior deja de aparecer con su valor anterior en todos los documentos nuevos.

#### Formato acordado para cada pregunta de la entrevista

- [ ] Presentar una pregunta en lenguaje sencillo y varias opciones concretas generadas a partir de la idea y de las respuestas anteriores. Explicar brevemente qué cambia con cada elección.
- [ ] Marcar exactamente una opción como **Recomendada** y explicar por qué encaja en ese proyecto. La recomendación solo se registra como aceptada cuando el usuario la confirma.
- [ ] Mostrar siempre debajo de las opciones un campo **Escribe tu respuesta**. Permitir responder solo con texto, combinar alternativas o matizar una selección sin tener que pulsar «Otra».
- [ ] Mantener **Decide tú** como acción independiente. Guardar la respuesta completa y adaptar la siguiente pregunta a los matices introducidos.

**Aceptación.** En escritorio y móvil, comprobar que cada pregunta ofrece varias alternativas, una sola recomendación razonada y el campo libre visible. Probar selección directa, texto libre sin selección, selección con matices y delegación. Verificar que la siguiente pregunta y el encargo final respetan la respuesta enviada.

### 3. Simplificar la experiencia de principio a fin

- [ ] Diseñar la conversación y la entrega con Impeccable y Frontend Design. Actualizar PRODUCT.md y DESIGN.md antes de implementar las pantallas. Mantener la navegación por teclado, los temas y el diseño adaptable.
- [ ] Mostrar en cada momento qué se ha entendido, qué necesita respuesta y qué puede decidir MasterPilot. Permitir editar desde el resumen o el chat sin cambiar de proyecto. Dar acceso al historial sin obligar a leerlo entero.
- [ ] Presentar una vista previa en lenguaje cotidiano con ejemplos del resultado, exclusiones y decisiones delegadas. Para flujos visuales ambiguos, vincular los bocetos a los requisitos. Para API o terminal, mostrar entradas, salidas y errores.
- [ ] Simplificar la entrega con una recomendación de uso, la instrucción inicial visible, vista previa de archivos y acciones directas para GitHub privado, ZIP y copia. Indicar el proveedor, los datos enviados y el uso de créditos antes de inferir.

**Aceptación.** Una persona sin experiencia técnica puede iniciar, corregir, reanudar, aprobar y entregar sin elegir frameworks ni leer JSON. Comprobar con una prueba de uso y revisar capturas, foco, accesibilidad, carga, errores y estados vacíos en escritorio, tablet y móvil.

### 4. Convertir las decisiones en un encargo ejecutable

- [ ] Generar una especificación canónica versionada con escenarios normales y excepcionales, reglas, criterios observables y prioridad. Conservar identificadores estables al editar. Relacionar escenarios, decisiones, componentes, tareas y pruebas.
- [ ] Producir por secciones el diseño funcional y visual, la arquitectura, los contratos, datos, seguridad, instalación y ejecución. Justificar las elecciones y comprobar que respetan la plataforma, el presupuesto y los requisitos. Ajustar el tamaño de las solicitudes al modelo y reanudar desde la última sección válida.
- [ ] Generar hitos demostrables y tareas con resultado, dependencias reales, criterios de finalización y método de prueba. Incluir una primera versión utilizable y límites de alcance claros.
- [ ] Derivar de la misma versión README, SPEC, ARCHITECTURE, PLAN, TASKS, AGENTS, TESTING, PROMPT y el manifiesto de trazabilidad. Generar DESIGN, DATABASE y API según las necesidades del proyecto. Excluir secretos e historial privado. Revisar lo que se compartirá antes de publicar.
- [ ] Preparar una instrucción única que permita comenzar desde un repositorio o ZIP y un prompt autónomo para quien carezca de acceso a los archivos. Incluir cómo ejecutar, comprobar y registrar resultados y cuándo detenerse por un bloqueo real.

**Aceptación.** Si se intercambian las tareas o las pruebas entre el juego y una aplicación de reservas, la revisión detecta la incoherencia. Un cambio de plataforma llega a diseño, arquitectura, tareas y pruebas. Los tres formatos transmiten las mismas decisiones.

### 5. Exigir calidad semántica antes de aprobar

- [ ] Mantener la validación de esquemas, referencias, cobertura obligatoria, duplicados y ciclos. Añadir comprobaciones de versión, secciones incompletas y decisiones delegadas sin resolver.
- [ ] Ejecutar una revisión separada con IA sobre la intención original, las rectificaciones vigentes y el paquete candidato. Pedir que localice requisitos omitidos, contradicciones, texto intercambiable entre proyectos, decisiones inventadas, tareas vagas, pruebas circulares y dependencias inviables.
- [ ] Exigir por hallazgo la evidencia, ubicación, gravedad, consecuencia y corrección propuesta. Corregir de forma acotada los problemas técnicos y volver a revisar. Preguntar al usuario solo por ambigüedades que cambien su intención. Si persiste un bloqueo o falla la revisión, guardar el trabajo y explicar cómo continuar.
- [ ] Vincular el informe a la versión exacta revisada. Permitir aprobar únicamente una versión vigente sin bloqueos. Generar las tres entregas en el servidor a partir de esa versión aprobada. Rechazar archivos arbitrarios, versiones obsoletas o alteradas y operaciones de GitHub sin confirmación.

**Aceptación.** La entrega antigua de zombis debe suspender por falta de mecánicas y criterios comprobables aunque pase la validación estructural. Introducir también errores sutiles en paquetes correctos y verificar que se detectan. Conservar ejemplos válidos para comprobar falsos positivos. Una edición posterior obliga a revisar de nuevo.

### 6. Demostrar una ventaja frente a las alternativas

Prueba de aceptación del producto, previa a cualquier programa de investigación. Documentar los casos, criterios y reglas de comparación antes de ver los resultados.

- [ ] Preparar el juego de zombis, una aplicación web con reglas y permisos y una herramienta sin interfaz gráfica. Incluir ideas ambiguas, rectificaciones y delegación. Mantener en reserva el enunciado de la herramienta hasta la evaluación para evitar optimizar solo para los ejemplos conocidos.
- [ ] Comparar MasterPilot, ChatGPT convencional y Codex en modo Plan con la misma idea inicial, respuestas disponibles, presupuesto y límite de tiempo. Documentar modelos y herramientas. Ocultar el origen y uniformar la presentación al evaluar los encargos.
- [ ] Verificar con criterios independientes la fidelidad, los requisitos críticos omitidos, las decisiones injustificadas y la utilidad de las pruebas. Medir el tiempo activo del usuario, las aclaraciones necesarias y los bloqueos del ejecutor.
- [ ] Entregar cada resultado al mismo agente ejecutor en entornos limpios y con una única instrucción equivalente. Comprobar el resultado ejecutable con pruebas preparadas previamente. Usar cuentas y recursos autorizados dentro del presupuesto. Si falta acceso a una alternativa, dejar la comparación pendiente.
- [ ] Probar también el recorrido real hasta ZIP, prompt y repositorio GitHub privado autorizado. Validar instalación limpia, recuperación de datos y documentación local.

**Umbral propuesto para acordar.** MasterPilot debe cumplir todos los requisitos críticos de los casos de aceptación sin intervención posterior al arranque. Frente a cada alternativa debe conseguir mayor cumplimiento de las pruebas independientes sin aumentar el tiempo activo del usuario, o igual cumplimiento con al menos un 25 % menos de tiempo activo. Exigir esa mejora en al menos dos de tres casos y ninguna pérdida de requisitos críticos en el tercero. Registrar empates y fallos. Si solo mejora la presentación, la ventaja sigue sin demostrarse. Esta prueba pequeña orienta la decisión de producto y deja abierta la generalización estadística.

## Ejemplo de la diferencia esperada

Para el juego de supervivencia, “en internet en mi propio PC” puede referirse a abrir el navegador localmente o a permitir que otras personas se conecten. Antes de decidir alojamiento, conviene aclarar quién debe poder jugar y desde dónde. Si el usuario ya respondió, reutilizar la respuesta.

**¿Desde dónde quieres ver la acción?**

- **Desde arriba · Recomendada.** Para una primera versión sencilla con controles táctiles, facilita detectar enemigos que se acercan por detrás.
- **En primera persona.** Ves el escenario a través de los ojos del personaje y apuntas directamente al objetivo.
- **En tercera persona.** Ves al personaje y puedes seguir sus movimientos mientras apuntas.

**Escribe tu respuesta**

Ejemplo de texto libre «Desde arriba, pero quiero que la cámara se acerque al apuntar».

**Decide tú**

Si el usuario delega, la propuesta debe concretar movimiento, combate, daño, aparición de enemigos, transición entre oleadas, progresión, derrota, reinicio, controles y estilo visual. La referencia sirve para entender preferencias y diseñar una experiencia original.

**Ejemplo de regla propuesta, aún por validar.** Cuando se agotan las apariciones previstas y cae el último enemigo, empieza una pausa de cinco segundos. Después comienza la siguiente oleada una sola vez. La prueba comprueba que la oleada sigue activa mientras queden apariciones pendientes, que el contador avanza una sola vez al terminar la pausa y que reiniciar durante la pausa cancela el avance anterior. Los tiempos y reglas del ejemplo pertenecen al juego hipotético.

## Fase 2 — Investigación aplazada

Conservar los contratos de medición, las pruebas Python, la distinción entre datos reales y sintéticos y las métricas operativas. La fase 1 puede funcionar con un agente externo elegido por el usuario. La conexión con GitHub se limita a la entrega autorizada.

- [ ] Retomar el catálogo, la recomendación de agentes y las predicciones de éxito, consumo y duración.
- [ ] Diseñar observación pasiva con permisos independientes, telemetría y evaluación automatizada.
- [ ] Versionar datasets, entrenar y evaluar modelos con aprobación humana y reversión.
- [ ] Construir el panel de investigación y revisar el diseño de las doce ejecuciones antes de seleccionar los tres proyectos.
- [ ] Realizar los ensayos y elaborar el informe y la presentación a partir de evidencia autorizada.

## Decisiones abiertas y seguimiento

| Decisión por acordar | Propuesta inicial |
|---|---|
| ¿Cuándo interrumpir al usuario? | Solo si la respuesta cambia de forma relevante la experiencia, el alcance o el coste. |
| ¿Qué ocurre si delega? | Elegir y justificar una opción reversible. Confirmar cambios de alcance importantes, gastos o permisos. |
| ¿Qué software validar primero? | Admisión general y validación profunda inicial en juegos y aplicaciones web. |
| ¿Qué se revisa antes de entregar? | Resumen editable y ejemplos de uso. Bocetos para despejar dudas visuales importantes. |
| ¿Qué demostraría una ventaja clara? | Mejor resultado ejecutable con el mismo esfuerzo o igual resultado con menos esfuerzo. Revisar el umbral del hito 6 antes de medir. |

El [plan anterior con su checklist](https://github.com/pabloacinas/MasterPilot/blob/1bc248102787a6aa98cd40141debf08dad41ec50/PLAN.md) conserva el estado histórico de los sprints. [PROGRESS.md](docs/PROGRESS.md) y [TESTING.md](TESTING.md) recogen las evidencias anteriores. Las casillas de esta propuesta representan criterios de la nueva versión que requieren verificación integrada.
