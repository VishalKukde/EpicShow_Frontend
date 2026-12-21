// export const API_URL = "http://localhost:5000";
// export const API_URL = "http://192.168.29.21:5000";

import { getToken, setToken } from "@/lib/tokenStore";
import { toast } from "@/lib/toast";
import { trackRequest } from "@/lib/serverActivity";

export function getApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    const isLocalhost = hostname === "localhost" || hostname === "127.0.0.1";
    if (isLocalhost) {
      const configured = process.env.NEXT_PUBLIC_API_URL;
      if (!configured || configured.includes("onrender.com")) {
        return "http://localhost:5000";
      }
      return configured;
    }
  }
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
}

let isRefreshing = false;

type ApiRequestOptions = RequestInit & {
  notifyOnError?: boolean;
  publicRequest?: boolean;
};

function extractErrorMessage(payload: unknown, fallback = "Request failed") {
  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    typeof (payload as { message?: unknown }).message === "string"
  ) {
    const message = (payload as { message: string }).message.trim();
    if (message) return message;
  }

  return fallback;
}

async function parseJsonSafe(res: Response) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function shouldShowErrorToast(path: string, notifyOnError?: boolean) {
  if (typeof notifyOnError === "boolean") {
    return notifyOnError;
  }

  // Avoid noisy toast on silent refresh checks during bootstrap.
  return !path.includes("/auth/refresh");
}

/**
 * Calls the API and returns the parsed JSON body.
 *
 * Pass the expected shape to get a typed result:
 *   const data = await apiFetch<{ campaigns: Campaign[] }>("/notifications/broadcasts");
 *
 * Without a type argument it behaves as before (untyped), so existing callers keep working.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- default keeps untyped callers compiling
export async function apiFetch<T = any>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { notifyOnError, publicRequest, ...requestOptions } = options;
  const isAuthPublicPath =
    path.includes("/auth/login") ||
    path.includes("/auth/register") ||
    path.includes("/auth/refresh") ||
    // Admin sign-in and enrolment are entry points too: a 401 there means a bad
    // credential, not an expired session, so it must surface as-is rather than
    // kicking off a token refresh. Only these three — the admin 2FA routes used
    // from inside a session still need the normal refresh behaviour.
    path.includes("/auth/admin/login") ||
    path.includes("/auth/admin/totp/setup") ||
    path.includes("/auth/admin/totp/activate");

  const shouldNotifyError = shouldShowErrorToast(path, notifyOnError);
  let hasToastedError = false;

  const toastError = (message: string) => {
    if (!shouldNotifyError || hasToastedError) return;
    hasToastedError = true;
    toast.error(message);
  };

  const makeRequest = async (accessToken: string | null) => {
    const done = trackRequest(path);
    return fetch(`${getApiBaseUrl()}${path}`, {
      ...requestOptions,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(requestOptions.headers || {}),
        ...(!publicRequest && accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
    }).then(
      (res) => { done(true); return res; },
      (error) => { done(false); throw error; }
    );
  };

  try {
    let token = getToken();
    let res = await makeRequest(token);

    // Skip refresh flow for auth entry endpoints; surface backend error directly.
    if (isAuthPublicPath) {
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        const message = extractErrorMessage(data);
        toastError(message);
        throw new Error(message);
      }
      return data as T;
    }

    // Handle access token expiry.
    if (res.status === 401 && !publicRequest) {
      if (!isRefreshing) {
        isRefreshing = true;

        try {
          const refreshRes = await fetch(
            `${getApiBaseUrl()}/auth/refresh`,
            {
              method: "POST",
              credentials: "include",
            }
          );

          if (!refreshRes.ok) throw new Error("Refresh failed");

          const refreshData = await refreshRes.json();
          setToken(refreshData.accessToken);
          token = refreshData.accessToken;
        } catch {
          setToken(null);

          // The door-staff scanner page has its own sign-in and must never be redirected.
          if (typeof window !== "undefined" && window.location.pathname.startsWith("/scan/")) {
            throw new Error("Not signed in");
          }

          if (
            typeof window !== "undefined" &&
            !window.location.pathname.startsWith("/login")
          ) {
            window.location.href = "/login";
          }

          const message = "Session expired. Please login again.";
          toastError(message);
          throw new Error(message);
        } finally {
          isRefreshing = false;
        }
      } else {
        // If already refreshing, wait briefly and reuse refreshed token.
        await new Promise((resolve) => setTimeout(resolve, 300));
        token = getToken();
      }

      // Retry original request once.
      res = await makeRequest(token);
    }

    const data = await parseJsonSafe(res);

    if (!res.ok) {
      const message = extractErrorMessage(data);
      toastError(message);
      throw new Error(message);
    }

    return data as T;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    toastError(message);
    throw error instanceof Error ? error : new Error(message);
  }
}

export async function apiDownload(path: string, options: ApiRequestOptions = {}) {
  const { notifyOnError, ...requestOptions } = options;
  const shouldNotifyError = shouldShowErrorToast(path, notifyOnError);
  let hasToastedError = false;

  const toastError = (message: string) => {
    if (!shouldNotifyError || hasToastedError) return;
    hasToastedError = true;
    toast.error(message);
  };

  const makeRequest = async (accessToken: string | null) => {
    const done = trackRequest(path);
    return fetch(`${getApiBaseUrl()}${path}`, {
      ...requestOptions,
      credentials: "include",
      headers: {
        ...(requestOptions.headers || {}),
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
    }).then(
      (res) => { done(true); return res; },
      (error) => { done(false); throw error; }
    );
  };

  try {
    let token = getToken();
    let res = await makeRequest(token);

    if (res.status === 401) {
      if (!isRefreshing) {
        isRefreshing = true;

        try {
          const refreshRes = await fetch(
            `${getApiBaseUrl()}/auth/refresh`,
            {
              method: "POST",
              credentials: "include",
            }
          );

          if (!refreshRes.ok) throw new Error("Refresh failed");

          const refreshData = await refreshRes.json();
          setToken(refreshData.accessToken);
          token = refreshData.accessToken;
        } catch {
          setToken(null);

          // The door-staff scanner page has its own sign-in and must never be redirected.
          if (typeof window !== "undefined" && window.location.pathname.startsWith("/scan/")) {
            throw new Error("Not signed in");
          }

          if (
            typeof window !== "undefined" &&
            !window.location.pathname.startsWith("/login")
          ) {
            window.location.href = "/login";
          }

          const message = "Session expired. Please login again.";
          toastError(message);
          throw new Error(message);
        } finally {
          isRefreshing = false;
        }
      } else {
        await new Promise((resolve) => setTimeout(resolve, 300));
        token = getToken();
      }

      res = await makeRequest(token);
    }

    if (!res.ok) {
      let message = "Request failed";
      const contentType = res.headers.get("content-type") || "";

      if (contentType.includes("application/json")) {
        const data = await parseJsonSafe(res);
        message = extractErrorMessage(data);
      } else {
        try {
          const text = await res.text();
          message = text || message;
        } catch {
          // Keep default fallback.
        }
      }

      toastError(message);
      throw new Error(message);
    }

    const blob = await res.blob();
    const disposition = res.headers.get("content-disposition") || "";
    const fileNameMatch = disposition.match(/filename="?([^"]+)"?/i);
    const fileName = fileNameMatch?.[1] || "statement.xlsx";

    return { blob, fileName };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    toastError(message);
    throw error instanceof Error ? error : new Error(message);
  }
}
