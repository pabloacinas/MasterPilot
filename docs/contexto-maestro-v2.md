# MasterPilot — Contexto maestro del proyecto

**Versión 2 · 22 de diciembre de 2026**  
**Estado** — Visión y alcance definidos. Quedan por concretar la primera versión, la arquitectura interna de MasterPilot y el protocolo experimental. Todavía no se ha elegido el stack ni se ha iniciado la implementación.

Este documento sustituye al contexto inicial de Dot. Recoge las decisiones de Pablo y distingue las propuestas técnicas que aún deben validarse. Puede utilizarse como única fuente de contexto para retomar el proyecto.

## 1. Qué es MasterPilot

MasterPilot prepara el **paso cero del desarrollo de software con IA**. Una persona describe una idea en lenguaje natural, aunque todavía la tenga a medias. MasterPilot le ayuda a descubrir qué quiere, resuelve la parte técnica y deja el proyecto preparado para que su agente de confianza lo implemente.

La experiencia deseada termina con un repositorio listo para abrir en Codex u otro agente compatible. Al usuario debería bastarle una instrucción como esta.

> Lee AGENTS.md e implementa el plan del repositorio. Respeta las decisiones aprobadas, ejecuta las pruebas indicadas y registra los resultados.

**Decisión que sustituye a la propuesta inicial de Dot.** MasterPilot asume el análisis funcional, la arquitectura técnica del producto, la planificación, la organización de agentes y la documentación. El agente externo recibe esas decisiones y ejecuta el plan. También debe existir una vía de entrega mediante un prompt maestro autocontenido. Queda por decidir en qué orden se incorporan ambas vías.

Al entregar el plan termina la intervención activa de MasterPilot. Con autorización, podrá observar las primeras iteraciones y evaluar sus predicciones. Quedan fuera del alcance dirigir continuamente a los agentes, reasignarles tareas durante la ejecución, modificar el código del producto o corregir automáticamente el plan a mitad del experimento.

## 2. A quién sirve y qué problema resuelve

El usuario principal tiene poca experiencia informática y quiere delegar el desarrollo. Puede explicar el problema que quiere solucionar, pero quizás desconoce qué decisiones faltan, cómo anticipar casos excepcionales o cómo transmitir su idea a una IA. También puede servir a personas con experiencia que quieran reducir el tiempo dedicado a preparar encargos.

La dificultad central es conseguir que el producto construido se parezca a lo que la persona imaginaba. Un plan técnicamente impecable puede fracasar si parte de una interpretación equivocada.

La alternativa de referencia es mantener una buena conversación con ChatGPT y pedirle que prepare el proyecto. MasterPilot tendrá que demostrar que ayuda a descubrir decisiones relevantes, reduce el esfuerzo del usuario o mejora la fidelidad y autonomía de la implementación. La longitud del prompt y el número de documentos generados dicen poco sobre el valor aportado.

## 3. Experiencia de usuario acordada

1. **Idea inicial.** El usuario explica con sus palabras qué quiere conseguir, para quién y en qué situación se utilizará el producto.
2. **Entrevista adaptativa.** MasterPilot distingue lo confirmado, las dudas, las contradicciones y las suposiciones. Pregunta primero por las decisiones que más cambiarían el resultado. Aprovecha las respuestas anteriores y evita repetir preguntas.
3. **Descubrimiento guiado.** Ofrece ejemplos, alternativas comprensibles y una recomendación cuando el usuario duda. Permite responder libremente, delegar una decisión o rectificarla. Los bocetos y las previsualizaciones son una posible ayuda cuando las palabras resulten insuficientes.
4. **Validación del producto.** Resume qué podrá hacer cada persona, qué ocurrirá en situaciones excepcionales, qué quedará fuera de la primera versión y cómo se sabrá si funciona. El usuario puede corregir la interpretación antes de cerrar el encargo.
5. **Preparación técnica.** MasterPilot elige y justifica las tecnologías, define la arquitectura, organiza el trabajo y establece pruebas. Pregunta por presupuesto, herramientas disponibles y restricciones reales en términos sencillos. Deja los detalles técnicos accesibles para quien quiera revisarlos.
6. **Entrega.** Genera el repositorio autorizado o el prompt portable, explica qué está preparado e indica la acción mínima para empezar con el agente elegido.

