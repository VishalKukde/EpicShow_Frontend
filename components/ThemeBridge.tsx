"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useThemeStore } from "@/store/themeStore";

export default function ThemeBridge() {
  const { user, loading } = useAuth();
  const mode = useThemeStore((s) => s.mode);
  const initializeForUser = useThemeStore((s) => s.initializeForUser);
  const userId = user?.id || null;
  const accountMode = user?.preferences?.darkMode ? "dark" : "light";
  const pathname = usePathname();
  // Dark mode is a Pro feature. Admins also keep the switch in the admin area.
  const canUseDark =
    user?.membership === "pro" || (user?.role === "admin" && pathname.startsWith("/admin"));

  useEffect(() => {
    // Until sign-in is checked we don't know who this is; keep what is on screen.
    if (loading) return;
    initializeForUser(userId, accountMode);
  }, [loading, userId, accountMode, canUseDark, initializeForUser]);

  useEffect(() => {
    // Set the mode only, so the saved choice returns if they upgrade to Pro.
    if (!loading && !canUseDark && mode === "dark") {
      useThemeStore.setState({ mode: "light" });
    }
  }, [loading, canUseDark, mode]);

  useLayoutEffect(() => {
    // Read the store, not `mode`: during hydration `mode` is still the server's
    // "light", and applying it would briefly drop the dark class.
    const current = useThemeStore.getState().mode;
    const html = document.documentElement;
    const body = document.body;

    html.classList.remove("theme-light", "theme-dark", "light", "dark");
    html.classList.add(current === "dark" ? "theme-dark" : "theme-light");
    html.classList.add(current === "dark" ? "dark" : "light");
    body.classList.remove("theme-light", "theme-dark", "light", "dark");
    body.classList.add(current === "dark" ? "theme-dark" : "theme-light");
    body.classList.add(current === "dark" ? "dark" : "light");

    html.style.colorScheme = current;
  }, [mode]);

  return null;
}
