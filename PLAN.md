# MasterPilot — Plan de producto conversacional

**Fase 1 autorizada el 23 de diciembre de 2026.** La fase 2 queda aplazada hasta una decisión expresa.

## Filosofía de consultora

MasterPilot trabaja como un estudio profesional al que el cliente cuenta su idea. El cliente conoce su público, sus gustos y el resultado que quiere conseguir. Puede expresar todo eso sin saber definir el alcance, gestionar un repositorio ni diseñar una base de datos. El estudio combina consultoría, dirección creativa, diseño de producto, arquitectura, planificación y control de calidad en una sola conversación.

Por ejemplo, ante un creador que quiere jugar con su audiencia, descubrir cómo imagina un directo y qué podrán hacer sus seguidores. El estudio traduce esa intención en reglas de acceso, privacidad, arquitectura y pruebas. Si una elección tiene consecuencias visibles, explicar la experiencia con ejemplos. Resolver internamente los detalles profesionales y pedir por separado los permisos y gastos necesarios.

## Qué debe conseguir

Una persona sin conocimientos de programación describe una idea, entiende las decisiones que cambiarán su experiencia y puede comprobar qué va a recibir. MasterPilot descubre omisiones relevantes, resuelve las decisiones delegadas y entrega a un agente externo un proyecto que pueda implementar y verificar con una sola instrucción inicial.

La ventaja buscada frente a ChatGPT y Codex en modo Plan es **ir al grano y dejar el repositorio listo para empezar**. La entrevista se centra en decisiones creativas y comportamientos observables. MasterPilot resuelve la técnica y, con autorización, crea el repositorio privado con el encargo aprobado y la instrucción inicial.

## Diagnóstico comprobado

