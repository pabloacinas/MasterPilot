export type Status = "confirmed" | "delegated";
export type Decision = { id: string; value: string; status: Status };
export type Project = {
  version: 1;
  id: string;
  idea: string;
  decisions: Record<string, Decision>;
  approvedAt: string | null;
  createdAt: string;
};
export type Question = {
  id: string;
  label: string;
  title: string;
  reason: string;
  placeholder: string;
  options?: string[];
  recommendation: string;
  stage: "product" | "technical";
};
const booking = (idea: string) => /reserv|cita|turno|agenda/i.test(idea);
const shared = (idea: string) =>
  /equipo|cliente|usuario|reserv|cuenta|whatsapp|tel[eé]fono|compart/i.test(
    idea,
  );
export function newProject(idea: string): Project {
  const trimmed = idea.trim();
  if (!trimmed) throw new Error("Describe tu idea para empezar.");
  return {
    version: 1,
    id: crypto.randomUUID(),
    idea: trimmed,
    decisions: {},
    approvedAt: null,
    createdAt: new Date().toISOString(),
  };
}
export function questions(project: Project): Question[] {
  const result: Question[] = [
    {
      id: "audience",
      label: "Quién lo usará",
      title: "¿Quién utilizará tu proyecto?",
      reason:
        "Entender a las personas y dónde usarán el producto ayuda a decidir qué necesitan de verdad.",
      placeholder:
        "Por ejemplo, personas que trabajan en un comercio y quieren ahorrar tiempo…",
      options: ["Solo yo", "Un equipo pequeño", "Mis clientes o el público"],
      recommendation:
        "Empezar con una persona responsable y validar sus necesidades antes de ampliar a otros perfiles.",
      stage: "product",
    },
    {
      id: "workflow",
      label: "Qué debe hacer",
      title: "¿Qué debería poder hacer esa persona de principio a fin?",
      reason:
        "Describe el resultado principal con tus palabras. Lo convertiremos en un recorrido que se pueda implementar y probar.",
      placeholder: "Primero la persona… Después… Al final…",
      recommendation:
        "Priorizar el recorrido principal descrito en la idea; concretar entrada, resultado y acción de cierre antes de implementar.",
      stage: "product",
    },
  ];
  if (booking(project.idea)) {
    result.push({
      id: "availability",
      label: "Disponibilidad",
      title: "¿Qué ocurre si no hay disponibilidad?",
      reason:
        "Resolver esta situación cambia el comportamiento de la reserva y evita que se prometan horarios imposibles.",
      placeholder: "Describe cómo resolverías estas situaciones…",
      options: [
        "Ofrecer otra hora",
        "Apuntar a la persona en lista de espera",
        "Derivar a una persona responsable",
      ],
      recommendation:
        "Ofrecer otra hora si existe y permitir cancelar si no hay ninguna alternativa.",
      stage: "product",
    });
    if (
      /otra hora|alternativ|otro horario/i.test(
        project.decisions.availability?.value ?? "",
      )
    ) {
      result.push({
        id: "confirmation",
        label: "Confirmación",
        title: "¿Hay que aceptar expresamente el horario alternativo?",
        reason:
          "Esto determina cuándo existe una reserva confirmada y cuándo debe mantenerse pendiente.",
        placeholder: "Explica cuándo se considera confirmada…",
        options: [
          "Sí, solo confirmar tras su aceptación",
          "Confirmar automáticamente el horario alternativo",
        ],
        recommendation:
          "Exigir aceptación expresa; mantener la reserva pendiente hasta entonces.",
        stage: "product",
      });
    }
  } else {
    result.push({
      id: "exceptions",
      label: "Situaciones excepcionales",
      title: "¿Qué debería ocurrir si algo sale mal?",
      reason:
        "Piensa en datos incorrectos, errores o una acción que no se pueda completar.",
      placeholder: "Si sucede… el producto debería…",
      recommendation:
        "Mostrar una explicación clara, conservar el trabajo cuando sea posible y permitir corregir o reintentar sin duplicados.",
      stage: "product",
    });
  }
  if (
    shared(project.idea) ||
    /equipo|cliente|p[uú]blico/i.test(project.decisions.audience?.value ?? "")
  ) {
    result.push({
      id: "roles",
      label: "Permisos y datos",
      title: "¿Quién puede ver o modificar la información?",
      reason:
        "Cuando varias personas utilizan el producto, sus permisos y los datos compartidos necesitan una regla clara.",
      placeholder:
        "Por ejemplo, solo quien gestiona el negocio puede modificar…",
      recommendation:
        "Aplicar acceso mínimo por función y definir qué datos pertenecen a cada persona antes de compartirlos.",
      stage: "product",
    });
  }
  result.push(
    {
      id: "scope",
      label: "Límites de la primera versión",
      title: "¿Qué dejarías fuera de la primera versión?",
      reason:
        "Fijar un límite ayuda a que el agente termine un producto útil y evita ampliar el alcance sin control.",
      placeholder: "Por ahora no necesito…",
      recommendation:
        "Excluir optimizaciones avanzadas, personalización secundaria y funciones ajenas al recorrido principal.",
      stage: "product",
    },
    {
      id: "success",
      label: "Cómo sabremos que funciona",
      title: "¿Qué tendría que pasar para que dijeras «funciona»?",
      reason:
        "Esta respuesta se convierte en una condición de aceptación del encargo.",
      placeholder: "Consideraré que funciona cuando…",
      recommendation:
        "Completar el recorrido principal de principio a fin, verificar casos excepcionales y comprobar que el resultado coincide con la especificación aprobada.",
      stage: "product",
    },
    {
      id: "platform",
      label: "Dónde se utilizará",
      title: "¿Desde dónde se debería poder utilizar?",
      reason:
        "Esto ayuda a elegir tecnologías compatibles con las personas y sus dispositivos.",
      placeholder: "Describe qué dispositivos necesitas…",
      options: [
        "Navegador en móvil y ordenador",
        "Aplicación móvil instalada",
        "Programa de escritorio",
      ],
      recommendation:
        "Una web adaptable para móvil y ordenador, siempre que cubra el uso principal.",
      stage: "technical",
    },
    {
      id: "budget",
      label: "Presupuesto y datos",
      title: "¿Hay algún límite de dinero, datos o infraestructura?",
      reason:
        "Puedes combinar varias restricciones escribiendo todos tus límites. Así evitamos tecnologías que dependan de recursos no disponibles.",
      placeholder:
        "Por ejemplo, sin gastos adicionales y debe funcionar sin conexión…",
      options: [
        "Sin gastos adicionales",
        "Puedo pagar servicios si son necesarios",
        "Debe funcionar sin conexión",
      ],
      recommendation:
        "Priorizar herramientas disponibles y gratuitas; pedir autorización antes de contratar servicios o enviar datos a terceros.",
      stage: "technical",
    },
    {
      id: "access",
      label: "Agente de implementación",
      title: "¿Con qué agente y herramientas vas a implementarlo?",
      reason:
        "La organización del trabajo dependerá de qué acceso real tiene el agente a archivos, Git y pruebas.",
      placeholder:
        "Por ejemplo, Codex en mi ordenador, con acceso al repositorio…",
      options: [
        "Codex con acceso a archivos y terminal",
        "Otro agente con acceso a archivos y terminal",
        "Chat sin acceso directo a archivos",
      ],
      recommendation:
        "Usar un agente principal con acceso a archivos y pruebas; confirmar capacidades antes de delegar trabajo.",
      stage: "technical",
    },
  );
  return result;
}
export function answer(
  project: Project,
  id: string,
  value: string,
  status: Status = "confirmed",
): Project {
  const question = questions(project).find((q) => q.id === id);
  if (!question)
    throw new Error("Esta pregunta ya no forma parte del encargo.");
  const text = status === "delegated" ? question.recommendation : value.trim();
  if (!text) throw new Error("Escribe una respuesta para continuar.");
  const next = {
    ...project,
    approvedAt: null,
    decisions: { ...project.decisions, [id]: { id, value: text, status } },
  };
  const actual = new Set(questions(next).map((q) => q.id));
  next.decisions = Object.fromEntries(
    Object.entries(next.decisions).filter(([key]) => actual.has(key)),
  );
  return next;
}
export function pending(project: Project): Question[] {
  return questions(project).filter((q) => !project.decisions[q.id]);
}
export function approve(project: Project): Project {
  if (pending(project).length)
    throw new Error("Resuelve las decisiones pendientes antes de aprobar.");
  return { ...project, approvedAt: new Date().toISOString() };
}
export function architecture(project: Project) {
  const values = Object.values(project.decisions)
    .map((d) => d.value)
    .join(" ");
  const platform = project.decisions.platform?.value ?? "Pendiente";
  const client = /web|navegador/i.test(platform)
    ? "Una web adaptable que se pueda abrir desde el navegador del móvil y el ordenador. Para quien implemente: TypeScript y una estructura modular."
    : /m[oó]vil instalada/i.test(platform)
      ? "Aplicación móvil con un toolkit multiplataforma, sujeto a validar APIs nativas y distribución."
      : "Aplicación compatible con el dispositivo solicitado; validar el sistema operativo y sus requisitos.";
  const data =
    shared(project.idea) ||
    /equipo|cliente|compart|p[uú]blico|cuentas/i.test(values)
      ? "Si varias personas comparten datos, evaluar un servidor y un almacenamiento común con permisos de acceso. Justificar proveedor y permisos antes de conectar cuentas."
      : "Comenzar con datos locales si el recorrido lo permite; añadir persistencia compartida solo cuando exista una necesidad documentada.";
  const access = project.decisions.access?.value ?? "";
  const agent = /chat sin acceso/i.test(access)
    ? "Un agente por fases; entregar archivos mediante el prompt autocontenido y verificar manualmente los cambios y pruebas."
    : "Un agente principal que implemente y ejecute pruebas. Delegar revisiones únicamente si el entorno confirma esa capacidad.";
  return {
    client,
    data,
    agent,
    constraint: project.decisions.budget?.value ?? "Pendiente",
  };
}
export type Requirement = {
  id: string;
  decisionId: string;
  text: string;
  label: string;
  criterion: string;
};
export type Task = {
  id: string;
  requirementId: string;
  text: string;
  testId: string;
  dependsOn: string[];
};
export type AcceptanceTest = {
  id: string;
  requirementId: string;
  criterion: string;
};
const numbered = (prefix: string, index: number) =>
  prefix + "-" + String(index + 1).padStart(2, "0");
