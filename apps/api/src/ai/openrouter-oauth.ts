import { z } from "zod";
import { ProviderError } from "./providers.ts";

function base64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export async function beginOpenRouterOAuth(callbackUrl: string) {
  const callback = new URL(callbackUrl);
  const local = ["localhost", "127.0.0.1"].includes(callback.hostname);
  if (callback.username || callback.password || (callback.protocol !== "https:" && !(local && callback.protocol === "http:"))) throw new Error("OAuth callback must use HTTPS or localhost");
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  const state = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  const auth = new URL("https://openrouter.ai/auth");
  auth.searchParams.set("callback_url", callback.toString());
  auth.searchParams.set("code_challenge", challenge);
  auth.searchParams.set("code_challenge_method", "S256");
  auth.searchParams.set("state", state);
  auth.searchParams.set("key_label", "MasterPilot");
  return {url: auth.toString(), verifier, state};
}

export async function exchangeOpenRouterCode(code: string, receivedState: string, pending: {verifier: string; state: string}, fetcher: typeof fetch = fetch): Promise<string> {
  if (!code || !receivedState || receivedState !== pending.state || !pending.verifier) throw new ProviderError("authorization_required");
  const response = await fetcher("https://openrouter.ai/api/v1/auth/keys", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({code, code_verifier: pending.verifier, code_challenge_method: "S256"}),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new ProviderError("authorization_required");
  const payload = z.object({key: z.string().min(1)}).safeParse(await response.json());
  if (!payload.success) throw new ProviderError("invalid_response");
  return payload.data.key;
}
