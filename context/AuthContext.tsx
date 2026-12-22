"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { signInWithPasskey } from "@/lib/passkey";
import { User, AuthResponse } from "@/types/Auth";
import { getToken, setToken } from "@/lib/tokenStore";
import { useBookingStore } from "@/store/bookingStore";
import { useEventBookingStore } from "@/store/eventBookingStore";
import { useGamingBookingStore } from "@/store/gamingBookingStore";
import { usePaymentStore } from "@/store/paymentStore";
import { useSportBookingStore } from "@/store/sportBookingStore";
import { useThemeStore } from "@/store/themeStore";

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  loading: boolean;
  register: (name: string, email: string, password: string, referralCode?: string) => Promise<void>;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<User | null>;
  passkeyLogin: (rememberMe?: boolean) => Promise<User | null>;
  adminLogin: (email: string, password: string, token: string) => Promise<string>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);


/**
 * Guests have no refresh cookie, so /auth/refresh answers 401 on every page load and
 * clutters the console. Remember that for the tab; any login clears it again.
 */
const GUEST_FLAG = "epicshow_guest_session";

function isKnownGuest() {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(GUEST_FLAG) === "1";
  } catch {
    return false;
  }
}

function markGuest() {
  try {
    window.sessionStorage.setItem(GUEST_FLAG, "1");
  } catch {
    // storage unavailable — fall back to calling refresh every load
  }
}

function clearGuestFlag() {
  try {
    window.sessionStorage.removeItem(GUEST_FLAG);
  } catch {
    // ignore
  }
}
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const clearSession = () => {
      if (cancelled) return;
      setUser(null);
      setAccessToken(null);
      setToken(null);
    };

    const setSession = (nextUser: User, token: string) => {
      if (cancelled) return;

      if (nextUser.status === "Suspended" || nextUser.status === "Deactivated") {
        clearSession();
        return;
      }

      setUser(nextUser);
      setAccessToken(token);
      setToken(token);

      const themeStore = useThemeStore.getState();
      themeStore.initializeForUser(nextUser.id);
      let storedMode: "light" | "dark" | null = themeStore.userThemes?.[nextUser.id] ?? null;

      if (typeof window !== "undefined") {
        try {
          const raw = localStorage.getItem("user-theme-preferences-v1");
          if (raw) {
            const parsed = JSON.parse(raw) as {
              state?: { userThemes?: Record<string, "light" | "dark"> };
            };
            const stored = parsed?.state?.userThemes?.[nextUser.id];
            if (stored === "light" || stored === "dark") {
              storedMode = stored;
            }
          }
        } catch {
          // ignore localStorage parsing errors
        }
      }

      const preferredMode = nextUser?.preferences?.darkMode ? "dark" : "light";
      themeStore.setTheme(storedMode || preferredMode);
    };

    const bootstrapAuth = async () => {
      // Guests have no refresh cookie, so calling /auth/refresh on every page load
      // just logs a 401 in the console. Remember the result for this tab instead.
      if (isKnownGuest() && !getToken()) {
        clearSession();
        // Nothing more to wait for; pages that hold back until the login check ends can carry on.
        if (!cancelled) setLoading(false);
        return;
      }

      try {
        const data: AuthResponse = await apiFetch("/auth/refresh", { method: "POST", credentials: "include" });
        clearGuestFlag();
        setSession(data.user, data.accessToken);
      } catch {
        const token = getToken();
        const baseUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!token || !baseUrl) {
          clearSession();
          markGuest();
          return;
        }

        try {
          const res = await fetch(`${baseUrl}/profile/me`, {
            method: "GET",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          });

          if (!res.ok) {
            throw new Error("Failed to fetch current user");
          }

          const data: { user: User } = await res.json();
          setSession(data.user, token);
        } catch {
          clearSession();
          markGuest();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    bootstrapAuth();

    return () => {
      cancelled = true;
    };
  }, []);

  async function register(name: string, email: string, password: string, referralCode?: string) {
    await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password, referralCode }),
    });
  }

  async function login(email: string, password: string, rememberMe = false) {
    const data: AuthResponse = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, rememberMe }),
    });

    if (data.user?.status === "Suspended" || data.user?.status === "Deactivated") {
      throw new Error("Your account is suspended");
    }

    clearGuestFlag();
    setUser(data.user);
    setToken(data.accessToken);
    setAccessToken(data.accessToken);
    return data.user ?? null;
  }

  /** Fingerprint or face sign-in with a passkey saved on this device. */
  async function passkeyLogin(rememberMe = false) {
    const data = await signInWithPasskey(rememberMe);
    clearGuestFlag();
    setUser(data.user);
    setToken(data.accessToken);
    setAccessToken(data.accessToken);
    return data.user ?? null;
  }

  /**
   * Admin sign-in. Needs email, password AND an authenticator code — the
   * backend refuses unless all three check out, and returns where to land.
   */
  async function adminLogin(email: string, password: string, token: string) {
    const data: AuthResponse & { redirectTo?: string } = await apiFetch("/auth/admin/login", {
      method: "POST",
      notifyOnError: false,
      body: JSON.stringify({ email, password, token }),
    });

    clearGuestFlag();
    setUser(data.user);
    setToken(data.accessToken);
    setAccessToken(data.accessToken);

    return data.redirectTo || "/admin";
  }

  async function logout() {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // If network/API fails, still clear local session to avoid stale state bugs.
    } finally {
      markGuest();
      setUser(null);
      setAccessToken(null);
      setToken(null);

      useBookingStore.getState().resetBooking();
      useEventBookingStore.getState().resetBooking();
      useGamingBookingStore.getState().resetBooking();
      useSportBookingStore.getState().resetBooking();
      usePaymentStore.getState().resetPayment();
      useThemeStore.getState().initializeForUser(null);
    }
  }

  const updateUser = useCallback((data: Partial<User>) => {
    setUser((prev) => (prev ? { ...prev, ...data } : prev));
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, updateUser, accessToken, loading, register, login, passkeyLogin, adminLogin, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
