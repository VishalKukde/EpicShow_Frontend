"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

const FLAG = "epicshow:launch-routed";

/**
 * One installed app for everyone. When the installed app is opened on the home page, organizers land on
 * their dashboard and admins on the admin panel. It runs once per app session, so the "Customer view"
 * links still work and nobody is sent back to the dashboard after choosing the customer site.
 */
export default function RoleLaunchRedirect() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading || !user) return;
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (!standalone || pathname !== "/") return;
    try {
      if (sessionStorage.getItem(FLAG)) return;
      sessionStorage.setItem(FLAG, "1");
    } catch {
      return;
    }
    if (user.role === "admin") router.replace("/admin");
    else if (user.role === "organizer") router.replace("/organizer");
  }, [user, loading, pathname, router]);

  return null;
}
