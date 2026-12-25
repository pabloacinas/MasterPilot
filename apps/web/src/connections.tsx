import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  GitBranch,
  KeyRound,
  Plus,
  Settings,
  Trash2,
} from "lucide-react";
import type {
  GithubStatus,
  ProviderInput,
  ProviderKind,
  ProviderProfile,
} from "@masterpilot/contracts";
import { api, errorText } from "./api.ts";
import { usePreferences } from "./preferences.ts";

const defaults: Record<
  ProviderKind,
  { name: string; baseUrl: string; model: string; billing: "free" | "credits" }
> = {
  gemini: {
    name: "Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-3.5-flash-lite",
    billing: "free",
  },
  "openai-compatible": {
    name: "OpenAI compatible",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-5-mini",
    billing: "credits",
  },
  anthropic: {
    name: "Anthropic",
    baseUrl: "https://api.anthropic.com/v1",
    model: "claude-sonnet-4-6",
    billing: "credits",
  },
};
const providerQuery = {
  queryKey: ["providers"],
  queryFn: () => api<ProviderProfile[]>("/providers"),
};
const githubQuery = {
  queryKey: ["github-status"],
  queryFn: () => api<GithubStatus>("/github/status"),
  retry: false,
};
type Form = ProviderInput & { apiKey: string };
const formFor = (kind: ProviderKind): Form => ({
  kind,
  ...defaults[kind],
  apiKey: "",
});

