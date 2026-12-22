import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AiWorkspace } from "./ai-workspace.tsx";
import { Connections, GithubPublish } from "./connections.tsx";
import { usePreferences } from "./preferences.ts";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Clipboard,
  FileText,
  FolderOpen,
  GitBranch,
  ListChecks,
  LockKeyhole,
  MessageSquare,
  Route,
  Sparkles,
  Settings,
} from "lucide-react";
import { strToU8, zipSync } from "fflate";
import {
  answer,
  approve,
  architecture,
  documents,
  loadProject,
  newProject,
  pending,
  questions,
  type Project,
  type Question,
} from "@masterpilot/domain";
import "@fontsource/rethink-sans/400.css";
import "@fontsource/rethink-sans/500.css";
import "@fontsource/rethink-sans/600.css";
import "@fontsource/rethink-sans/700.css";
import "./style.css";
type Stage = "idea" | "interview" | "review" | "delivery";
const storageKey = "masterpilot.project.v1";
const draftKey = "masterpilot.draft.v1";
type AnswerDraft = {
  choice: string;
  details: string;
  recommending: boolean;
  detailsOpen?: boolean;
};
type DraftRecord = {
  idea: string;
  projectId: string | null;
  stage: Stage;
  editing: string | null;
  responses: Record<string, AnswerDraft>;
};
const stages = [
  { id: "idea", name: "Idea", short: "Idea", Icon: MessageSquare },
  { id: "interview", name: "Descubrimiento", short: "Explorar", Icon: Route },
  { id: "review", name: "Validación", short: "Validar", Icon: ListChecks },
  { id: "delivery", name: "Entrega", short: "Entrega", Icon: FolderOpen },
] as const;
const fileNames: Record<string, string> = {
  "README.md": "Inicio del proyecto",
  "SPEC.md": "Especificación",
  "ARCHITECTURE.md": "Arquitectura",
  "PLAN.md": "Plan de trabajo",
  "TASKS.md": "Tareas",
  "AGENTS.md": "Instrucciones para agentes",
  "TESTING.md": "Pruebas de aceptación",
  "masterpilot.json": "Trazabilidad",
  "PROMPT.md": "Prompt maestro",
};
function download(name: string, data: BlobPart, mime: string) {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function getInitial() {
  let project: Project | null = null;
  let draft: DraftRecord | null = null;
  let error = "";
  try {
    project = loadProject(localStorage.getItem(storageKey));
  } catch {
    error =
      "No se pudo recuperar el borrador local. Puedes comenzar uno nuevo.";
  }
  try {
    const raw = localStorage.getItem(draftKey);
    const saved = raw ? (JSON.parse(raw) as DraftRecord) : null;
    if (
      saved &&
      saved.projectId === (project?.id ?? null) &&
      typeof saved.idea === "string" &&
      saved.responses &&
      stages.some((s) => s.id === saved.stage)
    )
      draft = saved;
  } catch {
    error = "No se pudo recuperar el texto sin terminar.";
  }
  return { project, draft, error };
}
function initialStage(
  project: Project | null,
  draft: DraftRecord | null,
): Stage {
  if (draft?.stage === "idea") return "idea";
  if (!project) return "idea";
  if (draft?.stage === "interview") return "interview";
  if (draft?.stage === "review" && !pending(project).length) return "review";
  return project.approvedAt
    ? "delivery"
    : pending(project).length
      ? "interview"
      : "review";
}
function responseFromDecision(
  question: Question,
  previous?: Project["decisions"][string],
): AnswerDraft {
  const prior = previous?.status === "confirmed" ? previous.value : "";
  const choice =
    question.options?.find(
      (option) => prior === option || prior.startsWith(option + "\nDetalles: "),
    ) ?? "";
  const details = choice
    ? prior.slice(choice.length).replace(/^\nDetalles: /, "")
    : prior;
  return {
    choice,
    details,
    recommending: previous?.status === "delegated",
    detailsOpen: !!details,
  };
}
function App() {
  const theme=usePreferences(state=>state.theme);
  useEffect(()=>{const media=window.matchMedia("(prefers-color-scheme: dark)");const apply=()=>{document.documentElement.dataset.theme=theme==="system"?(media.matches?"dark":"light"):theme;};apply();media.addEventListener("change",apply);return()=>media.removeEventListener("change",apply);},[theme]);
  const [initial] = useState(getInitial);
  const [project, setProject] = useState<Project | null>(initial.project);
  const [panel,setPanel]=useState<"project"|"ai"|"settings">("project");
  const [aiVisited,setAiVisited]=useState(false);
  const [stage, setStage] = useState<Stage>(
    initialStage(initial.project, initial.draft),
  );
  const [idea, setIdea] = useState(
    initial.draft?.idea ?? initial.project?.idea ?? "",
  );
  const [editing, setEditing] = useState<string | null>(
    initial.draft?.editing ?? null,
  );
  const [responses, setResponses] = useState<Record<string, AnswerDraft>>(
    initial.draft?.responses ?? {},
  );
  const [savedError, setSavedError] = useState(initial.error);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [file, setFile] = useState("SPEC.md");
  const [resetting, setResetting] = useState(false);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const allQuestions = project ? questions(project) : [];
  const completed = project ? allQuestions.length - pending(project).length : 0;
  const question = project
    ? (allQuestions.find((q) => q.id === editing) ?? pending(project)[0])
    : undefined;
  const step = stages.findIndex((s) => s.id === stage);
  useEffect(() => {
    if (!project && !idea && initial.error) return;
    try {
      if (project) localStorage.setItem(storageKey, JSON.stringify(project));
      const draft: DraftRecord = {
        idea,
        projectId: project?.id ?? null,
        stage,
        editing,
        responses,
      };
      localStorage.setItem(draftKey, JSON.stringify(draft));
      setSavedError("");
    } catch {
      setSavedError(
        "No se pudo guardar en este navegador. Conserva una copia al finalizar.",
      );
    }
  }, [project, idea, stage, editing, responses, initial.error]);
  function go(to: Stage, returnTo?: string) {
    setPanel("project");
    setStage(to);
    setError("");
    setNotice("");
    setEditing(null);
    setLedgerOpen(false);
    requestAnimationFrame(() => {
      const row = returnTo
        ? document.getElementById("review-" + returnTo)
        : null;
      if (row) {
        row.scrollIntoView({ block: "center" });
        row.querySelector("button")?.focus();
      } else {
        window.scrollTo({ top: 0 });
        heading.current?.focus();
      }
    });
  }
  function editQuestion(id: string) {
    setStage("interview");
    setEditing(id);
    setLedgerOpen(false);
    setError("");
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      heading.current?.focus();
    });
  }
  function start() {
    try {
      if (project?.idea === idea.trim()) {
        go(pending(project).length ? "interview" : "review");
        return;
      }
      if (project && !resetting) {
        setResetting(true);
        return;
      }
      const next = newProject(idea);
      setProject(next);
      setResponses({});
      setResetting(false);
      go("interview");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function submit(q: Question, value: string, delegated: boolean) {
    if (!project) return;
    try {
      const next = answer(
        project,
        q.id,
        value,
        delegated ? "delegated" : "confirmed",
      );
      setProject(next);
      setResponses((prior) =>
        Object.fromEntries(
          Object.entries(prior).filter(
            ([id]) =>
              id !== q.id &&
              questions(next).some((question) => question.id === id),
          ),
        ),
      );
      setEditing(null);
      setError("");
      if (!pending(next).length) go("review", editing ?? undefined);
      else requestAnimationFrame(() => heading.current?.focus());
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function finalize() {
    if (!project) return;
    try {
      setProject(approve(project));
      go("delivery");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const exportFiles =
    project?.approvedAt && stage === "delivery" ? documents(project) : null;
  async function copyPrompt() {
    if (!exportFiles) return;
    try {
      await navigator.clipboard.writeText(exportFiles["PROMPT.md"]);
      setNotice("Prompt maestro copiado. Ya puedes pegarlo en tu agente.");
    } catch {
      setNotice("El navegador no permitió copiar. Puedes descargar PROMPT.md.");
    }
  }
  function openPanel(next:"ai"|"settings"){if(next==="ai")setAiVisited(true);setPanel(next);requestAnimationFrame(()=>{window.scrollTo({top:0});document.querySelector<HTMLElement>(".integration-screen h1:not([hidden] *)")?.focus();});}
  const utilityNav=(mobile:boolean)=><nav className={mobile?"utility-mobile":"utility-desktop"} aria-label="Herramientas"><button className={"utility-button "+(panel==="ai"?"active":"")} aria-current={panel==="ai"?"page":undefined} aria-label="Asistente de IA" onClick={()=>openPanel("ai")}><Sparkles size={19}/><span>Asistente de IA</span></button><button className={"utility-button "+(panel==="settings"?"active":"")} aria-current={panel==="settings"?"page":undefined} aria-label="Conexiones y ajustes" onClick={()=>openPanel("settings")}><Settings size={19}/><span>Ajustes</span></button></nav>;
  return (
    <div className="app">
      <a className="skip" href="#main">
        Ir al contenido
      </a>
      <aside className="rail">
        <div className="rail-brand">
          <a
            href="#main"
            className="brand"
            onClick={() => go("idea")}
            aria-label="MasterPilot, idea del proyecto"
          >
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none">
                <path
                  d="M5 25V7l11 8 11-8v18M16 15v10"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span>
              Master<span className="brand-accent">Pilot</span>
            </span>
          </a>
          {utilityNav(true)}
        </div>
        <div className="rail-project">
          <span className="rail-label">Tu proyecto</span>
          <p>{project ? project.idea : "Nuevo proyecto"}</p>
        </div>
        <nav className="steps" aria-label="Etapas del proyecto">
          {stages.map(({ id, name, short, Icon }, index) => {
            const accessible =
              index === 0 ||
              (index === 1 && !!project) ||
              (index === 2 && !!project && completed === allQuestions.length) ||
              (index === 3 && !!project?.approvedAt);
            const done =
              index === 0
                ? !!project
                : index === 1
                  ? !!project && completed === allQuestions.length
                  : index === 2
                    ? !!project?.approvedAt
                    : false;
            return (
              <button
                key={id}
                type="button"
                className={"step " + (panel==="project"&&id === stage ? "active" : "")}
                aria-label={
                  (name === short ? name : name + " / " + short) +
                  (done ? ", completada" : !accessible ? ", pendiente" : "")
                }
                aria-current={panel==="project"&&id === stage ? "step" : undefined}
                disabled={!accessible}
                onClick={() => go(id)}
              >
                <Icon size={19} aria-hidden="true" />
                <span className="step-name">{name}</span>
                <span className="step-short" aria-hidden="true">
                  {short}
                </span>
                {done && id !== stage ? (
                  <Check size={16} aria-hidden="true" />
                ) : !accessible ? (
                  <LockKeyhole size={14} aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </nav>
        {utilityNav(false)}
        <footer className="rail-footer">
          <span className="local-dot" />
          <div>
            <strong>Modo local</strong>
            <small>Datos privados en este ordenador</small>
          </div>
        </footer>
      </aside>
      <main id="main" className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <span className="breadcrumb-prefix">Proyecto</span>
            <ChevronRight
              size={16}
              className="breadcrumb-prefix"
              aria-hidden="true"
            />
            <strong>{panel==="settings"?"Conexiones":panel==="ai"?"Asistente IA":stages[step].name}</strong>
          </div>
          <div className="save-label" role="status">
            <span className="save-dot" />
            {panel!=="project"?"Entorno local":savedError
              ? "Sin guardar"
              : project || idea.trim()
                ? "Guardado localmente"
                : "Borrador nuevo"}
          </div>
        </header>
        {savedError && (
          <p className="global-error" role="alert">
            {savedError}
          </p>
        )}
        {panel==="settings"&&<Connections/>}
        {aiVisited&&<div hidden={panel!=="ai"}><AiWorkspace initialIdea={idea} onSettings={()=>openPanel("settings")}/></div>}
        {panel==="project"&&<div className="workspace">
          <section className="work">
            {stage === "idea" && (
              <>
                <div className="intro">
                  <h1 ref={heading} tabIndex={-1}>
                    ¿Qué quieres crear?
                  </h1>
                  <p>
                    Cuéntame tu idea con tus propias palabras. Te ayudaré a
                    resolver las decisiones que faltan y a preparar el encargo
                    para tu agente.
                  </p>
                </div>
                <form
                  className="idea-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    start();
                  }}
                >
                  <label htmlFor="idea">Describe tu idea</label>
                  <textarea
                    id="idea"
                    value={idea}
                    onChange={(e) => {
                      setIdea(e.target.value);
                      setError("");
                      setResetting(false);
                    }}
                    placeholder="Quiero crear una aplicación que…"
                    rows={7}
                    maxLength={4000}
                    aria-describedby="idea-hint"
                    required
                  />
                  <div className="field-note">
                    <span id="idea-hint">
                      No necesitas conocer las herramientas ni la tecnología.
                    </span>
                    <span>{idea.length}/4000</span>
                  </div>
                  {resetting && (
                    <div className="warning" role="alert">
                      Cambiar la idea iniciará un nuevo encargo y sustituirá el
                      borrador actual.{" "}
                      <button
                        className="text-button"
                        type="button"
                        onClick={() => {
                          setResetting(false);
                          setIdea(project?.idea ?? "");
                        }}
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                  {error && (
                    <p className="error" role="alert">
                      {error}
                    </p>
                  )}
                  <button className="primary" type="submit">
                    {resetting
                      ? "Comenzar nuevo encargo"
                      : project?.idea === idea.trim()
                        ? "Continuar proyecto"
                        : "Empezar descubrimiento"}{" "}
                    <ArrowRight size={19} aria-hidden="true" />
                  </button>
                </form>
                <div className="example">
                  <span className="example-icon">
                    <MessageSquare size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>¿No sabes por dónde empezar?</strong>
                    <p>
                      Prueba con una idea de ejemplo y descubre cómo funciona la
                      entrevista.
                    </p>
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => {
                        setIdea(
                          "Quiero una aplicación para atender reservas de restaurantes por teléfono y WhatsApp.",
                        );
                        setResetting(false);
                      }}
                    >
                      Usar ejemplo de reservas{" "}
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </>
            )}
            {stage === "interview" && project && question && (
              <>
                <div className="progress-info">
                  <span>
                    {question.stage === "product"
                      ? "Decisiones del producto"
                      : "Recursos para implementar"}
                  </span>
                  <span>
                    {completed} de {allQuestions.length} resueltas
                  </span>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label="Decisiones resueltas entre las preguntas identificadas hasta ahora"
                  aria-valuenow={completed}
                  aria-valuemax={allQuestions.length}
                  aria-valuemin={0}
                >
                  <span
                    style={{
                      width: (completed / allQuestions.length) * 100 + "%",
                    }}
                  />
                </div>
                <QuestionForm
                  question={question}
                  draft={
                    responses[question.id] ??
                    responseFromDecision(
                      question,
                      project.decisions[question.id],
                    )
                  }
                  onChange={(draft) =>
                    setResponses((prior) => ({
                      ...prior,
                      [question.id]: draft,
                    }))
                  }
                  onSubmit={(value, delegated) =>
                    submit(question, value, delegated)
                  }
                  onCancel={
                    editing
                      ? () =>
                          go(
                            pending(project).length ? "interview" : "review",
                            editing,
                          )
                      : undefined
                  }
                  heading={heading}
                  error={error}
                />
                {allQuestions
                  .slice(0, allQuestions.indexOf(question))
                  .some((q) => project.decisions[q.id]) && (
                  <button
                    className="text-button previous-answer"
                    onClick={() => {
                      const prior = allQuestions
                        .slice(0, allQuestions.indexOf(question))
                        .filter((q) => project.decisions[q.id])
                        .at(-1);
                      if (prior) editQuestion(prior.id);
                    }}
                  >
                    <ArrowLeft size={16} /> Revisar decisión anterior
                  </button>
                )}
                <p className="progress-note">
                  Pueden aparecer preguntas nuevas según tus respuestas.
                </p>
                <details className="mobile-project">
                  <summary>Consultar tu idea</summary>
                  <p>{project.idea}</p>
                </details>
              </>
            )}
            {stage === "interview" && project && !question && (
              <div className="intro">
                <h1 ref={heading} tabIndex={-1}>
                  Decisiones resueltas
                </h1>
                <p>Ya puedes revisar el encargo antes de aprobarlo.</p>
                <button className="primary" onClick={() => go("review")}>
                  Revisar el encargo <ArrowRight size={19} />
                </button>
              </div>
            )}
            {stage === "review" && project && (
              <>
                <div className="intro">
                  <h1 ref={heading} tabIndex={-1}>
                    Revisa tu encargo
                  </h1>
                  <p>
                    Comprueba que recoge lo que quieres crear. Puedes modificar
                    cualquier decisión antes de preparar la entrega.
                  </p>
                </div>
                <div className="summary-idea">
                  <h2>Tu idea</h2>
                  <p>{project.idea}</p>
                  <a className="text-button" href="#approve">
                    Ir a la aprobación <ChevronRight size={16} />
                  </a>
                </div>
                <div className="review-list">
                  <h2>Decisiones del proyecto</h2>
                  {allQuestions.map((q) => (
                    <article
                      id={"review-" + q.id}
                      className="review-row"
                      key={q.id}
                    >
                      <div>
                        <span
                          className={
                            "decision-state " +
                            (project.decisions[q.id]?.status ?? "pending")
                          }
                        >
                          {project.decisions[q.id]?.status === "delegated"
                            ? "Delegada"
                            : project.decisions[q.id]
                              ? "Confirmada"
                              : "Pendiente"}
                        </span>
                        <h3>{q.label}</h3>
                        <p>
                          {project.decisions[q.id]?.value ?? "Sin respuesta"}
                        </p>
                      </div>
                      <button
                        className="text-button"
                        aria-label={"Editar " + q.label}
                        onClick={() => editQuestion(q.id)}
                      >
                        Editar
                      </button>
                    </article>
                  ))}
                </div>
                <div className="technical">
                  <h2>Propuesta técnica inicial</h2>
                  {Object.entries(architecture(project)).map(([key, value]) => (
                    <div key={key}>
                      <h3>
                        {
                          {
                            client: "Tecnología",
                            data: "Datos",
                            agent: "Agente",
                            constraint: "Restricciones",
                          }[key]
                        }
                      </h3>
                      <p>{value}</p>
                    </div>
                  ))}
                </div>
                <p className="approval-note">
                  Al aprobar, las decisiones delegadas y esta propuesta pasarán
                  al plan junto con tus respuestas.
                </p>
                {error && (
                  <p className="error" role="alert">
                    {error}
                  </p>
                )}
                <button id="approve" className="primary" onClick={finalize}>
                  Aprobar y preparar entrega <ArrowRight size={19} />
                </button>
              </>
            )}
            {stage === "delivery" && project && exportFiles && (
              <>
                <div className="intro">
                  <div className="complete-label">
                    <Check size={17} aria-hidden="true" /> Encargo aprobado
                  </div>
                  <h1 ref={heading} tabIndex={-1}>
                    Listo para implementar
                  </h1>
                  <p>
                    Descarga los archivos para la carpeta de tu proyecto o copia
                    el prompt maestro, un único texto con todas las
                    instrucciones para tu agente.
                  </p>
                </div>
                <div className="delivery-actions">
                  <button
                    className="primary"
                    onClick={() => {
                      const zip = zipSync(
                        Object.fromEntries(
                          Object.entries(exportFiles).map(([name, body]) => [
                            name,
                            strToU8(body),
                          ]),
                        ),
                      );
                      download(
                        "masterpilot-encargo.zip",
                        new Uint8Array(zip).buffer,
                        "application/zip",
                      );
                      setNotice("Paquete descargado.");
                    }}
                  >
                    <ArrowDownToLine size={19} /> Descargar paquete
                  </button>
                  <button className="secondary" onClick={copyPrompt}>
                    <Clipboard size={18} /> Copiar prompt maestro
                  </button>
                </div>
                {notice && (
                  <p className="notice" role="status">
                    {notice}
                  </p>
                )}
                <div className="document-section">
                  <h2>Archivos de tu encargo</h2>
                  <div className="file-browser">
                    <div className="file-picker">
                      <label htmlFor="file-select">
                        Archivo que quieres ver
                      </label>
                      <select
                        id="file-select"
                        value={file}
                        onChange={(event) => setFile(event.target.value)}
                      >
                        {Object.keys(exportFiles).map((name) => (
                          <option key={name} value={name}>
                            {fileNames[name]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="file-list" aria-label="Elegir archivo">
                      {Object.keys(exportFiles).map((name) => (
                        <button
                          key={name}
                          aria-pressed={file === name}
                          className={file === name ? "selected" : ""}
                          onClick={() => setFile(name)}
                        >
                          <FileText size={17} aria-hidden="true" />
                          <span>{fileNames[name]}</span>
                          <ChevronRight size={15} aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                    <div className="file-preview">
                      <div className="preview-head">
                        <strong>{file}</strong>
                        <button
                          className="text-button"
                          onClick={() =>
                            download(
                              file,
                              exportFiles[file],
                              "text/plain;charset=utf-8",
                            )
                          }
                          aria-label={"Descargar " + file}
                        >
                          <ArrowDownToLine size={19} />
                        </button>
                      </div>
                      <pre tabIndex={0}>{exportFiles[file]}</pre>
                    </div>
                  </div>
                </div>
                <GithubPublish files={exportFiles} onSettings={()=>openPanel("settings")}/>
                <div className="handoff">
                  <GitBranch size={21} aria-hidden="true" />
                  <div>
                    <h3>El siguiente paso</h3>
                    <p>
                      Copia el prompt en tu conversación con el agente. Si
                      trabajas con archivos, añade el paquete a la carpeta de tu
                      proyecto en Git y pide al agente que lea AGENTS.md, el
                      archivo con sus instrucciones.
                    </p>
                    <button
                      className="text-button"
                      onClick={() => go("review")}
                    >
                      <ArrowLeft size={16} /> Volver a revisar
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
          <aside
            className={
              "context " + (project && !ledgerOpen ? "ledger-collapsed" : "")
            }
            aria-label="Registro de decisiones"
          >
            <div className="context-heading">
              <div>
                <h2>
                  {project ? "Registro de decisiones" : "De tu idea al encargo"}
                </h2>
                <p>
                  {project
                    ? "Tu criterio queda guardado."
                    : "Un recorrido guiado, paso a paso."}
                </p>
              </div>
              <span className="context-icon">
                <Route size={21} aria-hidden="true" />
              </span>
            </div>
            {project ? (
              <>
                <div className="decision-count">
                  <strong>
                    {completed}
                    <span> / {allQuestions.length}</span>
                  </strong>
                  <span>decisiones resueltas</span>
                </div>
                <button
                  type="button"
                  className="text-button ledger-toggle"
                  aria-expanded={ledgerOpen}
                  aria-controls="decision-list"
                  onClick={() => setLedgerOpen(!ledgerOpen)}
                >
                  {ledgerOpen ? "Ocultar decisiones" : "Ver decisiones"}{" "}
                  <ChevronRight size={16} />
                </button>
                <div id="decision-list" className="decision-list">
                  {allQuestions.map((q) => {
                    const decision = project.decisions[q.id];
                    return (
                      <div
                        key={q.id}
                        className={
                          "decision-row " +
                          (question?.id === q.id && stage === "interview"
                            ? "current"
                            : "")
                        }
                      >
                        <span
                          className={
                            "decision-marker " + (decision ? "done" : "")
                          }
                        >
                          {decision ? (
                            <Check size={13} aria-hidden="true" />
                          ) : (
                            <span />
                          )}
                        </span>
                        <div>
                          <strong>{q.label}</strong>
                          <small>
                            {decision
                              ? decision.status === "delegated"
                                ? "Delegada"
                                : "Confirmada"
                              : question?.id === q.id && stage === "interview"
                                ? "En curso"
                                : "Pendiente"}
                          </small>
                        </div>
                        {decision && (
                          <button
                            className="minimal-icon"
                            aria-label={"Revisar " + q.label}
                            onClick={() => editQuestion(q.id)}
                          >
                            <ChevronRight size={17} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <ol className="journey">
                <li>
                  <span className="journey-marker">
                    <MessageSquare size={20} />
                  </span>
                  <div>
                    <h3>Descubre lo esencial</h3>
                    <p>
                      Responde preguntas sobre quién lo usa y qué necesita
                      hacer.
                    </p>
                  </div>
                </li>
                <li>
                  <span className="journey-marker">
                    <ListChecks size={20} />
                  </span>
                  <div>
                    <h3>Valida las decisiones</h3>
                    <p>
                      Revisa lo que se ha entendido y corrige cualquier detalle.
                    </p>
                  </div>
                </li>
                <li>
                  <span className="journey-marker">
                    <FolderOpen size={20} />
                  </span>
                  <div>
                    <h3>Recibe tu plan</h3>
                    <p>
                      Obtén un encargo, tareas y pruebas para el agente que
                      elijas.
                    </p>
                  </div>
                </li>
              </ol>
            )}
            <div className="privacy">
              <LockKeyhole size={17} aria-hidden="true" />
              <p>Tu borrador se guarda en este navegador.</p>
            </div>
          </aside>
        </div>}
      </main>
    </div>
  );
}
function QuestionForm({
  question,
  draft,
  onChange,
  onSubmit,
  onCancel,
  heading,
  error,
}: {
  question: Question;
  draft: AnswerDraft;
  onChange: (draft: AnswerDraft) => void;
  onSubmit: (value: string, delegated: boolean) => void;
  onCancel?: () => void;
  heading: React.RefObject<HTMLHeadingElement | null>;
  error: string;
}) {
  const { choice, details, recommending } = draft;
  const responseField = useRef<HTMLTextAreaElement>(null);
  const acceptRecommendation = useRef<HTMLButtonElement>(null);
  const detailsOpen = !question.options || !!draft.detailsOpen || !!details;
  const value =
    choice && details.trim()
      ? choice + "\nDetalles: " + details.trim()
      : choice || details.trim();
  return (
    <form
      className="question-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value, false);
      }}
    >
      <div className="intro">
        <h1 ref={heading} tabIndex={-1}>
          {question.title}
        </h1>
        <p>{question.reason}</p>
      </div>
      {question.options && (
        <fieldset className="options">
          <legend>Elige una opción o escribe tu respuesta</legend>
          {question.options.map((option) => (
            <label
              className={"option " + (choice === option ? "chosen" : "")}
              key={option}
            >
              <input
                type="radio"
                name="answer"
                checked={choice === option}
                onChange={() =>
                  onChange({ ...draft, choice: option, recommending: false })
                }
              />
              <span>{option}</span>
            </label>
          ))}
        </fieldset>
      )}
      {question.options && !detailsOpen && (
        <button
          className="text-button details-trigger"
          type="button"
          onClick={() => {
            onChange({ ...draft, detailsOpen: true });
            requestAnimationFrame(() => responseField.current?.focus());
          }}
        >
          {choice
            ? "Añadir detalles o cambiar la respuesta"
            : "Escribir mi propia respuesta"}{" "}
          <ChevronRight size={16} />
        </button>
      )}
      {detailsOpen && (
        <>
          <div className="response-label">
            <label htmlFor="response">
              {question.options
                ? "Tu respuesta o más detalles"
                : "Tu respuesta"}
            </label>
            {choice && (
              <button
                className="text-button clear-choice"
                type="button"
                onClick={() => {
                  onChange({ ...draft, choice: "", recommending: false });
                  requestAnimationFrame(() => responseField.current?.focus());
                }}
              >
                Quitar selección
              </button>
            )}
          </div>
          <textarea
            id="response"
            ref={responseField}
            className={question.options ? "response-options" : ""}
            rows={question.options ? 2 : 4}
            maxLength={4000}
            placeholder={question.placeholder}
            value={details}
            onChange={(e) =>
              onChange({
                ...draft,
                details: e.target.value,
                recommending: false,
              })
            }
          />
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="question-actions">
        <button className="primary" type="submit" disabled={!value}>
          Guardar y continuar <ArrowRight size={19} />
        </button>
        {onCancel && (
          <button className="secondary" type="button" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
      <div className="recommendation">
        <div>
          <Sparkles size={20} aria-hidden="true" />
          <strong>¿Prefieres delegar esta decisión?</strong>
        </div>
        {recommending ? (
          <>
            <p>{question.recommendation}</p>
            <button
              className="text-button"
              type="button"
              ref={acceptRecommendation}
              onClick={() => onSubmit("", true)}
            >
              Aceptar recomendación <ArrowRight size={16} />
            </button>
          </>
        ) : (
          <button
            className="text-button"
            type="button"
            onClick={() => {
              onChange({ ...draft, recommending: true });
              requestAnimationFrame(() =>
                acceptRecommendation.current?.focus(),
              );
            }}
          >
            Ver recomendación <ChevronRight size={16} />
          </button>
        )}
      </div>
    </form>
  );
}
const queryClient=new QueryClient({defaultOptions:{queries:{retry:false,staleTime:15000},mutations:{retry:false}}});
createRoot(document.getElementById("root")!).render(<QueryClientProvider client={queryClient}><App/></QueryClientProvider>);
