import { startAuthentication, startRegistration, type PublicKeyCredentialCreationOptionsJSON, type PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/browser";
import { apiFetch } from "@/lib/api";
import type { AuthResponse } from "@/types/Auth";

export type SavedPasskey = { id: string; name: string; createdAt: string; lastUsedAt: string | null };

/** The browser's own errors are technical; say what happened in plain words. */
export const passkeyError = (error: unknown) => {
  if (error instanceof Error) {
    if (error.name === "NotAllowedError" || error.name === "AbortError") return "Cancelled. Nothing was changed.";
    if (error.name === "InvalidStateError") return "This device already has a passkey for your account.";
    if (error.name === "SecurityError") return "Passkeys need the site's proper web address (not an IP address).";
    return error.message;
  }
  return "Something went wrong with the passkey";
};

export const listPasskeys = () => apiFetch<{ passkeys: SavedPasskey[] }>("/auth/passkeys", { notifyOnError: false });

export async function addPasskey(password: string) {
  const { options, challengeId } = await apiFetch<{ options: PublicKeyCredentialCreationOptionsJSON; challengeId: string }>(
    "/auth/passkeys/register/options", { method: "POST", notifyOnError: false, body: JSON.stringify({ password }) });
  const response = await startRegistration({ optionsJSON: options });
  await apiFetch("/auth/passkeys/register", { method: "POST", notifyOnError: false, body: JSON.stringify({ challengeId, response }) });
}

export const removePasskey = (id: string) => apiFetch(`/auth/passkeys/${id}`, { method: "DELETE", notifyOnError: false });

export async function signInWithPasskey(rememberMe: boolean) {
  const { options, challengeId } = await apiFetch<{ options: PublicKeyCredentialRequestOptionsJSON; challengeId: string }>(
    "/auth/passkeys/login/options", { method: "POST", notifyOnError: false, publicRequest: true });
  const response = await startAuthentication({ optionsJSON: options });
  return apiFetch<AuthResponse>("/auth/passkeys/login", { method: "POST", notifyOnError: false, publicRequest: true, body: JSON.stringify({ challengeId, response, rememberMe }) });
}