### Ejemplo de una conversación útil

Una persona pide una aplicación para atender reservas de restaurantes por teléfono y WhatsApp. MasterPilot averigua si la reserva se confirma automáticamente y qué ocurre si no hay mesa. Puede proponer ofrecer otra hora, apuntar al cliente en espera o derivarlo a una persona.

Si el usuario elige ofrecer otra hora, queda por aclarar si el cliente debe aceptarla expresamente. Esa respuesta puede cambiar el producto mucho más que preguntar por el motor de base de datos.

Ejemplo de trazabilidad si el usuario exige aceptación expresa:

| Elemento | Resultado |
|---|---|
| Decisión D-01 | El cliente debe aceptar el horario alternativo. |
| Requisito R-01 | Proponer otra hora deja la reserva pendiente de confirmación. |
| Tarea T-01 | Implementar el mismo comportamiento en teléfono y WhatsApp. |
| Prueba P-01 | Si el cliente rechaza la alternativa, no queda una reserva confirmada. |
| Evidencia | Resultado de P-01 asociado a la versión evaluada del código. |

Este ejemplo ilustra el método. La aplicación de reservas no se ha elegido como primer caso experimental.

## 4. Qué debe quedar preparado

La especificación aprobada será la referencia común para el diseño, las tareas y la evaluación. Conviene conservar qué decidió el usuario, qué delegó, qué recomendó MasterPilot y qué sigue pendiente. Si cambia una decisión, se revisarán las partes afectadas antes de entregar el proyecto.

Hay dos arquitecturas distintas que MasterPilot debe resolver.

- **Arquitectura del producto.** Componentes, tecnologías, interfaces, datos, dependencias, restricciones, riesgos, pruebas y despliegue cuando proceda.
- **Organización de los agentes.** Agente principal, especialistas o revisores si aportan valor, responsabilidades, orden de ejecución, trabajo paralelo, entregables, coordinación y condiciones para dar una tarea por terminada.

La organización debe ajustarse al acceso real del usuario. Hay que distinguir la capacidad de un modelo de las herramientas disponibles en la aplicación, CLI o API desde la que se usa. Comprobar si puede leer y escribir en GitHub, ejecutar pruebas, compilar y delegar tareas. Si el entorno no admite subagentes o exige que el usuario copie mensajes entre ellos, valorar un único agente que trabaje por fases. No asignar roles fijos a marcas de IA.

### Documentación propuesta para el repositorio

| Archivo | Función |
|---|---|
| `README.md` | Explicar el objetivo, el estado inicial y cómo poner en marcha la implementación. |
| `SPEC.md` | Recoger usuarios, alcance, comportamientos, restricciones y criterios de aceptación. |
| `ARCHITECTURE.md` | Describir componentes, interfaces, decisiones técnicas y motivos. |
| `PLAN.md` | Ordenar las fases, los hitos y la verificación de cada entrega. |
| `TASKS.md` | Vincular tareas con requisitos, dependencias, responsables y pruebas. |
| `AGENTS.md` | Dar instrucciones de ejecución, coordinación, trazabilidad y gestión de bloqueos. |
| `DESIGN.md`, `DATABASE.md`, `API.md` | Detallar diseño visual, datos y contratos cuando el proyecto los necesite. |
| `TESTING.md` | Definir cómo verificar el producto y qué evidencias conservar. |

Los nombres son orientativos. Incluir estructura inicial, decisiones de arquitectura, reglas de ramas y revisiones, pruebas o workflows de GitHub Actions solo cuando aporten valor. El prompt exportable debe preservar las decisiones y el plan aunque el usuario no conecte GitHub.

## 5. Profundidad técnica de MasterPilot