export function Connections() {
  const preferences = usePreferences();
  const queryClient = useQueryClient();
  const providers = useQuery(providerQuery);
  const github = useQuery(githubQuery);
  const [form, setForm] = useState<Form>(formFor("gemini"));
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  const [token, setToken] = useState("");
  const [tokenForm, setTokenForm] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [models, setModels] = useState<string[]>([]);
  const [connection, setConnection] = useState<{ ok: boolean; text: string }>();
  function resetConnection() {
    setModels([]);
    setConnection(undefined);
  }
  async function checkConnection(draft: Form) {
    resetConnection();
    try {
      const result = await api<string[]>("/providers/check", "POST", {
        id: draft.id,
        kind: draft.kind,
        baseUrl: draft.baseUrl,
        apiKey: draft.apiKey.trim() || undefined,
      });
      setModels(result);
      if (result.length && !result.includes(draft.model)) setField("model", "");
      setConnection({
        ok: true,
        text: result.length
          ? "Conexión correcta. Elige entre " +
            result.length +
            (result.length === 1 ? " modelo." : " modelos.")
          : "Conexión correcta. El proveedor no devolvió modelos. Puedes escribir el identificador.",
      });
    } catch (error) {
      setConnection({
        ok: false,
        text: "No se pudo verificar la conexión. " + errorText(error),
      });
    }
    return "";
  }
  const formOpen = editing || (providers.isSuccess && !providers.data.length);
  function setField<K extends keyof Form>(key: K, value: Form[K]) {
    if (key === "apiKey" || key === "baseUrl" || key === "kind")
      resetConnection();
    setForm((current) => ({ ...current, [key]: value }));
  }
  function announce() {
    setMessage("");
    setFailure("");
  }
  const action = useMutation({
    mutationFn: async (fn: () => Promise<string>) => fn(),
    onMutate: announce,
    onSuccess: (message) => {
      setMessage(message);
      void queryClient.invalidateQueries({ queryKey: ["providers"] });
      void queryClient.invalidateQueries({ queryKey: ["github-status"] });
    },
    onError: (error) => setFailure(errorText(error)),
    onSettled: () => setActionId(null),
  });
  function perform(id: string, fn: () => Promise<string>) {
    setActionId(id);
    action.mutate(fn);
  }
  function focusEditor() {
    requestAnimationFrame(() =>
      document.getElementById("provider-kind")?.focus(),
    );
  }
  function edit(profile: ProviderProfile) {
    resetConnection();
    setForm({ ...profile, apiKey: "" });
    setEditing(true);
    announce();
    focusEditor();
  }
  function startNew() {
    resetConnection();
    setForm(formFor("gemini"));
    setEditing(true);
    announce();
    focusEditor();
  }
  function save() {
    perform("save", async () => {
      await api("/providers", "POST", {
        ...form,
        apiKey: form.apiKey.trim() || undefined,
      });
      resetConnection();
      setForm(formFor(form.kind));
      setEditing(false);
      return "Proveedor guardado.";
    });
  }
  return (
    <section className="integration-screen">
      <div className="intro">
        <h1 tabIndex={-1}>Conexiones</h1>
        <p>
          Elige qué modelo utilizará MasterPilot y conecta tu cuenta de GitHub.
          Las claves se guardan cifradas en tu ordenador.
        </p>
      </div>
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      {failure && (
        <p className="error" role="alert">
          {failure}
        </p>
      )}
      <section
        className="integration-section"
        aria-labelledby="preferences-heading"
      >
        <div className="section-heading">
          <div>
            <h2 id="preferences-heading">Preferencias</h2>
            <p>
              Personaliza el espacio local y el idioma inicial de tus encargos.
            </p>
          </div>
        </div>
        <div className="connection-fields">
          <div>
            <label htmlFor="app-theme">Tema</label>
            <select
              id="app-theme"
              value={preferences.theme}
              onChange={(event) =>
                preferences.setTheme(
                  event.target.value as "light" | "dark" | "system",
                )
              }
            >
              <option value="light">Claro</option>
              <option value="dark">Oscuro</option>
              <option value="system">Sistema</option>
            </select>
          </div>
          <div>
            <label htmlFor="default-locale">Idioma inicial del encargo</label>
            <select
              id="default-locale"
              value={preferences.locale}
              onChange={(event) =>
                preferences.setLocale(event.target.value as "es" | "en")
              }
            >
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>
      </section>
      <section
        className="integration-section"
        aria-labelledby="providers-heading"
      >
        <div className="section-heading">
          <div>
            <h2 id="providers-heading">Inteligencia artificial</h2>
            <p>
              Configura varias cuentas y cambia de modelo cuando lo necesites.
            </p>
          </div>
          <button
            className="secondary compact-action"
            disabled={action.isPending}
            onClick={startNew}
          >
            <Plus size={18} /> Añadir proveedor
          </button>
        </div>
        {providers.isLoading ? (
          <p className="muted-status" role="status">
            Cargando proveedores…
          </p>
        ) : providers.isError ? (
          <p className="error" role="alert">
            No se pudo conectar al servidor local.{" "}
            <button
              className="secondary"
              onClick={() => void providers.refetch()}
            >
              Reintentar
            </button>
          </p>
        ) : !providers.data?.length ? (
          <p className="muted-status">
            Todavía no hay ningún proveedor guardado.
          </p>
        ) : (
          <div className="provider-list">
            {providers.data.map((profile) => (
              <article className="provider-row" key={profile.id}>
                <div className="provider-info">
                  <h3>
                    {profile.name}{" "}
                    {profile.selected && (
                      <span className="provider-active">
                        <Check size={16} /> Activo
                      </span>
                    )}
                  </h3>
                  <p className="provider-model">{profile.model}</p>
                  <small>
                    {profile.kind === "openai-compatible"
                      ? "Compatible OpenAI"
                      : profile.kind === "gemini"
                        ? "API Gemini"
                        : "API Anthropic"}{" "}
                    ·{" "}
                    {profile.billing === "free"
                      ? "Cuota gratuita declarada"
                      : "Usa tus créditos"}{" "}
                    · Clave guardada
                  </small>
                </div>
                <div className="provider-actions">
                  {!profile.selected && (
                    <button
                      className="text-button"
                      disabled={action.isPending}
                      aria-label={"Seleccionar " + profile.name}
                      onClick={() =>
                        perform(profile.id, async () => {
                          await api(
                            "/providers/" + profile.id + "/select",
                            "POST",
                            {},
                          );
                          return "Proveedor activo actualizado.";
                        })
                      }
                    >
                      Seleccionar
                    </button>
                  )}
                  <button
                    className="text-button"
                    disabled={action.isPending || editing}
                    onClick={() => {
                      edit(profile);
                      perform("check", () =>
                        checkConnection({ ...profile, apiKey: "" }),
                      );
                    }}
                  >
                    {actionId === profile.id && action.isPending
                      ? "Comprobando…"
                      : "Probar conexión"}
                  </button>
                  <button
                    className="text-button"
                    onClick={() => edit(profile)}
                    disabled={action.isPending || editing}
                  >
                    <Settings size={16} /> Editar{" "}
                    <span className="sr-only">{profile.name}</span>
                  </button>
                  <button
                    className="minimal-icon"
                    aria-label={"Eliminar proveedor " + profile.name}
                    disabled={action.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          "¿Eliminar el perfil y su clave guardada?",
                        )
                      )
                        perform(profile.id, async () => {
                          await api("/providers/" + profile.id, "DELETE");
                          return "Proveedor eliminado.";
                        });
                    }}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
        {formOpen && (
          <form
            className="connection-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!action.isPending) save();
            }}
          >
            <h3>{form.id ? "Editar proveedor" : "Añadir proveedor"}</h3>
            <fieldset className="connection-fields" disabled={action.isPending}>
              <div>
                <label htmlFor="provider-kind">Tipo de API</label>
                <select
                  id="provider-kind"
                  value={form.kind}
                  onChange={(event) => {
                    resetConnection();
                    setForm({
                      ...formFor(event.target.value as ProviderKind),
                      id: form.id,
                    });
                  }}
                >
                  <option value="gemini">Gemini nativa</option>
                  <option value="openai-compatible">
                    OpenAI compatible (OpenAI, ApiMart, OpenRouter…)
                  </option>
                  <option value="anthropic">Anthropic nativa</option>
                </select>
              </div>
              <div>
                <label htmlFor="provider-name">Nombre</label>
                <input
                  id="provider-name"
                  value={form.name}
                  onChange={(e) => setField("name", e.target.value)}
                  required
                />
              </div>
              <div className="full-field">
                <label htmlFor="provider-url">URL base de la API</label>
                <input
                  id="provider-url"
                  type="url"
                  value={form.baseUrl}
                  onChange={(e) => setField("baseUrl", e.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="provider-billing">Facturación</label>
                <select
                  id="provider-billing"
                  value={form.billing}
                  onChange={(e) =>
                    setField("billing", e.target.value as "free" | "credits")
                  }
                >
                  <option value="free">Cuota gratuita de mi cuenta</option>
                  <option value="credits">
                    Créditos propios o facturación
                  </option>
                </select>
              </div>
              <div className="full-field">
                <label htmlFor="provider-key">Clave API</label>
                <input
                  id="provider-key"
                  type="password"
                  autoComplete="off"
                  placeholder={
                    form.id
                      ? "Deja vacío para mantener la clave guardada"
                      : "Introduce la clave de tu cuenta"
                  }
                  value={form.apiKey}
                  onChange={(e) => setField("apiKey", e.target.value)}
                  required={!form.id}
                />
                <small>
                  La clave no se devuelve al navegador tras guardar. Si cambias
                  de API o URL, introduce una clave nueva.
                </small>
              </div>
              <div className="full-field">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => perform("check", () => checkConnection(form))}
                >
                  {actionId === "check" ? "Comprobando…" : "Probar conexión"}
                </button>
                <small>
                  Comprueba la clave consultando el catálogo, sin generar texto.
                </small>
                <div role="status">
                  {actionId === "check" && (
                    <p>Consultando modelos del proveedor…</p>
                  )}
                  {connection?.ok && (
                    <p className="notice">{connection.text}</p>
                  )}
                </div>
                {connection && !connection.ok && (
                  <p className="error" role="alert">
                    {connection.text}
                  </p>
                )}
              </div>
              <div className="full-field">
                <label htmlFor="provider-model">Modelo</label>
                {models.length ? (
                  <select
                    id="provider-model"
                    required
                    value={form.model}
                    onChange={(e) => setField("model", e.target.value)}
                  >
                    <option value="" disabled>
                      Elige un modelo
                    </option>
                    {models.map((model) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="provider-model"
                    value={form.model}
                    required
                    onChange={(e) => setField("model", e.target.value)}
                  />
                )}
              </div>
            </fieldset>
            <div className="question-actions">
              <button
                className="primary"
                type="submit"
                disabled={action.isPending}
              >
                {actionId === "save" ? "Guardando…" : "Guardar proveedor"}
              </button>
              {editing && (
                <button
                  className="secondary"
                  type="button"
                  disabled={action.isPending}
                  onClick={() => {
                    resetConnection();
                    setEditing(false);
                    setForm(formFor("gemini"));
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        )}
      </section>
      <section className="integration-section" aria-labelledby="github-heading">
        <div className="section-heading">
          <div>
            <h2 id="github-heading">GitHub</h2>
            <p>
              Conecta tu cuenta para crear repositorios privados a partir de tus
              entregas.
            </p>
          </div>
          <GitBranch size={24} aria-hidden="true" />
        </div>
        {github.isLoading ? (
          <p className="muted-status" role="status">
            Consultando conexión…
          </p>
        ) : github.isError ? (
          <div className="error" role="alert">
            No se pudo consultar GitHub.{" "}
            <button className="secondary" onClick={() => void github.refetch()}>
              Reintentar
            </button>
          </div>
        ) : github.data?.connected ? (
          <div className="connected-row">
            <div>
              <strong>
                <Check size={17} /> Conectado como {github.data.login}
              </strong>
              <p>
                {github.data.mode === "cli"
                  ? "Sesión de GitHub CLI"
                  : "Token personal"}
              </p>
            </div>
            <button
              className="secondary"
              disabled={action.isPending}
              onClick={() =>
                perform("github", async () => {
                  await api("/github/disconnect", "POST", {});
                  return "GitHub desconectado de MasterPilot.";
                })
              }
            >
              Desconectar
            </button>
          </div>
        ) : (
          <div className="github-connect">
            <p>
              Si ya has iniciado sesión en GitHub CLI, puedes autorizar su
              sesión local. También puedes utilizar un token personal con los
              permisos necesarios.
            </p>
            <div className="delivery-actions">
              <button
                className="primary"
                disabled={action.isPending}
                onClick={() =>
                  perform("github", async () => {
                    const result = await api<GithubStatus>(
                      "/github/connect",
                      "POST",
                      { mode: "cli" },
                    );
                    return "Conectado como " + result.login;
                  })
                }
              >
                {actionId === "github"
                  ? "Conectando…"
                  : "Conectar con GitHub CLI"}
              </button>
              <button
                className="secondary"
                onClick={() => setTokenForm(!tokenForm)}
              >
                <KeyRound size={17} /> Usar token personal
              </button>
            </div>
            {tokenForm && (
              <form
                className="connection-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  perform("github", async () => {
                    const result = await api<GithubStatus>(
                      "/github/connect",
                      "POST",
                      { mode: "token", token },
                    );
                    setToken("");
                    setTokenForm(false);
                    return "Conectado como " + result.login;
                  });
                }}
              >
                <label htmlFor="github-token">Token personal de GitHub</label>
                <input
                  id="github-token"
                  type="password"
                  autoComplete="off"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  required
                />
                <button
                  className="primary"
                  type="submit"
                  disabled={action.isPending}
                >
                  Conectar token
                </button>
              </form>
            )}
          </div>
        )}
        <p className="fine-note">
          MasterPilot crea repositorios privados cuando se lo pidas. El
          seguimiento de ejecuciones se autorizará por separado.
        </p>
      </section>
    </section>
  );
}

export function GithubPublish({
  sessionId,
  snapshot,
  onSettings,
}: {
  sessionId: string;
  snapshot: string;
  onSettings: () => void;
}) {
  const github = useQuery(githubQuery);
  const [name, setName] = useState("");
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [result, setResult] = useState<{
    status: string;
    url: string | null;
    error: string | null;
  } | null>(null);
  const mutation = useMutation({
    mutationFn: () =>
      api<{ status: string; url: string | null; error: string | null }>(
        "/github/export",
        "POST",
        {
          requestId,
          name,
          confirmedPrivate: true,
          sessionId,
          snapshot,
          login: github.data?.login,
        },
      ),
    onSuccess: setResult,
  });
  return (
    <section className="github-publish">
      <h2>Repositorio GitHub</h2>
      {github.isError ? (
        <p role="alert" className="error">
          No se pudo consultar GitHub.{" "}
          <button className="secondary" onClick={() => void github.refetch()}>
            Reintentar
          </button>
        </p>
      ) : github.isLoading ? (
        <p role="status">Consultando GitHub…</p>
      ) : !github.data?.connected ? (
        <>
          <p>
            Conecta GitHub para enviar este encargo a un repositorio privado.
          </p>
          <button className="secondary" onClick={onSettings}>
            Configurar GitHub
          </button>
        </>
      ) : (
        <>
          <p>
            Se creará un repositorio privado en la cuenta {github.data.login}.
            Los archivos corresponden al encargo aprobado.
          </p>
          <form
            className="repo-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (
                window.confirm(
                  "¿Crear un repositorio privado con estos archivos?",
                )
              )
                mutation.mutate();
            }}
          >
            <div>
              <label htmlFor="repo-name">Nombre del repositorio</label>
              <input
                id="repo-name"
                placeholder="mi-proyecto"
                pattern="[A-Za-z0-9][A-Za-z0-9._\-]*"
                disabled={mutation.isPending}
                maxLength={80}
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setRequestId(crypto.randomUUID());
                  setResult(null);
                }}
              />
            </div>
            <button
              className="primary"
              disabled={mutation.isPending || result?.status === "complete"}
              type="submit"
            >
              <GitBranch size={18} />
              {mutation.isPending ? "Creando…" : "Crear repositorio privado"}
            </button>
          </form>
          {mutation.error && (
            <p role="alert" className="error">
              {errorText(mutation.error)}
            </p>
          )}
          {result && (
            <div
              className={result.status === "complete" ? "notice" : "error"}
              role="status"
            >
              {result.status === "complete"
                ? "Repositorio creado y archivos publicados."
                : "La entrega no se completó. " +
                  (result.error ?? "Puedes reintentar.")}{" "}
              {result.url && (
                <a href={result.url} target="_blank" rel="noreferrer">
                  Abrir repositorio
                </a>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
