export const errorMessages: Record<string, string> = {
  sensitive_content:
    "El paquete parece contener credenciales. Revisa y corrige el contenido antes de continuar.",
  session_busy:
    "Hay una respuesta en curso. Vuelve a abrir el proyecto para consultar su estado.",
  authorization_required: "Comprueba la clave y la autorización del proveedor.",
  invalid_configuration:
    "Revisa la URL y el nombre del modelo. Es posible que el modelo ya no esté disponible.",
  provider_unavailable:
    "El proveedor no respondió. Puedes volver a intentarlo sin perder el progreso.",
  provider_insufficient_balance:
    "El proveedor rechazó la solicitud por saldo insuficiente. El avance está guardado.",
  provider_model_limit_unknown:
    "Esta API exige un máximo de salida, pero no informó del máximo del modelo.",
  quota_exhausted:
    "Has alcanzado el límite del proveedor. El progreso está guardado.",
  provider_output_truncated:
    "El proveedor cortó la respuesta al alcanzar el límite de salida. Puedes retomar este paso con el mismo proyecto.",
  provider_output_filtered:
    "El proveedor bloqueó la respuesta con su filtro de contenido. Revisa el encargo y vuelve a intentarlo.",
  provider_empty_output:
    "El proveedor terminó la solicitud sin devolver texto. Puedes retomar este paso.",
  provider_invalid_json:
    "El proveedor devolvió texto que no se pudo leer como JSON. Puedes retomar este paso.",
  provider_invalid_envelope:
    "La API devolvió una respuesta sin el formato esperado del servicio. Puedes retomar este paso.",
  provider_schema_mismatch:
    "La respuesta del modelo es JSON, pero faltan campos requeridos o tienen un formato incorrecto. Puedes retomar este paso.",
  invalid_response:
    "El modelo devolvió una respuesta que no cumple el formato esperado. Puedes reintentarlo.",
  provider_models_unavailable:
    "El proveedor no permite consultar sus modelos. Puedes escribir su identificador manualmente.",
  api_key_required:
    "Introduce una clave para este proveedor o cuando cambies su endpoint.",
  github_cli_not_authenticated:
    "La CLI de GitHub no está autenticada. Ejecuta gh auth login en tu terminal o introduce un token.",
  github_http_401: "GitHub no aceptó la credencial.",
  github_http_403: "La credencial de GitHub no tiene los permisos necesarios.",
  github_http_422:
    "GitHub rechazó el nombre o los datos del repositorio. Comprueba si ya existe.",
  github_not_connected: "Conecta GitHub primero.",
  unresolved_decisions:
    "Resuelve todas las decisiones pendientes antes de aprobar.",
  approval_required: "Aprueba el encargo para preparar su entrega.",
  session_archived: "Restaura el proyecto archivado para continuar.",
  session_changed: "El encargo cambió. Vuelve a revisar la versión actual.",
  clarification_required:
    "Hay decisiones contradictorias. Resuélvelas antes de generar el plan.",
};

export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch("/api" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response
    .json()
    .catch(() => ({ error: { code: "provider_unavailable" } }));
  if (!response.ok) {
    const code = result.error?.code ?? "request_failed";
    throw new Error(
      errorMessages[code] ??
        "No se pudo completar la operación. Comprueba la conexión e inténtalo de nuevo.",
    );
  }
  return result as T;
}

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "No se pudo completar la operación.";