Pablo quiere una experiencia sencilla respaldada por ingeniería suficiente para un portfolio profesional y un posible TFM. Las siguientes son líneas de diseño candidatas. Su inclusión dependerá del problema que resuelvan y de resultados medibles.

- **Entrevista con memoria estructurada.** Extraer requisitos del lenguaje natural y mantener el estado de cada decisión. Priorizar preguntas por su impacto y por la incertidumbre que resuelven. Evaluar si cada pregunta aporta información útil.
- **Relaciones y coherencia.** Representar vínculos entre decisiones, requisitos, componentes, tareas y pruebas. Un grafo y reglas de validación permitirían detectar requisitos sin cobertura, dependencias circulares o contradicciones entre documentos.
- **Diseño técnico fundamentado.** Combinar razonamiento, restricciones verificables y, si resulta útil, recuperación de documentación y patrones técnicos mediante RAG. Registrar por qué se eligió una alternativa.
- **Selección de agentes.** Mantener un catálogo fechado de capacidades y accesos. Descartar configuraciones inviables y comparar las restantes según calidad, consumo, tiempo y coste de coordinación.
- **Generación y verificación.** Producir documentos desde una representación común. Comprobar automáticamente referencias, cobertura y consistencia antes de publicar.
- **Evaluación experimental.** Recibir eventos, relacionar ejecuciones con predicciones, construir un conjunto de datos versionado y validar los modelos con proyectos nuevos.

Una comprobación útil antes de la entrega sería localizar cualquier requisito obligatorio que carezca de tarea o de criterio de aceptación. La complejidad interna debe mejorar la experiencia o permitir evaluar una hipótesis concreta.

## 6. Observación pasiva y trazabilidad

Pablo propone autorizar a MasterPilot sobre el repositorio para comparar automáticamente sus predicciones con el prototipo o las primeras iteraciones. Él realizará las pruebas iniciales como investigador. El usuario final no debería tener que rellenar informes ni recopilar métricas a mano.

### Antes de implementar

Guardar una versión fechada del encargo, plan, arquitectura, configuración de agentes, presupuesto, criterios de éxito y predicciones. Conservar la referencia original fuera del alcance de edición del ejecutor. Identificar proyecto, versión del plan, ejecución y revisión inicial de Git. Fijar de antemano el hito de evaluación y las condiciones de parada.

### Durante la ejecución

Una GitHub App con permisos limitados a los repositorios autorizados podría recibir eventos de cambios y ejecuciones de GitHub Actions. Separar los permisos de preparación del repositorio de los necesarios para observarlo después.

Se propone incluir en `AGENTS.md` un protocolo para registrar tareas iniciadas y completadas, pruebas ejecutadas, reintentos, bloqueos y desviaciones. Una carpeta opcional `.masterpilot/` podría contener identificadores, requisitos, plan estructurado y referencias a los registros. Evitar volcar conversaciones, secretos o trazas privadas al repositorio.

| Fuente | Qué permite observar | Límite |
|---|---|---|
| GitHub | Commits, cambios, revisiones y tiempos de eventos | No revela por sí solo el consumo del modelo ni el tiempo efectivo de trabajo. |
| Pruebas y compilaciones | Resultados verificables ligados a una revisión | Solo cubren los comportamientos que se comprueban. |
| Registro del agente | Tareas, intentos, decisiones y bloqueos declarados | Es información declarada que conviene contrastar. |
| Telemetría del entorno | Tokens y duración cuando la herramienta los expone | La disponibilidad depende del proveedor y del modo de acceso. |

Investigar `codex exec --json` como fuente de uso en ejecuciones controladas con CLI. Verificar aparte qué datos se obtienen desde Android y la nube. Una instrucción en `AGENTS.md` no concede acceso a métricas internas. Registrar la procedencia y distinguir valores medidos, declarados, estimados y desconocidos. Un dato ausente nunca equivale a cero.

### Al alcanzar el hito

Comparar lo previsto con lo observado para esa revisión concreta. Informar de requisitos cumplidos, fallos, desviaciones, intervenciones, duración y consumo disponible. Separar problemas de interpretación, planificación, ejecución e infraestructura. Cuando la causa sea incierta, conservar la incertidumbre.