En [MasterPilot 1bc2481](https://github.com/pabloacinas/MasterPilot/tree/1bc248102787a6aa98cd40141debf08dad41ec50) hay dos recorridos independientes.

- La [pantalla principal](apps/web/src/main.tsx) abre el panel `project`, conserva datos en el navegador y llama a `newProject`, `questions`, `approve` y `documents` del [motor antiguo](packages/domain/src/engine.ts). Cada pregunta se convierte en un requisito, una tarea y una prueba. La secuencia de preguntas determina las dependencias.
- El [asistente](apps/web/src/ai-workspace.tsx) utiliza sesiones SQLite y dos operaciones de IA, descubrimiento y plan. Ya comparte instrucciones entre adaptadores, pero el [contrato actual](packages/contracts/src/ai.ts) solo exige descripciones breves de componentes, tareas y pruebas. El [exportador](apps/api/src/ai/export.ts) todavía genera instrucciones de planificación genéricas. Convertir ese panel en portada dejaría estos problemas abiertos.
- Las pruebas de [flujo principal](apps/web/tests/flow.spec.ts) y [conexiones](apps/web/tests/connections.spec.ts) recorren caminos distintos. Los 40 resultados previos acreditan comprobaciones parciales. Falta demostrar que la inteligencia interviene desde la primera idea y mejora el contenido entregado.
- La ruta de GitHub acepta archivos suministrados por el navegador. La aprobación y la procedencia deben comprobarse en el servidor para todas las entregas.

### Caso de regresión obligatorio — supervivencia por oleadas

En la [entrega d37925f](https://github.com/pabloacinas/zombies-prueba-masterpilot/tree/d37925f023fc731c3bc831e394f299465c51ac82), se reconstruyó el proyecto a partir de la idea, las decisiones, el identificador y la fecha de aprobación de `masterpilot.json`. El motor antiguo reprodujo **9 de 9 archivos** con los mismos identificadores de objeto Git, sin inferencia. La tarea T-02 pide resolver qué debe hacer el juego. P-02 repite la decisión delegada. Ninguna permite probar una oleada.

El defecto está en cómo se obtienen las decisiones. Una vez aprobadas, conviene que la generación de archivos sea reproducible. Una entrega nueva debe requerir una entrevista, una especificación y una revisión semántica con IA que queden registradas para esa versión.

## Dirección de producto

- Una sola conversación por proyecto. Inicio directo con la idea, acceso a proyectos y ajustes, resumen editable bajo demanda y entrega dentro de la misma conversación. Desaparecen el cuestionario principal y el botón para cambiar a otro asistente.
- Preguntar para ayudar a la persona a expresar sus intereses de negocio, sus prioridades creativas y el resultado que espera. La IA resuelve internamente las decisiones técnicas y complejas respetando las restricciones explícitas. Mostrar los detalles técnicos bajo demanda. Solicitar autorización antes de gastar, publicar o conceder permisos.
- Con **Decide tú**, MasterPilot puede definir también el alcance dentro de los objetivos y restricciones explícitos. Concretar qué entra en la primera versión, qué queda fuera y por qué. El usuario revisa esas elecciones al final y puede corregirlas. La delegación y la aprobación del plan nunca autorizan gastos ni permisos. Solicitar cada autorización por separado.
- Mantener la aplicación privada y local, el presupuesto sin gasto adicional, los encargos en español e inglés y las tres vías de entrega. Conservar el alcance general con validación inicial profunda en juegos y aplicaciones web.
- Priorizar ejemplos de uso y resultados observables. Incorporar bocetos controlados cuando ayuden a resolver una ambigüedad visual. El diseño debe describir la experiencia específica incluso sin boceto.
- Evitar un grafo independiente y una biblioteca exhaustiva de patrones como requisitos previos. Empezar con relaciones explícitas y versiones en SQLite. Incorporar documentación técnica oficial cuando una decisión dependa de compatibilidad, límites o versiones inciertas.

## Fase 1 — Producto funcional

Los hitos se ejecutan en orden tras acordar el plan. Cada uno termina con una demostración desde la interfaz, pruebas de regresión, actualización de evidencias y un commit estable. El primer recorrido completo debe existir antes de ampliar el diseño o añadir más tipos de proyecto.

### 1. Unificar el recorrido y cerrar las vías de entrega antiguas

- [x] Capturar como caso negativo la entrega de zombis y definir antes del cambio qué fallos debe detectar la nueva versión. Usar datos ficticios en CI.
- [x] Hacer que la entrada principal cree o reanude una única sesión persistente. El navegador presenta el estado y la API dirige entrevista, síntesis, revisión, aprobación y entrega.
- [x] Retirar el motor de preguntas y documentos antiguos de las nuevas sesiones. Conservar lectura y recuperación de borradores del navegador y sesiones SQLite anteriores. Ofrecer importar sus datos como antecedentes revisables, respetando los originales y evitando duplicados.
- [x] Guardar por operación la revisión de entrada, proveedor, modelo, versión de instrucciones, resultado validado y métricas disponibles. Separar simulaciones y pruebas de las sesiones de uso real.
- [x] Conservar el borrador ante falta de clave, cuota, desconexión o respuesta inválida. Permitir configurar, cambiar de proveedor o reintentar sin perder respuestas ni duplicar turnos. Impedir que un fallo genere una entrega genérica.

**Aceptación.** Playwright empieza en la portada, sin entrar en un asistente aparte. Una respuesta específica del proveedor de prueba cambia la siguiente pregunta y el paquete final. Con el proveedor desconectado, el borrador se recupera y la aprobación nueva queda bloqueada. Repetir manualmente con Gemini gratuito y comprobar la procedencia de la versión generada.

### 2. Diseñar la entrevista y la memoria del proyecto

- [x] Definir instrucciones comunes versionadas para el rol de arquitecto, lenguaje sencillo, intención, restricciones, preguntas, recomendaciones, delegación, rectificaciones, límites de autonomía, síntesis y revisión. Añadir instrucciones por operación y contratos de salida. Los adaptadores traducen el protocolo de cada proveedor.
- [x] Usar una memoria editable con objetivos, personas, recorridos, reglas, diseño, datos, restricciones, exclusiones, dudas y supuestos. Vincular cada decisión a su origen y registrar si está propuesta, confirmada, delegada, pendiente, en conflicto o sustituida.
- [x] Profundizar donde la respuesta ayude a precisar el plan. Identificar qué falta entender sobre el problema, a quién afecta, qué resultado se busca y cómo se reconocerá el éxito. Elegir la siguiente pregunta según lo que la persona ya ha contado, sin imponer una secuencia ni una cantidad fija.
- [x] Ante una decisión compleja, identificar qué preferencia del usuario falta conocer. Si varias soluciones sirven a la misma intención, el LLM elige y justifica la más adecuada. Si producen resultados distintos para el usuario, plantear una situación cotidiana y preguntar qué resultado prefiere.
- [x] Vincular cada respuesta relevante con la regla, prioridad o criterio de aceptación que concreta. Por ejemplo, si un restaurante quiere reducir las ausencias, preguntar qué debería ocurrir cuando un cliente no confirma a tiempo. Si prefiere liberar la mesa, concretar el plazo y comprobar que la mesa vuelve a estar disponible al vencerlo. El LLM elige cómo programar y verificar esa liberación.
- [x] Detectar información ya aportada y distinguir dudas bloqueantes de detalles reversibles. Terminar cuando pueda describirse y probarse el recorrido principal y las decisiones relevantes estén resueltas o delegadas con una elección concreta.
- [x] Al rectificar, conservar las decisiones ajenas al cambio, mostrar qué se ha modificado e invalidar únicamente las partes afectadas y la aprobación vigente. Proteger la sesión frente a respuestas tardías o revisiones simultáneas.

**Aceptación.** Dos conversaciones con la misma idea y respuestas diferentes producen preguntas y decisiones diferentes. Una descripción completa permite saltar preguntas. Al delegar el alcance, el usuario recibe una propuesta concreta sin tener que elegir tecnologías ni ratificar cada decisión intermedia. Una rectificación en la revisión final actualiza todo el encargo. Probar que delegar no concede permisos ni habilita gastos.

#### Formato acordado para cada pregunta de la entrevista

- [x] Presentar una pregunta en lenguaje sencillo y varias opciones concretas generadas a partir de la idea y de las respuestas anteriores. Explicar brevemente qué cambia con cada elección.
- [x] Marcar exactamente una opción como **Recomendada** y explicar por qué encaja en ese proyecto. La recomendación solo se registra como aceptada cuando el usuario la confirma.
- [x] Mostrar siempre debajo de las opciones un campo **Escribe tu respuesta**. Permitir responder solo con texto, combinar alternativas o matizar una selección sin tener que pulsar «Otra».
- [x] Mantener **Decide tú** como acción independiente. Guardar la respuesta completa y adaptar la siguiente pregunta a los matices introducidos.

**Aceptación.** En escritorio y móvil, comprobar que cada pregunta ofrece varias alternativas, una sola recomendación razonada y el campo libre visible. Probar selección directa, texto libre sin selección, selección con matices y delegación. Verificar que la siguiente pregunta y el encargo final respetan la respuesta enviada.

### 3. Simplificar la experiencia de principio a fin

- [x] Diseñar la conversación y la entrega con Impeccable y Frontend Design. Actualizar PRODUCT.md y DESIGN.md antes de implementar las pantallas. Mantener la navegación por teclado, los temas y el diseño adaptable.
- [x] Mostrar en cada momento qué se ha entendido, qué necesita respuesta y qué puede decidir MasterPilot. Permitir editar desde el resumen o el chat sin cambiar de proyecto. Dar acceso al historial sin obligar a leerlo entero.
- [x] Presentar al final un resumen editable en lenguaje cotidiano con ejemplos del resultado, funciones incluidas, exclusiones y motivos de las decisiones delegadas. Incluir bocetos vinculados a los requisitos cuando despejen una duda. Para API o terminal, mostrar entradas, salidas y errores.
- [x] Simplificar la entrega con una recomendación de uso, la instrucción inicial visible, vista previa de archivos y acciones directas para GitHub privado, ZIP y copia. Indicar el proveedor, los datos enviados y el uso de créditos antes de inferir.

**Aceptación.** Una persona sin experiencia técnica puede iniciar, corregir, reanudar, aprobar y entregar sin elegir frameworks ni leer JSON. Comprobar con una prueba de uso y revisar capturas, foco, accesibilidad, carga, errores y estados vacíos en escritorio, tablet y móvil.

### 4. Convertir las decisiones en un encargo ejecutable

- [x] Generar una especificación canónica versionada con escenarios normales y excepcionales, reglas, criterios observables y prioridad. Conservar identificadores estables al editar. Relacionar escenarios, decisiones, componentes, tareas y pruebas.
- [x] Producir por secciones el diseño funcional y visual, la arquitectura, los contratos, datos, seguridad, instalación y ejecución. Justificar las elecciones y comprobar que respetan la plataforma, el presupuesto y los requisitos. Ajustar el tamaño de las solicitudes al modelo y reanudar desde la última sección válida.
- [x] Generar hitos demostrables y tareas con resultado, dependencias reales, criterios de finalización y método de prueba. Incluir una primera versión utilizable y límites de alcance claros.
- [x] Derivar de la misma versión README, SPEC, ARCHITECTURE, PLAN, TASKS, AGENTS, TESTING, PROMPT y el manifiesto de trazabilidad. Generar DESIGN, DATABASE y API según las necesidades del proyecto. Excluir secretos e historial privado. Revisar lo que se compartirá antes de publicar.
- [x] Preparar una instrucción única que permita comenzar desde un repositorio o ZIP y un prompt autónomo para quien carezca de acceso a los archivos. Incluir cómo ejecutar, comprobar y registrar resultados y cuándo detenerse por un bloqueo real.
- [x] Ofrecer como entrega principal preparar GitHub directamente. Mostrar cuenta, nombre, visibilidad privada y archivos. Tras la autorización, crear el repositorio, escribir la versión aprobada, verificar el contenido publicado y devolver el enlace y la instrucción de arranque. Permitir reintentar un fallo parcial sin duplicar repositorios. Mantener ZIP y prompt disponibles sin conectar GitHub.

**Aceptación.** Si se intercambian las tareas o las pruebas entre el juego y una aplicación de reservas, la revisión detecta la incoherencia. Un cambio de plataforma llega a diseño, arquitectura, tareas y pruebas. Los tres formatos transmiten las mismas decisiones.

### 5. Exigir calidad semántica antes de aprobar

- [x] Mantener la validación de esquemas, referencias, cobertura obligatoria, duplicados y ciclos. Añadir comprobaciones de versión, secciones incompletas y decisiones delegadas sin resolver.
- [x] Ejecutar una revisión separada con IA sobre la intención original, las rectificaciones vigentes y el paquete candidato. Pedir que localice requisitos omitidos, contradicciones, texto intercambiable entre proyectos, decisiones inventadas, tareas vagas, pruebas circulares y dependencias inviables.
- [x] Exigir por hallazgo la evidencia, ubicación, gravedad, consecuencia y corrección propuesta. Corregir de forma acotada los problemas técnicos y volver a revisar. Preguntar al usuario solo por ambigüedades que cambien su intención. Si persiste un bloqueo o falla la revisión, guardar el trabajo y explicar cómo continuar.
- [x] Vincular el informe a la versión exacta revisada. Permitir aprobar únicamente una versión vigente sin bloqueos. Generar las tres entregas en el servidor a partir de esa versión aprobada. Rechazar archivos arbitrarios, versiones obsoletas o alteradas y operaciones de GitHub sin confirmación.

**Aceptación.** La entrega antigua de zombis debe suspender por falta de mecánicas y criterios comprobables aunque pase la validación estructural. Introducir también errores sutiles en paquetes correctos y verificar que se detectan. Conservar ejemplos válidos para comprobar falsos positivos. Una edición posterior obliga a revisar de nuevo.

### 6. Demostrar una ventaja frente a las alternativas

Prueba de aceptación del producto, previa a cualquier programa de investigación. Documentar los casos, criterios y reglas de comparación antes de ver los resultados.

- [x] Preparar el juego de zombis, una aplicación web con reglas y permisos y una herramienta sin interfaz gráfica. Incluir ideas ambiguas, rectificaciones y delegación. Mantener en reserva el enunciado de la herramienta hasta la evaluación para evitar optimizar solo para los ejemplos conocidos.
- [ ] Comparar MasterPilot, ChatGPT convencional y Codex en modo Plan con la misma idea inicial, respuestas disponibles, presupuesto y límite de tiempo. Documentar modelos y herramientas. Ocultar el origen y uniformar la presentación al evaluar los encargos.
- [ ] Revisar qué objetivo de negocio, preferencia creativa o regla funcional aclaró cada pregunta y dónde quedó reflejada en el encargo. Comparar dos entrevistas sobre el mismo producto con prioridades distintas y comprobar que cambian las preguntas, los requisitos y las pruebas pertinentes. Detectar preguntas repetidas y elecciones técnicas trasladadas al usuario. Evaluar aparte las autorizaciones de gastos y permisos.
- [ ] Medir el tiempo activo y los pasos manuales desde la idea hasta disponer de un repositorio utilizable, incluidos copiar archivos, organizar documentos o completar instrucciones. Verificar que se conservan los requisitos críticos y que el agente puede empezar sin reconstruir el encargo.
- [ ] Entregar cada resultado al mismo agente ejecutor en entornos limpios y con una única instrucción equivalente. Comprobar el resultado ejecutable con pruebas preparadas previamente. Usar cuentas y recursos autorizados dentro del presupuesto. Si falta acceso a una alternativa, dejar la comparación pendiente.
- [x] Probar también el recorrido real hasta ZIP, prompt y repositorio GitHub privado autorizado. Validar instalación limpia, recuperación de datos y documentación local.

**Criterio de aceptación propuesto.** Frente a cada alternativa, mostrar con ejemplos qué preguntas técnicas o redundantes se evitaron y qué decisiones creativas o funcionales se concretaron. Verificar que el usuario puede pasar de aprobar el alcance a abrir el repositorio privado preparado sin montar los archivos a mano. Comparar el esfuerzo total y la fidelidad al encargo. Si se omiten requisitos críticos, una entrevista más corta no acredita una mejora. Documentar los empates y las ventajas que aún falte demostrar.

### Estado de la verificación del 23 de diciembre

Las casillas de los hitos 1 a 5 registran la funcionalidad incorporada. La aceptación con una persona sin experiencia técnica y la comparación del hito 6 siguen abiertas. La [bitácora de pruebas](TESTING.md) distingue los datos simulados de las comprobaciones con Gemini y GitHub. La publicación del juego corresponde a una versión revisada anterior a los últimos ajustes del evaluador.

- [x] Comprobar la entrega del juego, el cambio de prioridad en reservas, la herramienta de terminal en inglés y el rechazo de tareas o pruebas intercambiadas.
- [x] Verificar que un cambio limitado al texto conserva el trabajo técnico y exige otra revisión. Cuando el impacto es incierto se vuelve a generar desde la especificación. La memoria conserva las revisiones anteriores.
- [ ] Observar a una persona sin experiencia técnica mientras completa la entrega y recoger sus dificultades. Medir tiempos y fidelidad con las tres alternativas en sesiones independientes. Mantener congeladas las entradas y contrastar los resultados ejecutables antes de afirmar una ventaja.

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

## Acuerdos de producto

| Decisión | Estado y criterio |
|---|---|
| ¿Cuándo preguntar? | **Acordado.** Cuando ayude a profundizar en la idea, entender los intereses de negocio o precisar la experiencia y el comportamiento esperado. El LLM resuelve las decisiones técnicas y complejas incluso sin delegación expresa. |
| ¿Qué ocurre si delega? | **Acordado.** MasterPilot puede definir el alcance y presentarlo para revisión final. Gastos y permisos se confirman por separado. |
| ¿Qué software validar primero? | **Acordado.** Software general con pruebas profundas en juegos y aplicaciones web. |
| ¿Qué se revisa antes de entregar? | **Acordado.** Resumen editable, ejemplos y bocetos cuando aclaren dudas. |
| ¿Qué demostraría una ventaja clara? | **Acordado.** Entrevista directa, centrada en decisiones creativas y funcionales, y preparación del repositorio desde MasterPilot. |

El [plan anterior con su checklist](https://github.com/pabloacinas/MasterPilot/blob/1bc248102787a6aa98cd40141debf08dad41ec50/PLAN.md) conserva el estado histórico de los sprints. [PROGRESS.md](docs/PROGRESS.md) y [TESTING.md](TESTING.md) recogen la evidencia actual y los criterios pendientes.
