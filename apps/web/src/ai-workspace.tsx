import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Settings,
  FolderOpen,
  Plus,
  ArrowLeft,
  ArrowRight,
  Check,
  BookOpen,
  Download,
  Copy,
  Send,
} from "lucide-react";
import type {
  AiIdea,
  Studio,
  Command,
  ProviderProfile,
  Brief,
  GenerationMetrics,
  Discovery,
} from "@masterpilot/contracts";
import {
  planningSections,
  usesSectionedPlanning,
} from "@masterpilot/contracts";
import { strToU8, zipSync } from "fflate";
import { Connections, GithubPublish } from "./connections.tsx";
import { usePreferences } from "./preferences.ts";
import { api, errorText, errorMessages } from "./api.ts";

type Project = {
  id: string;
  title: string;
  idea: AiIdea;
  studio: Studio | null;
  approvedSnapshotId: string | null;
  archivedAt: string | null;
  lastError: string | null;
  metrics: GenerationMetrics[];
  discovery: Discovery | null;
  experimentKind: string;
};
const path = (id: string) => "/ai/sessions/" + id;
function read(key: string) {
  try {
    return localStorage.getItem("masterpilot." + key) ?? "";
  } catch {
    return "";
  }
}
function remember(key: string, value: string) {
  try {
    localStorage.setItem("masterpilot." + key, value);
  } catch {
    return false;
  }
  return true;
}
function legacy() {
  try {
    const project = JSON.parse(read("project.v1") || "null");
    const draft = JSON.parse(read("draft.v1") || "null");
    return {
      idea: draft?.idea || project?.idea || "",
      context:
        project?.idea === draft?.idea || !draft?.idea
          ? Object.values(project?.decisions ?? {})
              .map((d) => {
                const entry = d as { id: string; value: string };
                return entry.id + ": " + entry.value;
              })
              .join("\n")
          : "",
    };
  } catch {
    return { idea: "", context: "" };
  }
}
function Sketch({ screens }: { screens: Brief["sketch"] }) {
  const [index, set] = useState(0);
  const screen = screens[index];
  return (
    <section className="sketch">
      <small>
        Boceto · {index + 1} de {screens.length}
      </small>
      <h3>{screen.screen}</h3>
      <p>{screen.content}</p>
      <div className="actions">
        {index > 0 && (
          <button className="text-button" onClick={() => set(index - 1)}>
            Anterior
          </button>
        )}
        <button
          type="button"
          className="secondary"
          onClick={() => set((index + 1) % screens.length)}
        >
          {index === screens.length - 1 ? "Volver al inicio" : screen.action}
        </button>
      </div>
    </section>
  );
}
function Delivery({
  project,
  settings,
  approve,
  disabled,
}: {
  project: Project;
  settings: () => void;
  approve: () => void;
  disabled: boolean;
}) {
  const snapshot = project.approvedSnapshotId;
  const revision = project.studio!.revision;
  const files = useQuery({
    queryKey: ["package", project.id, revision, snapshot],
    queryFn: () =>
      api<Record<string, string>>(
        path(project.id) +
          (snapshot
            ? "/exports?snapshot=" + snapshot
            : "/preview?revision=" + revision),
      ),
  });
  const [notice, setNotice] = useState("");
  const instruction =
    project.idea.locale === "es"
      ? "Lee AGENTS.md e implementa y verifica el proyecto completo siguiendo el encargo aprobado."
      : "Read AGENTS.md and implement and verify the whole approved project.";
  async function copy(value: string) {
    const refreshed = await files.refetch();
    if (refreshed.isError || !refreshed.data) return;
    try {
      await navigator.clipboard.writeText(
        value === instruction ? instruction : refreshed.data["PROMPT.md"],
      );
      setNotice("Copiado al portapapeles.");
    } catch {
      setNotice("No se pudo copiar. Selecciona el texto o descarga el ZIP.");
    }
  }
  async function download() {
    const refreshed = await files.refetch();
    if (refreshed.isError || !refreshed.data) return;
    const data = zipSync(
      Object.fromEntries(
        Object.entries(refreshed.data).map(([k, v]) => [k, strToU8(v)]),
      ),
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([new Uint8Array(data).buffer], { type: "application/zip" }),
    );
    link.download = "masterpilot.zip";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  if (files.isError)
    return (
      <p role="alert">
        {errorText(files.error)}{" "}
        <button className="text-button" onClick={() => files.refetch()}>
          Reintentar
        </button>
      </p>
    );
  if (!files.data) return <p role="status">Preparando documentos…</p>;
  return (
    <section className="package">
      <h2>{snapshot ? "Tu proyecto está listo" : "Revisa tu encargo"}</h2>
      <details>
        <summary>Ver los {Object.keys(files.data).length} archivos</summary>
        {Object.entries(files.data).map(([name, value]) => (
          <details key={name}>
            <summary>{name}</summary>
            <pre>{value}</pre>
          </details>
        ))}
      </details>
      {!snapshot ? (
        <>
          <p>
            Al aprobar, guardas esta versión. Podrás decidir después si quieres
            enviarla a GitHub.
          </p>
          <button disabled={disabled} className="primary" onClick={approve}>
            Aprobar encargo <Check size={18} />
          </button>
        </>
      ) : (
        <>
          <GithubPublish
            sessionId={project.id}
            snapshot={snapshot}
            onSettings={settings}
          />
          <h3>Para empezar desde el repositorio o ZIP</h3>
          <p>{instruction}</p>
          <div className="actions">
            <button className="secondary" onClick={() => copy(instruction)}>
              <Copy size={17} /> Copiar instrucción
            </button>
            <button className="secondary" onClick={download}>
              <Download size={17} /> Descargar ZIP
            </button>
            <button
              className="text-button"
              onClick={() => copy(files.data!["PROMPT.md"])}
            >
              Copiar encargo completo
            </button>
          </div>
          <p role="status">{notice}</p>
        </>
      )}
    </section>
  );
}

export function AiWorkspace() {
  const client = useQueryClient();
  const prefs = usePreferences();
  const profiles = useQuery({
    queryKey: ["providers"],
    queryFn: () => api<ProviderProfile[]>("/providers"),
  });
  const provider = profiles.data?.find((p) => p.selected);
  const sessions = useQuery({
    queryKey: ["ai-sessions"],
    queryFn: () => api<Project[]>("/ai/sessions"),
  });
  const [panel, setPanel] = useState<"chat" | "projects" | "settings">("chat");
  const [restore, setRestore] = useState(() => read("active"));
  const [project, setProject] = useState<Project | null>(null);
  const [idea, setIdea] = useState(() => read("studio.idea"));
  const [context, setContext] = useState(() => read("studio.context"));
  const [answer, setAnswer] = useState("");
  const [choice, choose] = useState("");
  const [busy, setBusy] = useState("");
  const [failure, setFailure] = useState("");
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState(false);
  const [summary, setSummary] = useState("");
  const decisionLabels = {
    confirmed: "Confirmada",
    delegated: "Delegada",
    pending: "Pendiente",
    conflict: "En conflicto",
    replaced: "Sustituida",
    proposed: "Propuesta",
  };
  const [previous] = useState(legacy);
  const s = project?.studio;
  const brief = s?.brief;
  const q = brief?.question;
  const blocked = s?.review?.findings.some((f) => f.severity === "blocker");
  const approved = !!(project?.approvedSnapshotId && s?.review);
  const locked = !!busy || !!project?.archivedAt;
  const draftKey = "answer." + project?.id + "." + s?.revision;
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      (document.documentElement.dataset.theme =
        prefs.theme === "system"
          ? media.matches
            ? "dark"
            : "light"
          : prefs.theme);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [prefs.theme]);
  useEffect(() => {
    if (!restore || !sessions.data) return;
    const found = sessions.data.find((p) => p.id === restore);
    if (found) open(found);
    setRestore("");
  }, [restore, sessions.data]);
  function focus() {
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      document.querySelector<HTMLElement>("main h1")?.focus();
    });
  }
  function navigate(next: typeof panel) {
    setPanel(next);
    focus();
  }
  function open(p: Project | null) {
    setRestore("");
    remember("active", p?.id ?? "");
    setProject(p);
    setEditing(false);
    setFailure("");
    choose(p ? read("choice." + p.id + "." + p.studio?.revision) : "");
    setAnswer(p ? read("answer." + p.id + "." + p.studio?.revision) : "");
    navigate("chat");
  }
  function draft(value: string, extra: string) {
    setIdea(value);
    setContext(extra);
    if (!remember("studio.idea", value) || !remember("studio.context", extra))
      setFailure("El navegador no pudo guardar el borrador.");
  }
  async function perform(task: () => Promise<void>) {
    if (busy) return;
    setBusy("Guardando…");
    setFailure("");
    try {
      await task();
    } catch (e) {
      setFailure(errorText(e));
    } finally {
      setBusy("");
      void client.invalidateQueries({ queryKey: ["ai-sessions"] });
      focus();
    }
  }
  function manage(operation: string) {
    if (!project) return;
    const title =
      operation === "rename"
        ? window.prompt("Nombre del proyecto", project.title)?.trim()
        : undefined;
    if (operation === "rename" && !title) return;
    if (
      operation === "delete" &&
      !confirm(
        "¿Quitar de la lista? Las versiones anteriores se conservan localmente.",
      )
    )
      return;
    void perform(async () => {
      if (operation === "delete") {
        await api(path(project.id), "DELETE");
        open(null);
      } else
        open(
          await api<Project>(path(project.id) + "/" + operation, "POST", {
            title,
            archived: !project.archivedAt,
          }),
        );
    });
  }
  function run(action: Command["action"], message = "") {
    if (!provider || locked) return;
    if (
      (action === "delegate" || action === "finish") &&
      response &&
      !confirm("¿Delegar sin enviar tu borrador?")
    )
      return;
    const paid = provider.billing === "credits";
    const sectioned = usesSectionedPlanning(provider);
    const savedSection = s?.planningDraft;
    const blueprintCalls =
      sectioned || savedSection?.step === "blueprint"
        ? planningSections.blueprint.length
        : 1;
    const implementationCalls =
      sectioned || savedSection?.step === "implementation"
        ? planningSections.implementation.length
        : 1;
    const calls =
      action === "prepare" || action === "repair"
        ? blueprintCalls + implementationCalls + 1
        : action === "continue" && s?.pending === "blueprint"
          ? blueprintCalls + implementationCalls + 1 - (savedSection?.next ?? 0)
          : action === "continue" && s?.pending === "implementation"
            ? implementationCalls + 1 - (savedSection?.next ?? 0)
            : 1;
    if (
      paid &&
      !confirm(
        "Usar " +
          provider.name +
          " puede consumir créditos en hasta " +
          calls +
          " solicitudes. ¿Continuar?",
      )
    )
      return;
    void perform(async () => {
      let current = project;
      if (!current) {
        current = await api<Project>("/ai/sessions", "POST", {
          idea,
          context,
          locale: prefs.locale,
        });
        remember("active", current.id);
        setProject(current);
        draft("", "");
      }
      for (let i = 0; i < (paid ? calls : calls + 3); i++) {
        const stage = current.studio?.pending;
        setBusy(
          action === "prepare" || action === "repair" || stage === "blueprint"
            ? "Preparando el diseño…"
            : stage === "implementation"
              ? "Organizando las tareas y pruebas…"
              : stage === "review"
                ? "Revisando el encargo…"
                : "Estudiando tu propuesta…",
        );
        current = await api<Project>(path(current.id) + "/turn", "POST", {
          providerId: provider.id,
          allowCredits: paid,
          revision: current.studio?.revision ?? 0,
          action,
          answer: message,
        });
        setProject(current);
        setEditing(false);
        choose("");
        setAnswer("");
        remember(draftKey, "");
        if (current.lastError) break;
        if (
          !paid &&
          current.studio?.review?.findings.some(
            (f) => f.severity === "blocker",
          ) &&
          current.studio.repairs === 0 &&
          action === "continue"
        ) {
          action = "repair";
          message = "";
          continue;
        }
        if (!current.studio?.pending) break;
        action = "continue";
        message = "";
      }
    });
  }
  function approve() {
    if (!project || !s) return;
    void perform(async () =>
      open(
        await api<Project>(path(project.id) + "/approve", "POST", {
          revision: s.revision,
        }),
      ),
    );
  }
  const response = [choice, answer.trim()].filter(Boolean).join("\n");
  const available = !!provider && !locked;
  const history = sessions.data?.filter((p) => !!p.archivedAt === archived);
  return (
    <>
      <a className="skip" href="#main">
        Ir al contenido
      </a>
      <header className="mast">
        <nav aria-label="Principal">
          <button className="brand" onClick={() => navigate("chat")}>
            <BookOpen size={24} />
            <span>
              Master<span className="brand-accent">Pilot</span>
            </span>
          </button>
          <button
            aria-current={panel === "projects" ? "page" : undefined}
            aria-label="Proyectos"
            disabled={!!busy}
            onClick={() => navigate(panel === "projects" ? "chat" : "projects")}
          >
            <FolderOpen size={19} />
            <span>Proyectos</span>
          </button>
          <button
            aria-current={panel === "settings" ? "page" : undefined}
            aria-label="Conexiones y ajustes"
            disabled={!!busy}
            onClick={() => navigate(panel === "settings" ? "chat" : "settings")}
          >
            <Settings size={19} />
            <span>Ajustes</span>
          </button>
        </nav>
      </header>
      <main id="main">
        {panel !== "chat" && (
          <button className="back text-button" onClick={() => navigate("chat")}>
            <ArrowLeft size={18} /> Volver a la conversación
          </button>
        )}
        {panel === "settings" ? (
          <Connections />
        ) : panel === "projects" ? (
          <section className="studio">
            <h1 tabIndex={-1}>Proyectos</h1>
            <div className="actions">
              <button className="primary" onClick={() => open(null)}>
                <Plus size={18} /> Nuevo proyecto
              </button>
              <button
                className="text-button"
                onClick={() => setArchived(!archived)}
              >
                {archived ? "Ver activos" : "Ver archivados"}
              </button>
            </div>
            {sessions.isError ? (
              <button className="secondary" onClick={() => sessions.refetch()}>
                Error al cargar. Reintentar
              </button>
            ) : sessions.isLoading ? (
              <p>Cargando proyectos…</p>
            ) : !history?.length ? (
              <p>Aún no hay proyectos en esta lista.</p>
            ) : (
              history.map((p) => (
                <button
                  key={p.id}
                  className="session-row"
                  onClick={() => open(p)}
                >
                  <span>{p.title}</span>
                  <small>
                    {p.experimentKind === "synthetic" ? "Prueba · " : ""}
                    {!p.studio
                      ? "Anterior"
                      : p.approvedSnapshotId
                        ? "Aprobado"
                        : p.studio.review
                          ? "Revisión"
                          : "En curso"}
                  </small>
                  <ArrowRight size={18} />
                </button>
              ))
            )}
          </section>
        ) : (
          <section className="studio">
            {project && (
              <div className="projectbar">
                <details>
                  <summary>{project.title}</summary>
                  <div className="actions">
                    {Object.entries({
                      rename: "Renombrar",
                      duplicate: "Duplicar",
                      archive: project.archivedAt ? "Restaurar" : "Archivar",
                      delete: "Eliminar",
                    }).map(([op, label]) => (
                      <button
                        key={op}
                        disabled={!!busy}
                        className="text-button"
                        onClick={() => manage(op)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </details>
                <button
                  className="text-button"
                  disabled={!!busy}
                  onClick={() => open(null)}
                >
                  <Plus size={16} /> Nuevo
                </button>
              </div>
            )}
            <h1 tabIndex={-1}>
              {!project
                ? "¿Qué quieres crear?"
                : project.archivedAt
                  ? "Proyecto archivado"
                  : approved
                    ? "Entrega aprobada"
                    : s?.review
                      ? "Revisión del proyecto"
                      : (q?.prompt ??
                        (brief ? "Así quedaría tu proyecto" : "Tu idea"))}
            </h1>
            {busy && (
              <p role="status" className="notice">
                {busy}
              </p>
            )}
            {failure && (
              <p role="alert" className="error">
                {failure}{" "}
                {project && (
                  <button
                    className="text-button"
                    onClick={() =>
                      perform(async () =>
                        open(await api<Project>(path(project.id))),
                      )
                    }
                  >
                    Recargar proyecto
                  </button>
                )}
              </p>
            )}
            {project?.lastError && s && !busy && (
              <p className="error" role="alert">
                {errorMessages[project.lastError] ?? "Revisa el proyecto."}
              </p>
            )}
            <div className="providerline">
              {profiles.isLoading ? (
                "Consultando conexión…"
              ) : profiles.isError ? (
                <button
                  className="text-button"
                  onClick={() => profiles.refetch()}
                >
                  Error de conexión. Reintentar
                </button>
              ) : provider ? (
                <span>
                  Enviarás tus respuestas a {provider.name} ·{" "}
                  {provider.billing === "credits"
                    ? "Usa créditos"
                    : "Cuota gratuita declarada"}
                </span>
              ) : (
                "Conecta un proveedor de IA para empezar."
              )}
              <button
                className="text-button"
                disabled={!!busy}
                onClick={() => navigate("settings")}
              >
                {provider ? "Cambiar proveedor" : "Configurar proveedor"}
              </button>
            </div>
            {!project && (
              <>
                <p className="lead">
                  Cuéntame qué tienes en mente y para quién. Te ayudaré a darle
                  forma y prepararé el plan para construirlo.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    run("start");
                  }}
                >
                  <div className="composer">
                    <textarea
                      aria-label="Tu idea"
                      required
                      value={idea}
                      onChange={(e) => draft(e.target.value, context)}
                      rows={5}
                      maxLength={4000}
                      placeholder="Quiero crear un juego para mis directos en el que…"
                    />
                    <div className="actions">
                      <select
                        aria-label="Idioma del proyecto"
                        value={prefs.locale}
                        onChange={(e) =>
                          prefs.setLocale(e.target.value as "es" | "en")
                        }
                      >
                        <option value="es">Español</option>
                        <option value="en">English</option>
                      </select>
                      <button
                        className="primary"
                        disabled={!idea.trim() || !available}
                      >
                        Empezar <ArrowRight size={18} />
                      </button>
                    </div>
                  </div>
                  <details open={!!context || undefined}>
                    <summary>Añadir contexto o límites</summary>
                    <textarea
                      aria-label="Contexto"
                      rows={3}
                      maxLength={8000}
                      value={context}
                      onChange={(e) => draft(idea, e.target.value)}
                    />
                  </details>
                </form>
                {previous.idea && (
                  <button
                    className="text-button"
                    onClick={() => {
                      const match = sessions.data?.find(
                        (p) =>
                          p.idea.idea === previous.idea &&
                          (p.idea.context ?? "") === previous.context,
                      );
                      if (match) {
                        open(match);
                        return;
                      }
                      if (
                        !idea ||
                        confirm("¿Sustituir el borrador por la idea anterior?")
                      )
                        draft(previous.idea, previous.context);
                    }}
                  >
                    Recuperar idea anterior
                  </button>
                )}
              </>
            )}

            {project && !s && (
              <>
                <p>{project.idea.idea}</p>
                {project.discovery && (
                  <details>
                    <summary>Antecedentes de la versión anterior</summary>
                    {project.discovery.requirements.map((r) => (
                      <p key={r.id}>{r.description}</p>
                    ))}
                  </details>
                )}
                <button
                  disabled={!available}
                  className="primary"
                  onClick={() => run("start")}
                >
                  Iniciar conversación
                </button>
              </>
            )}
            {project && s && (
              <>
                {s.pending && !busy && (
                  <button
                    className="primary"
                    disabled={!available}
                    onClick={() => run("continue")}
                  >
                    Retomar proyecto
                  </button>
                )}
                {brief && (
                  <>
                    {!s.pending && !approved && !s.review && q && (
                      <fieldset disabled={locked} className="choices">
                        <legend className="sr-only">Opciones</legend>
                        {q.options.map((o, i) => (
                          <label key={i}>
                            <input
                              type="radio"
                              name="choice"
                              checked={choice === o.label}
                              onChange={() => {
                                choose(o.label);
                                remember(
                                  "choice." + project.id + "." + s.revision,
                                  o.label,
                                );
                              }}
                            />
                            <span>
                              <strong>{o.label}</strong>{" "}
                              {i === q.recommended && <b>Recomendada</b>}
                              <span>{o.effect}</span>
                              {i === q.recommended && (
                                <span className="why">{q.reason}</span>
                              )}
                            </span>
                          </label>
                        ))}
                      </fieldset>
                    )}
                    {!q && !s.review && <p className="lead">{brief.summary}</p>}
                    {!approved && !s.pending && q && renderAnswer()}
                    {s.review && (
                      <>
                        <p>{s.review.assessment}</p>
                        {s.review.findings.map((f, i) => (
                          <div key={i} className="issue">
                            <strong>
                              {f.severity === "blocker"
                                ? "Requiere corrección"
                                : "Sugerencia"}{" "}
                              · {f.location}
                            </strong>
                            <p>
                              {f.evidence} {f.impact}
                            </p>
                            <p>{f.fix}</p>
                          </div>
                        ))}
                        {blocked && s.repairs < 2 && (
                          <button
                            disabled={!available}
                            className="primary"
                            onClick={() => run("repair")}
                          >
                            Corregir y volver a revisar
                          </button>
                        )}
                        {!blocked && !project.archivedAt && (
                          <Delivery
                            key={s.revision}
                            project={project}
                            approve={approve}
                            settings={() => navigate("settings")}
                            disabled={locked}
                          />
                        )}
                      </>
                    )}
                    <details key={s.revision} open={!q && !s.review}>
                      <summary>Resumen del proyecto</summary>
                      {(q || s.review) && <p>{brief.summary}</p>}
                      <h3>Para quién</h3>
                      <p>{brief.audience}</p>
                      <h3>Objetivo</h3>
                      <p>{brief.goal}</p>
                      <h3>Ejemplo de uso</h3>
                      <p>{brief.example}</p>
                      {!!brief.sketch.length && (
                        <Sketch screens={brief.sketch} />
                      )}
                      <h3>Decisiones</h3>
                      {brief.decisions.map((d, i) => (
                        <p key={i}>
                          <strong>{d.choice}</strong> ·{" "}
                          {d.status
                            ? decisionLabels[d.status]
                            : d.source === "client"
                              ? "Tu elección"
                              : d.source === "delegated"
                                ? "Delegada"
                                : "Propuesta del estudio"}
                          {d.turn !== undefined &&
                            (d.turn === 0
                              ? " · Idea inicial"
                              : " · Respuesta " + d.turn)}
                          <br />
                          {d.reason}
                        </p>
                      ))}
                      {!!brief.constraints.length && (
                        <>
                          <h3>Condiciones</h3>
                          <p>{brief.constraints.join(" · ")}</p>
                        </>
                      )}
                      {!!brief.excluded.length && (
                        <>
                          <h3>Para más adelante</h3>
                          <p>{brief.excluded.join(" · ")}</p>
                        </>
                      )}
                      {!locked && (
                        <button
                          className="text-button"
                          onClick={() => {
                            setSummary(
                              [
                                brief.summary,
                                brief.goal,
                                brief.audience,
                                ...brief.decisions.map((d) => d.choice),
                                ...brief.constraints,
                                ...brief.excluded.map(
                                  (x) => "Fuera de la primera versión: " + x,
                                ),
                              ].join("\n"),
                            );
                            setEditing(true);
                          }}
                        >
                          Editar resumen
                        </button>
                      )}
                      {editing && (
                        <>
                          <textarea
                            aria-label="Editar resumen"
                            rows={6}
                            value={summary}
                            maxLength={7600}
                            onChange={(e) => setSummary(e.target.value)}
                          />
                          <div className="actions">
                            <button
                              className="primary"
                              disabled={
                                !available ||
                                !summary.trim() ||
                                summary.length > 7600
                              }
                              onClick={() =>
                                run("answer", "Resumen corregido: " + summary)
                              }
                            >
                              Actualizar propuesta
                            </button>
                            <button
                              className="secondary"
                              onClick={() => setEditing(false)}
                            >
                              Cancelar
                            </button>
                          </div>
                        </>
                      )}
                    </details>
                    {!q && !s.pending && !s.review && (
                      <button
                        className="primary"
                        disabled={!available}
                        onClick={() => run("prepare")}
                      >
                        Preparar y revisar el encargo <ArrowRight size={18} />
                      </button>
                    )}
                    {!q && !s.pending && !project.archivedAt && (
                      <details open={!!blocked}>
                        <summary>Corregir la propuesta</summary>
                        {approved && (
                          <p>
                            Al enviar cambios tendrás que revisar y aprobar la
                            nueva versión.
                          </p>
                        )}
                        {renderAnswer()}
                      </details>
                    )}
                  </>
                )}
                <details>
                  <summary>Conversación anterior</summary>
                  <p>{project.idea.idea}</p>
                  {s.turns.map((t, i) => (
                    <div key={i}>
                      <strong>
                        {t.previous?.question?.prompt ?? "Revisión"}
                      </strong>
                      <p>{t.answer}</p>
                      {t.previous?.summary && (
                        <details>
                          <summary>Antes de la respuesta {i + 1}</summary>
                          <p>{t.previous.summary}</p>
                          {t.previous.decisions.map((d, j) => (
                            <p key={j}>
                              {d.choice}
                              {!brief?.decisions.some(
                                (active) => active.choice === d.choice,
                              ) && " · Sustituida"}
                            </p>
                          ))}
                        </details>
                      )}
                    </div>
                  ))}
                </details>
                {!!project.metrics.length && (
                  <details>
                    <summary>Actividad y consumo</summary>
                    {s.events.map((e) => (
                      <p key={e.revision}>
                        {e.step} · {e.model} ·{" "}
                        {e.valid ? "Completado" : "Interrumpido"}
                      </p>
                    ))}
                    {project.metrics.map((m, i) => (
                      <p key={i}>
                        {m.model} · {m.latencyMs} ms ·{" "}
                        {m.usage
                          ? m.usage.inputTokens +
                            m.usage.outputTokens +
                            " tokens"
                          : "Consumo desconocido"}
                      </p>
                    ))}
                  </details>
                )}
              </>
            )}

            {!project && !!sessions.data?.length && (
              <section className="recent">
                <h2>Continuar un proyecto</h2>
                {sessions.data
                  .filter((p) => !p.archivedAt)
                  .slice(0, 3)
                  .map((p) => (
                    <button
                      key={p.id}
                      disabled={!!busy}
                      className="session-row"
                      onClick={() => open(p)}
                    >
                      <span>{p.title}</span>
                      <small>
                        {p.experimentKind === "synthetic" ? "Prueba · " : ""}
                        {p.approvedSnapshotId ? "Aprobado" : "Guardado"}
                      </small>
                      <ArrowRight size={17} />
                    </button>
                  ))}
              </section>
            )}
          </section>
        )}
      </main>
    </>
  );

  function renderAnswer() {
    return (
      <form
        className="answer"
        onSubmit={(e) => {
          e.preventDefault();
          run("answer", response);
        }}
      >
        <label htmlFor="reply">
          Escribe tu respuesta{choice ? " (opcional)" : ""}
        </label>
        <textarea
          id="reply"
          rows={2}
          maxLength={6000}
          disabled={locked}
          placeholder="Puedes añadir matices o proponer algo distinto…"
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value);
            remember(draftKey, e.target.value);
          }}
        />
        <div className="actions">
          <button className="primary" disabled={!available || !response}>
            Enviar <Send size={17} />
          </button>
          {choice && (
            <button
              type="button"
              className="text-button"
              onClick={() => {
                choose("");
                document.getElementById("reply")?.focus();
                remember("choice." + project?.id + "." + s?.revision, "");
              }}
            >
              Quitar selección
            </button>
          )}
          {q && (
            <>
              <button
                className="secondary"
                type="button"
                disabled={!available}
                onClick={() => run("delegate")}
              >
                Decide tú
              </button>
              <button
                className="text-button"
                type="button"
                disabled={!available}
                onClick={() => run("finish")}
              >
                Delegar el resto y revisar
              </button>
            </>
          )}
        </div>
      </form>
    );
  }
}