La evaluación servirá para mejorar versiones futuras. Durante el ensayo, MasterPilot no alterará el plan ni ayudará al agente a resolver fallos. La autorización para observar un repositorio debe distinguirse del permiso para reutilizar sus datos en entrenamiento o publicación.

## 7. Investigación y protocolo experimental propuesto

**Pregunta principal** — ¿En qué medida una entrevista adaptativa y una especificación técnica preparada por MasterPilot permiten obtener un prototipo fiel a la intención del usuario, con menos intervención humana y un consumo razonable?

**Pregunta predictiva** — ¿Podemos anticipar el consumo y la probabilidad de éxito de diferentes configuraciones de agentes con suficiente precisión para elegir mejor que con una regla sencilla?

### Comparación inicial

| Grupo | Preparación previa a la implementación |
|---|---|
| A | El agente recibe directamente la idea inicial. |
| B | Una conversación convencional con ChatGPT produce el plan. |
| C | MasterPilot realiza la entrevista y prepara el proyecto. |

Pablo actuará como usuario durante el descubrimiento y como observador durante la ejecución. Preparar una ficha privada con la intención original, las respuestas a posibles preguntas y los criterios de aceptación antes de iniciar cada caso. Así se podrá detectar si MasterPilot perdió un requisito importante aunque el agente haya cumplido todo el plan generado.

Partir de la misma idea y ofrecer respuestas equivalentes cuando se pregunte por el mismo aspecto. Mantener comparables el agente ejecutor, su versión, las herramientas, el entorno inicial, los límites y el presupuesto. Repetir las ejecuciones en entornos independientes. Medir por separado la preparación y la implementación, además del coste total. En un ensayo posterior, dar a todos la misma especificación para aislar el efecto de la selección de agentes.

**Regla de autonomía.** La entrevista, la autorización inicial y el lanzamiento forman parte de la preparación. Desde el arranque, Pablo dejará que el agente siga el plan sin aportarle pistas, correcciones, cambios de código ni instrucciones adicionales. Registrar solicitudes de ayuda, bloqueos, permisos sobrevenidos y cualquier intervención efectiva. Definir antes de empezar cómo se clasifican fallos externos y ejecuciones incompletas. Conservar también los intentos fallidos.

### Métricas candidatas

- **Tasa de éxito autónomo** = 100 × ejecuciones que cumplen los criterios obligatorios dentro del presupuesto y sin ayuda humana / total de ejecuciones evaluadas. Publicar también los recuentos por grupo.
- **Fidelidad a la intención** — requisitos originales satisfechos, omitidos o mal interpretados. Evaluar aspectos subjetivos con una rúbrica definida antes del ensayo.
- **Esfuerzo del usuario** — tiempo de preparación, preguntas respondidas, aclaraciones y trabajo manual de coordinación.
- **Calidad técnica** — pruebas de aceptación independientes, compilación, errores y desviaciones relevantes. Los commits y el volumen de código aportan contexto.
- **Eficiencia y predicción** — duración, reintentos, consumo observable y diferencia entre predicción y resultado. Informar de la cobertura de las mediciones.

Una mejora frente a la idea directa puede deberse simplemente a haber hecho preguntas. La comparación con una buena conversación de ChatGPT es esencial para saber si compensa utilizar MasterPilot. Los ensayos de Pablo permitirán estudiar viabilidad y rendimiento técnico. Para afirmar que la experiencia resulta sencilla a personas sin perfil técnico habrá que probarla también con ellas.

## 8. Datos y aprendizaje automático

Crear registros por proyecto, ejecución y tarea. Para predecir antes de empezar, utilizar solo información disponible en ese momento, como alcance, dependencias previstas, integraciones, contexto inicial, herramientas, modelo y configuración de agentes. Reservar los archivos realmente modificados, reintentos y resultados para la evaluación posterior.

