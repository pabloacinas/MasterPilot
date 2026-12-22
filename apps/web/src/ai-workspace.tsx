import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownToLine,
  ArrowRight,
  Check,
  Clipboard,
  Clock3,
  MessageSquare,
  Plus,
} from "lucide-react";
import type {
  AiIdea,
  Discovery,
  StructuredPlan,
  GenerationMetrics,
  ProviderProfile,
} from "@masterpilot/contracts";
import { strToU8, zipSync } from "fflate";
import { GithubPublish } from "./connections.tsx";
import { usePreferences } from "./preferences.ts";
import { api, errorMessages, errorText } from "./api.ts";

type Session = {
  id: string;
  title?: string;
  experimentKind?: "project" | "synthetic";
  archivedAt?: string | null;
  idea: AiIdea;
  status: "ready" | "running" | "paused" | "complete";
  discovery: Discovery | null;
  plan: StructuredPlan | null;
  metrics: GenerationMetrics[];
  lastError: string | null;
  approvedAt: string | null;
  approvedSnapshotId: string | null;
  clarifications: { answer: string; at: string }[];
};

export function AiWorkspace({
  initialIdea,
  onSettings,
}: {
  initialIdea: string;
  onSettings: () => void;
}) {
  const client = useQueryClient();
  const providers = useQuery({
    queryKey: ["providers"],
    queryFn: () => api<ProviderProfile[]>("/providers"),
  });
  const sessions = useQuery({
    queryKey: ["ai-sessions"],
    queryFn: () => api<Session[]>("/ai/sessions"),
  });
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const clarificationField = useRef<HTMLTextAreaElement>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [idea, setIdea] = useState(initialIdea);
  const [context, setContext] = useState("");
  const defaultLocale = usePreferences((state) => state.locale);
  const [locale, setLocale] = useState<"es" | "en">(defaultLocale);
  const [showArchived, setShowArchived] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [clarification, setClarification] = useState("");
  const [failure, setFailure] = useState("");
  function answerQuestion(question: string) {
    setClarification((draft) =>
      draft ? draft + "\n\n" + question + "\n" : question + "\n",
    );
    requestAnimationFrame(() => {
      clarificationField.current?.focus();
      clarificationField.current?.setSelectionRange(
        clarificationField.current.value.length,
        clarificationField.current.value.length,
      );
    });
  }
  const selected = providers.data?.find((p) => p.selected);
  const exports = useQuery({
    queryKey: ["ai-exports", session?.id, session?.approvedSnapshotId],
    queryFn: () =>
      api<Record<string, string>>("/ai/sessions/" + session!.id + "/exports"),
    enabled: !!session?.approvedAt,
  });
  const [deliveryNotice, setDeliveryNotice] = useState("");
  const work = useMutation({
    mutationFn: async (action: () => Promise<Session>) => action(),
    onMutate: () => setFailure(""),
    onSuccess: (result) => {
      setSession(result);
      void client.invalidateQueries({ queryKey: ["ai-sessions"] });
    },
    onError: (error) => setFailure(errorText(error)),
  });
  function getAuthorization(): boolean | null {
    if (!selected) return null;
    if (
      selected.billing === "credits" &&
      !window.confirm(
        "Este paso puede consumir créditos de " +
          selected.name +
          ". ¿Continuar?",
      )
    )
      return null;
    return selected.billing === "credits";
  }
  function next(current: Session) {
    const allow = getAuthorization();
    if (allow === null || !selected) return;
    work.mutate(() =>
      api<Session>("/ai/sessions/" + current.id + "/advance", "POST", {
        providerId: selected.id,
        allowCredits: allow,
      }),
    );
  }
  function start() {
    const allow = getAuthorization();
    if (allow === null || !selected) return;
    work.mutate(async () => {
      const created = await api<Session>("/ai/sessions", "POST", {
        idea,
        context,
        locale,
      });
      setSession(created);
      return api<Session>("/ai/sessions/" + created.id + "/advance", "POST", {
        providerId: selected.id,
        allowCredits: allow,
      });
    });
  }
  function modifyProject(
    id: string,
    operation: "rename" | "archive" | "duplicate",
    body: Record<string, unknown>,
  ) {
    work.mutate(() =>
      api<Session>("/ai/sessions/" + id + "/" + operation, "POST", body),
    );
    setRenaming(false);
  }
  async function removeProject(id: string) {
    if (
      !window.confirm(
        "¿Eliminar este proyecto de tu lista? Se mantendrán las versiones de investigación aprobadas.",
      )
    )
      return;
    try {
      await api("/ai/sessions/" + id, "DELETE");
      if (session?.id === id) setSession(null);
      void client.invalidateQueries({ queryKey: ["ai-sessions"] });
    } catch (error) {
      setFailure(errorText(error));
    }
  }
  function approve() {
    if (!session) return;
    work.mutate(() =>
      api<Session>("/ai/sessions/" + session.id + "/approve", "POST", {}),
    );
  }
  function downloadPackage(files: Record<string, string>) {
    const zip = zipSync(
      Object.fromEntries(
        Object.entries(files).map(([name, value]) => [name, strToU8(value)]),
      ),
    );
    const url = URL.createObjectURL(
      new Blob([new Uint8Array(zip).buffer], { type: "application/zip" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "masterpilot-encargo.zip";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDeliveryNotice("Paquete descargado.");
  }
  async function copyPrompt(files: Record<string, string>) {
    try {
      await navigator.clipboard.writeText(files["PROMPT.md"]);
      setDeliveryNotice("Prompt maestro copiado.");
    } catch {
      setDeliveryNotice(
        "No se pudo copiar. Descarga el paquete para obtener PROMPT.md.",
      );
    }
  }
  function clarify() {
    if (!session) return;
    const allow = getAuthorization();
    if (allow === null || !selected) return;
    work.mutate(async () => {
      const revised = await api<Session>(
        "/ai/sessions/" + session.id + "/clarify",
        "POST",
        { answer: clarification },
      );
      setClarification("");
      setSession(revised);
      return api<Session>("/ai/sessions/" + session.id + "/advance", "POST", {
        providerId: selected.id,
        allowCredits: allow,
      });
    });
  }
  return (
    <section className="integration-screen">
      <div className="intro">
        <h1 tabIndex={-1}>Asistente de IA</h1>
        <p>
          Explora los requisitos de una idea, resuelve contradicciones y genera
          un plan técnico provisional.
        </p>
      </div>
      <div className="ai-provider-status">
        <div>
          <strong>
            {providers.isLoading
              ? "Consultando proveedor…"
              : providers.isError
                ? "No se pudo consultar el proveedor"
                : selected
                  ? selected.name
                  : "Sin proveedor configurado"}
          </strong>
          <p>
            {selected
              ? selected.model +
                " · " +
                (selected.billing === "free"
                  ? "Cuota gratuita declarada"
                  : "Créditos propios")
              : providers.isLoading || providers.isError
                ? null
                : "Añade una clave para empezar a utilizar el modelo."}
          </p>
          {selected && (
            <p className="fine-note">
              Tu idea y contexto se envían a este proveedor al analizar el
              proyecto.
            </p>
          )}
        </div>
        <button className="text-button" onClick={onSettings}>
          {selected ? "Cambiar proveedor" : "Configurar proveedor"}{" "}
          <ArrowRight size={16} />
        </button>
        {providers.isError && (
          <button
            className="secondary"
            onClick={() => void providers.refetch()}
          >
            Reintentar
          </button>
        )}
      </div>
      {failure && (
        <p className="error" role="alert">
          {failure}
        </p>
      )}
      {work.isPending && (
        <p className="muted-status loading-state" role="status">
          <Clock3 size={18} /> Esperando respuesta del modelo…
        </p>
      )}
      {!session ? (
        <form
          className="connection-form ai-idea-form"
          onSubmit={(e) => {
            e.preventDefault();
            start();
          }}
        >
          <h2>Nuevo proyecto de exploración</h2>
          <label htmlFor="ai-idea">¿Qué quieres crear?</label>
          <textarea
            id="ai-idea"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="Describe qué quieres conseguir"
            required
            maxLength={4000}
            rows={4}
          />
          <label htmlFor="ai-context">
            Contexto y restricciones (opcional)
          </label>
          <textarea
            id="ai-context"
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="Usuarios, presupuesto, comportamientos o dudas…"
            maxLength={8000}
            rows={3}
          />
          <label htmlFor="ai-locale">Idioma del encargo</label>
          <select
            id="ai-locale"
            value={locale}
            onChange={(e) => setLocale(e.target.value as "es" | "en")}
          >
            <option value="es">Español</option>
            <option value="en">English</option>
          </select>
          <button
            className="primary"
            disabled={work.isPending || !selected || !idea.trim()}
            type="submit"
          >
            Analizar idea <ArrowRight size={18} />
          </button>
        </form>
      ) : (
        <div className="ai-result">
          <div className="section-heading">
            <div>
              <h2 ref={resultHeading} tabIndex={-1}>
                {session.title ?? "Tu proyecto"}
              </h2>
              <p>{session.idea.idea}</p>
            </div>
            <button
              className="secondary compact-action"
              disabled={work.isPending}
              onClick={() => {
                setSession(null);
                setIdea("");
                setContext("");
              }}
            >
              <Plus size={18} /> Nuevo
            </button>
          </div>
          <div className="provider-actions project-actions">
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setProjectName(session.title ?? session.idea.idea.slice(0, 80));
                setRenaming(true);
              }}
            >
              Renombrar
            </button>
            <button
              className="text-button"
              type="button"
              disabled={work.isPending}
              onClick={() => modifyProject(session.id, "duplicate", {})}
            >
              Duplicar
            </button>
            <button
              className="text-button"
              type="button"
              disabled={work.isPending}
              onClick={() =>
                modifyProject(session.id, "archive", {
                  archived: !session.archivedAt,
                })
              }
            >
              {session.archivedAt ? "Restaurar" : "Archivar"}
            </button>
            <button
              className="text-button"
              type="button"
              disabled={work.isPending}
              onClick={() => removeProject(session.id)}
            >
              Eliminar
            </button>
          </div>
          {renaming && (
            <form
              className="repo-form"
              onSubmit={(event) => {
                event.preventDefault();
                modifyProject(session.id, "rename", { title: projectName });
              }}
            >
              <div>
                <label htmlFor="project-title">Nombre del proyecto</label>
                <input
                  id="project-title"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  maxLength={100}
                  required
                />
              </div>
              <button
                className="primary"
                type="submit"
                disabled={work.isPending}
              >
                Guardar nombre
              </button>
              <button
                className="secondary"
                type="button"
                onClick={() => setRenaming(false)}
              >
                Cancelar
              </button>
            </form>
          )}
          {session.archivedAt && (
            <p className="fine-note">
              Proyecto archivado. Restáuralo para continuar.
            </p>
          )}
          {session.experimentKind === "synthetic" && (
            <p className="fine-note">
              Caso de prueba sintético, separado de los ensayos reales.
            </p>
          )}
          {session.lastError && (
            <p className="error" role="alert">
              {errorMessages[session.lastError] ?? session.lastError}
            </p>
          )}
          {!session.discovery ? (
            <>
              <p>
                El análisis está pendiente. Puedes retomarlo utilizando el
                proveedor seleccionado.
              </p>
              <button
                className="primary"
                onClick={() => next(session)}
                disabled={work.isPending || !selected || !!session.archivedAt}
              >
                Retomar análisis
              </button>
            </>
          ) : (
            <>
              <div className="integration-section">
                <h2>Requisitos identificados</h2>
                <ul className="ai-list">
                  {session.discovery.requirements.map((r) => (
                    <li key={r.id}>
                      <strong>{r.id}</strong> {r.description}
                      <small>
                        {r.mandatory ? "Obligatorio" : "Opcional"} ·{" "}
                        {(
                          {
                            idea: "Idea inicial",
                            context: "Contexto",
                            clarification: "Aclaración",
                            assumption: "Supuesto",
                          } as Record<string, string>
                        )[r.source] ?? r.source}
                      </small>
                    </li>
                  ))}
                </ul>
              </div>
              {session.discovery.contradictions.length > 0 && (
                <div className="integration-section">
                  <h2>Contradicciones</h2>
                  {session.discovery.contradictions.map((conflict, i) => (
                    <div className="conflict-row" key={i}>
                      <p>{conflict.first}</p>
                      <p>{conflict.second}</p>
                      <strong>{conflict.question}</strong>
                      <button
                        type="button"
                        className="text-button"
                        disabled={work.isPending || !!session.archivedAt}
                        onClick={() => answerQuestion(conflict.question)}
                      >
                        Resolver contradicción <ArrowRight size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {session.discovery.questions.length > 0 && (
                <div className="integration-section">
                  <h2>Preguntas abiertas</h2>
                  <ul className="plain-list">
                    {session.discovery.questions.map((q, i) => (
                      <li key={i}>
                        {q}{" "}
                        <button
                          type="button"
                          className="text-button"
                          disabled={work.isPending || !!session.archivedAt}
                          onClick={() => answerQuestion(q)}
                        >
                          Responder <ArrowRight size={16} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {session.discovery.assumptions.length > 0 && (
                <div className="integration-section">
                  <h2>Supuestos</h2>
                  <ul className="plain-list">
                    {session.discovery.assumptions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}
              <form
                className="connection-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  clarify();
                }}
              >
                <label htmlFor="clarification">
                  Aclarar o corregir una decisión
                </label>
                <textarea
                  id="clarification"
                  ref={clarificationField}
                  rows={3}
                  value={clarification}
                  onChange={(e) => setClarification(e.target.value)}
                  placeholder="Explica qué debe hacer el producto…"
                  maxLength={4000}
                />
                <button
                  type="submit"
                  className="secondary"
                  disabled={
                    work.isPending ||
                    !selected ||
                    !!session.archivedAt ||
                    !clarification.trim()
                  }
                >
                  <MessageSquare size={18} /> Actualizar descubrimiento
                </button>
              </form>
              {!session.plan && !session.discovery.contradictions.length && (
                <button
                  className="primary"
                  disabled={work.isPending || !selected || !!session.archivedAt}
                  onClick={() => next(session)}
                >
                  Generar plan provisional <ArrowRight size={18} />
                </button>
              )}
            </>
          )}
          {session.clarifications.length > 0 && (
            <section className="integration-section">
              <details>
                <summary>
                  Historial de aclaraciones ({session.clarifications.length})
                </summary>
                <ol className="plain-list">
                  {session.clarifications.map((entry, index) => (
                    <li key={index}>
                      <strong>
                        {new Date(entry.at).toLocaleString("es-ES")}
                      </strong>
                      <p>{entry.answer}</p>
                    </li>
                  ))}
                </ol>
              </details>
            </section>
          )}
          {session.plan && (
            <div className="integration-section">
              <div className="section-heading">
                <div>
                  <h2>
                    {session.approvedAt ? "Plan aprobado" : "Plan provisional"}
                  </h2>
                  <p>
                    Referencias de requisitos, tareas y pruebas comprobadas.
                  </p>
                </div>
                <Check size={22} aria-hidden="true" />
              </div>
              {session.plan.unresolved.length > 0 && (
                <p className="fine-note">
                  Hay decisiones pendientes. Acláralas antes de aprobar el
                  proyecto.
                </p>
              )}
              {session.plan.unresolved.length > 0 && (
                <ul className="plain-list">
                  {session.plan.unresolved.map((question, index) => (
                    <li key={index}>{question}</li>
                  ))}
                </ul>
              )}
              <h3>Arquitectura</h3>
              <ul className="ai-list">
                {session.plan.architecture.map((item, i) => (
                  <li key={i}>
                    <strong>{item.component}</strong>
                    <p>{item.rationale}</p>
                  </li>
                ))}
              </ul>
              <h3>Tareas</h3>
              <ul className="ai-list">
                {session.plan.tasks.map((item) => (
                  <li key={item.id}>
                    <strong>{item.id}</strong> {item.description}
                    <small>{item.requirementIds.join(", ")}</small>
                  </li>
                ))}
              </ul>
              <h3>Pruebas de aceptación</h3>
              <ul className="ai-list">
                {session.plan.tests.map((item) => (
                  <li key={item.id}>
                    <strong>
                      {item.id} ({item.requirementId})
                    </strong>{" "}
                    {item.criterion}
                  </li>
                ))}
              </ul>
              {!session.approvedAt &&
                !session.plan.unresolved.length &&
                !session.discovery?.contradictions.length && (
                  <div className="approval-area">
                    <p>
                      Comprueba el plan y los supuestos antes de aprobar esta
                      versión.
                    </p>
                    <button
                      className="primary"
                      disabled={work.isPending || !!session.archivedAt}
                      onClick={approve}
                    >
                      Aprobar encargo <Check size={18} />
                    </button>
                  </div>
                )}
            </div>
          )}
          {session.approvedAt && (
            <section className="integration-section">
              <h2>Entrega aprobada</h2>
              <p>Esta versión queda guardada de forma inmutable.</p>
              {exports.isLoading ? (
                <p role="status">Preparando documentos…</p>
              ) : exports.isError ? (
                <p role="alert" className="error">
                  {errorText(exports.error)}
                </p>
              ) : (
                exports.data && (
                  <>
                    <div className="delivery-actions">
                      <button
                        className="primary"
                        onClick={() => downloadPackage(exports.data!)}
                      >
                        <ArrowDownToLine size={18} /> Descargar paquete
                      </button>
                      <button
                        className="secondary"
                        onClick={() => copyPrompt(exports.data!)}
                      >
                        <Clipboard size={18} /> Copiar prompt maestro
                      </button>
                    </div>
                    {deliveryNotice && (
                      <p role="status" className="notice">
                        {deliveryNotice}
                      </p>
                    )}
                    <GithubPublish
                      files={exports.data}
                      onSettings={onSettings}
                    />
                  </>
                )
              )}
            </section>
          )}
          {session.metrics.length > 0 && (
            <div className="integration-section">
              <h2>Consumo de la sesión</h2>
              {session.metrics.map((metric, i) => (
                <p key={i}>
                  {metric.model} · {Math.round(metric.latencyMs)} ms ·{" "}
                  {metric.usage
                    ? metric.usage.inputTokens +
                      " tokens de entrada / " +
                      metric.usage.outputTokens +
                      " de salida"
                    : "Consumo no disponible"}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
      {sessions.isError && (
        <div className="error" role="alert">
          No se pudo consultar el historial.{" "}
          <button className="secondary" onClick={() => void sessions.refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {sessions.isLoading && <p role="status">Cargando proyectos…</p>}
      {sessions.data && sessions.data.length > 0 && (
        <section className="integration-section">
          <div className="section-heading">
            <h2>Proyectos guardados</h2>
            <button
              className="text-button"
              onClick={() => setShowArchived(!showArchived)}
            >
              {showArchived ? "Ver activos" : "Ver archivados"}
            </button>
          </div>
          <div className="saved-sessions">
            {sessions.data
              .filter((item) => !!item.archivedAt === showArchived)
              .map((item) => (
                <button
                  type="button"
                  className="session-row"
                  key={item.id}
                  disabled={work.isPending}
                  onClick={() => {
                    setSession(item);
                    setClarification("");
                    setFailure("");
                    setRenaming(false);
                    requestAnimationFrame(() => {
                      resultHeading.current?.focus();
                      resultHeading.current?.scrollIntoView({ block: "start" });
                    });
                  }}
                >
                  <span>{item.title ?? item.idea.idea}</span>
                  <small>
                    {item.experimentKind === "synthetic" ? "Prueba · " : ""}
                    {item.approvedAt
                      ? "Plan aprobado"
                      : item.status === "complete"
                        ? "Plan provisional"
                        : item.status === "paused"
                          ? "Pendiente"
                          : "En curso"}
                  </small>
                  <ArrowRight size={17} />
                </button>
              ))}
          </div>
        </section>
      )}
    </section>
  );
}
