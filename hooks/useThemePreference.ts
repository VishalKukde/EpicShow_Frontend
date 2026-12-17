"use client";

import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useThemeStore, type ThemeMode } from "@/store/themeStore";

/**
 * Current theme plus a setter that remembers the choice in this browser and on
 * the account. Dark mode is a Pro feature: free members always end up on light,
 * so callers should offer an upgrade instead of calling `changeTheme("dark")`.
 */
export function useThemePreference() {
  const mode = useThemeStore((s) => s.mode);
  const setTheme = useThemeStore((s) => s.setTheme);
  const setThemeForUser = useThemeStore((s) => s.setThemeForUser);
  const initializeForUser = useThemeStore((s) => s.initializeForUser);
  const { user, updateUser } = useAuth();
  const isPro = user?.membership === "pro";

  const changeTheme = async (requested: ThemeMode) => {
    const nextMode: ThemeMode = isPro ? requested : "light";

    initializeForUser(user?.id ?? null);
    setTheme(nextMode);
    setThemeForUser(null, nextMode);
    if (!user) return;
    setThemeForUser(user.id, nextMode);

    try {
      const res = await apiFetch("/profile/update-profile", {
        method: "PUT",
        body: JSON.stringify({ preferences: { darkMode: nextMode === "dark" } }),
      });
      if (res?.user?.preferences) updateUser({ preferences: res.user.preferences });
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : "Failed to sync theme preference");
    }
  };

  return { mode, isPro, changeTheme };
}
