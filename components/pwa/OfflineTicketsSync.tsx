"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { clearOfflineTickets, offlineTicketsEnabled, syncOfflineTickets } from "@/lib/offlineTickets";

/**
 * Keeps a copy of the customer's upcoming tickets on the phone so the QR codes open with no signal, and
 * removes them when the customer logs out. Staff and admins have no customer tickets to keep.
 */
export default function OfflineTicketsSync() {
  const { user, loading } = useAuth();
  const hadUser = useRef(false);
  const userId = user ? String(user.id ?? "") : "";

  useEffect(() => {
    if (loading) return;
    if (!userId) {
      // Only wipe after a real sign-out. Opening the app offline also has no user yet, and that is exactly
      // when the saved tickets are needed.
      if (hadUser.current && navigator.onLine) void clearOfflineTickets();
      hadUser.current = false;
      return;
    }
    hadUser.current = true;
    if (user?.role && user.role !== "user") return;

    const sync = () => {
      if (navigator.onLine && offlineTicketsEnabled()) syncOfflineTickets().catch(() => undefined);
    };
    sync();
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, [userId, loading, user?.role]);

  return null;
}