function criterion(question: Question, decision: Decision) {
  if (
    question.id === "confirmation" &&
    /aceptaci[oó]n|aceptar/i.test(decision.value) &&
    !/autom[aá]tica/i.test(decision.value)
  ) {
    return "Dado un horario alternativo, al rechazarlo o no aceptarlo no debe existir una reserva confirmada; al aceptarlo explícitamente debe confirmarse una sola vez.";
  }
  return (
    "Demostrar con evidencia que se cumple la decisión de " +
    question.label.toLowerCase() +
    ": " +
    decision.value
  );
}
export function generatePlan(project: Project) {
  if (!project.approvedAt || pending(project).length)
    throw new Error("Aprueba el encargo antes de generar la entrega.");
  const ordered = questions(project);
  const requirements: Requirement[] = ordered.map((q, index) => {
    const decision = project.decisions[q.id];
    return {
      id: numbered("R", index),
      decisionId: decision.id,
      label: q.label,
      text: decision.value,
      criterion: criterion(q, decision),
    };
  });
  const tests: AcceptanceTest[] = requirements.map((req, index) => ({
    id: numbered("P", index),
    requirementId: req.id,
    criterion: req.criterion,
  }));
  const tasks: Task[] = requirements.map((req, index) => ({
    id: numbered("T", index),
    requirementId: req.id,
    text:
      "Resolver e implementar " +
      req.label.toLowerCase() +
      " según " +
      req.id +
      ".",
    testId: tests[index].id,
    dependsOn: index ? [numbered("T", index - 1)] : [],
  }));
  const plan = {
    schemaVersion: 1,
    projectId: project.id,
    approvedAt: project.approvedAt,
    idea: project.idea,
    decisions: ordered.map((q) => project.decisions[q.id]),
    architecture: architecture(project),
    requirements,
    tasks,
    tests,
  };
  validatePlan(plan);
  return plan;
}
export function validatePlan(plan: {
  requirements: Requirement[];
  tasks: Task[];
  tests: AcceptanceTest[];
  decisions: Decision[];
}) {
  const requirements = new Set(plan.requirements.map((r) => r.id));
  const tasks = new Map(plan.tasks.map((t) => [t.id, t]));
  const tests = new Map(plan.tests.map((t) => [t.id, t]));
  const decisions = new Set(plan.decisions.map((d) => d.id));
  if (
    requirements.size !== plan.requirements.length ||
    tasks.size !== plan.tasks.length ||
    tests.size !== plan.tests.length
  )
    throw new Error("Hay identificadores duplicados.");
  for (const requirement of plan.requirements) {
    if (
      !decisions.has(requirement.decisionId) ||
      !plan.tasks.some((t) => t.requirementId === requirement.id) ||
      !plan.tests.some((t) => t.requirementId === requirement.id)
    )
      throw new Error("Falta cobertura para " + requirement.id + ".");
  }
  for (const task of plan.tasks) {
    if (
      !requirements.has(task.requirementId) ||
      tests.get(task.testId)?.requirementId !== task.requirementId ||
      task.dependsOn.some((id) => !tasks.has(id))
    )
      throw new Error("Referencia inconsistente en " + task.id + ".");
  }
  for (const test of plan.tests)
    if (!requirements.has(test.requirementId))
      throw new Error("Prueba huérfana: " + test.id + ".");
  const visited = new Set<string>();
  function visit(id: string, active: Set<string>) {
    if (active.has(id)) throw new Error("Hay una dependencia circular.");
    if (visited.has(id)) return;
    const next = new Set([...active, id]);
    for (const dep of tasks.get(id)!.dependsOn) visit(dep, next);
    visited.add(id);
  }
  for (const id of tasks.keys()) visit(id, new Set());
}
export function documents(project: Project): Record<string, string> {
  const {
    requirements,
    tasks,
    tests,
    architecture: arch,
    ...rest
  } = generatePlan(project);
  const plan = { ...rest, architecture: arch, requirements, tasks, tests };
  const spec =
    "# Especificación aprobada\n\n## Idea\n" +
    project.idea +
    "\n\n## Decisiones y requisitos\n" +
    requirements
      .map(
        (r) =>
          "### " +
          r.id +
          " — " +
          r.label +
          "\n- Decisión " +
          r.decisionId +
          " (" +
          (project.decisions[r.decisionId].status === "delegated"
            ? "delegada; recomendación aprobada"
            : "confirmada") +
          "): " +
          r.text +
          "\n- Criterio: " +
          r.criterion,
      )
      .join("\n\n") +
    "\n";
  const files: Record<string, string> = {
    "README.md":
      "# Proyecto preparado con MasterPilot\n\n" +
      project.idea +
      "\n\nLee AGENTS.md e implementa el plan. Respeta las decisiones aprobadas, ejecuta las pruebas indicadas y registra los resultados.\n\nEl paquete incluye la especificación, arquitectura propuesta, plan, tareas, pruebas y trazabilidad JSON.\n",
    "SPEC.md": spec,
    "ARCHITECTURE.md":
      "# Arquitectura propuesta\n\n## Cliente\n" +
      arch.client +
      "\n\n## Datos y servicios\n" +
      arch.data +
      "\n\n## Restricciones\n" +
      arch.constraint +
      "\n\n## Organización del agente\n" +
      arch.agent +
      "\n\nAntes de implementar, comprueba las capacidades del entorno, contratos externos, permisos y versiones técnicas. Registra las decisiones de arquitectura y sus motivos.\n",
    "PLAN.md":
      "# Plan\n\n1. Confirmar recursos disponibles y arquitectura propuesta.\n2. Implementar los comportamientos de SPEC.md siguiendo TASKS.md.\n3. Verificar los criterios de TESTING.md y registrar evidencia por revisión.\n4. Comparar resultado con el encargo aprobado y señalar desviaciones y bloqueos.\n",
    "TASKS.md":
      "# Tareas\n\n" +
      tasks
        .map(
          (t) =>
            "- [ ] " +
            t.id +
            " · " +
            t.text +
            " Prueba " +
            t.testId +
            ". Dependencias: " +
            (t.dependsOn.join(", ") || "ninguna") +
            ".",
        )
        .join("\n") +
      "\n",
    "AGENTS.md":
      "# Instrucciones del agente\n\nLee SPEC.md, ARCHITECTURE.md, PLAN.md, TASKS.md y TESTING.md. " +
      arch.agent +
      "\n\nNo amplíes alcance ni uses recursos de pago sin autorización. Registra inicio, final, pruebas, reintentos, bloqueos y desviaciones de cada tarea. Relaciona evidencia con la revisión de Git cuando exista. No confundas métricas desconocidas con cero ni incluyas secretos en los registros.\n",
    "TESTING.md":
      "# Pruebas de aceptación\n\n" +
      tests
        .map(
          (t) =>
            "### " +
            t.id +
            " (" +
            t.requirementId +
            ")\n" +
            t.criterion +
            "\n\nResultado: pendiente. Evidencia: pendiente.",
        )
        .join("\n\n") +
      "\n",
    "masterpilot.json": JSON.stringify(plan, null, 2),
  };
  files["PROMPT.md"] =
    "# Encargo autocontenido para el agente\n\n" +
    Object.entries(files)
      .filter(([name]) => name.endsWith(".md"))
      .map(([name, body]) => "\n---\n## " + name + "\n\n" + body)
      .join("\n");
  return files;
}
export function loadProject(raw: string | null): Project | null {
  if (!raw) return null;
  const parsed = JSON.parse(raw) as Project;
  if (
    parsed.version !== 1 ||
    typeof parsed.id !== "string" ||
    typeof parsed.idea !== "string" ||
    !parsed.idea.trim() ||
    !parsed.decisions ||
    typeof parsed.decisions !== "object"
  )
    throw new Error("No se puede recuperar el borrador guardado.");
  for (const [id, decision] of Object.entries(parsed.decisions)) {
    if (
      !decision ||
      id !== decision.id ||
      typeof decision.value !== "string" ||
      !decision.value.trim() ||
      !["confirmed", "delegated"].includes(decision.status)
    )
      throw new Error("El borrador contiene una decisión inválida.");
  }
  if (pending(parsed).length) parsed.approvedAt = null;
  return parsed;
}