Separar tokens de entrada, salida, caché y razonamiento cuando el proveedor los exponga sin duplicar recuentos. Medir la variación de cuota de suscripción únicamente en ventanas comparables y sesiones aisladas. No presuponer una equivalencia universal entre tokens, tiempo, dinero y porcentaje de cuota.

Empezar con reglas simples, medianas por tipo de tarea y regresión. Comparar después modelos regularizados, árboles o boosting si hay datos suficientes. Separar entrenamiento, validación y prueba por proyecto o familia para evitar que variantes del mismo caso inflen el rendimiento. Medir error absoluto medio, cobertura de intervalos y calibración de probabilidades según el objetivo.

Versionar datos y modelos. Validar cualquier mejora en casos reservados antes de incorporarla. Inicialmente habrá pocas observaciones y las estimaciones deberán reflejarlo. Un resultado negativo también es útil si el experimento permite explicar sus límites.

## 9. Contexto de Pablo y recursos

Pablo trabaja como ingeniero de software full stack junior y cursa un máster de IA. Quiere aprovechar las vacaciones de Navidad para construir un proyecto profesional de GitHub y CV, aprender sobre agentes y ML aplicado y explorar una posible línea de TFM. Sus pruebas con VECTORFALL y Become a Legend motivaron la idea al mostrarle las dificultades de repartir tareas, compartir contexto y conseguir que la IA materialice lo imaginado.

Dispone de ChatGPT Plus, Codex según disponibilidad, Google AI Pro/Gemini y GitHub. Prioriza Android y la nube. Su PC tiene una GTX 1650 Ti de 4 GB de VRAM. No asumir créditos, acceso por API, infraestructura de GPU adicional ni capacidad para conectar automáticamente suscripciones entre sí. No contratar servicios ni generar gastos sin autorización.

Se recomienda conversar en español, valorar documentación pública en inglés y utilizar GitHub como referencia del proyecto cuando se cree. Para el portfolio interesa una demostración verificable, pruebas reproducibles, comparación experimental, datos que puedan compartirse e informe con limitaciones. El nombre elegido es MasterPilot. El dominio y la marca siguen pendientes de verificación antes de cualquier uso comercial.

## 10. Cómo retomar el trabajo

La siguiente conversación debe concretar el alcance de la primera versión y diseñar el experimento antes de empezar a programar. Conviene resolver primero estas cuestiones.

1. ¿Qué primer tipo de proyecto permitirá observar si la entrevista mejora el resultado y verificarlo con pruebas independientes?
2. ¿Cómo será la experiencia desde Android y qué verá el usuario antes de aprobar el proyecto? Se ha propuesto una web adaptable.
3. ¿Qué parte del flujo de GitHub y de la exportación del prompt estará disponible en la primera versión?
4. ¿Qué telemetría se puede obtener realmente con las cuentas actuales y qué parte requiere un entorno controlado?
5. ¿Cuántos casos y repeticiones caben en el presupuesto disponible? ¿Qué condiciones definirán éxito, bloqueo y fin de la ejecución?
6. ¿Qué componentes necesitan un LLM, cuáles se resolverán con reglas y qué decisiones sobre stack, licencia y visibilidad del repositorio debe tomar Pablo?

La prioridad es demostrar el recorrido completo desde una idea ambigua hasta un prototipo evaluable. El entrenamiento avanzado y las ampliaciones de TFM dependerán de la evidencia obtenida. No hay resultados experimentales todavía.

### Referencias de partida

- [GitHub Spec Kit](https://github.github.com/spec-kit/) para desarrollo guiado por especificaciones.
- [Eventos de webhooks de GitHub](https://docs.github.com/es/webhooks/webhook-events-and-payloads) y [evaluación de habilidades con Codex](https://developers.openai.com/blog/eval-skills) para explorar instrumentación.
- [RouteLLM](https://arxiv.org/abs/2406.18665), [FrugalGPT](https://arxiv.org/abs/2305.05176) y [AdaCoder](https://arxiv.org/abs/2504.04220) como antecedentes para investigar selección de modelos y planificación. Revisar la literatura antes de atribuir novedad científica al proyecto.
