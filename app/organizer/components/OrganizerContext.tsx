"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { apiFetch } from "@/lib/api";

export type OrgInfo = {
  id: string;
  name: string;
  logo?: string;
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  address?: { line?: string; city?: string; state?: string; pincode?: string };
  status: "pending" | "active" | "suspended" | "deactivated";
  statusReason?: string;
  kyc: { status: string; legalName?: string; businessType?: string; taxId?: string; documents?: { label: string; url: string }[]; note?: string };
  limits?: { maxActiveListings: number; canCreateListings: boolean };
};

export type Membership = { organization: OrgInfo; role: string; permissions: string[]; listingIds: string[] | null };

type Ctx = {
  memberships: Membership[];
  active: Membership | null;
  /** The signed-in member's permissions here. The server checks again on every request. */
  can: (permission: string) => boolean;
  selectOrg: (id: string) => void;
  refresh: () => Promise<void>;
  /** apiFetch scoped to the active organization. */
  orgFetch: <T = unknown>(path: string, options?: RequestInit & { notifyOnError?: boolean }) => Promise<T>;
};

const OrganizerContext = createContext<Ctx | null>(null);
const STORAGE_KEY = "epicshow-organizer-org";

export function OrganizerProvider({ children }: { children: ReactNode }) {
  const [memberships, setMemberships] = useState<Membership[] | null>(null);
  const [activeId, setActiveId] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const data = await apiFetch<{ organizations: Membership[] }>("/organizer/me", { notifyOnError: false });
      setMemberships(data.organizations);
      setError("");
      setActiveId((current) => {
        const saved = current || window.localStorage.getItem(STORAGE_KEY) || "";
        return data.organizations.some((m) => m.organization.id === saved) ? saved : data.organizations[0]?.organization.id || "";
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your organizer account");
      setMemberships([]);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(refresh, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const active = memberships?.find((m) => m.organization.id === activeId) || null;

  const value = useMemo<Ctx>(
    () => ({
      memberships: memberships || [],
      active,
      can: (permission) => Boolean(active?.permissions.includes(permission)),
      selectOrg: (id) => {
        window.localStorage.setItem(STORAGE_KEY, id);
        setActiveId(id);
      },
      refresh,
      orgFetch: (path, options = {}) =>
        apiFetch(path, { ...options, headers: { ...(options.headers || {}), ...(active && { "x-organization-id": active.organization.id }) } }),
    }),
    [memberships, active, refresh]
  );

  if (memberships === null) return <div className="app-state" role="status" aria-label="Loading"><span className="app-state-spinner" /></div>;
  return (
    <OrganizerContext.Provider value={value}>
      {error && <p style={{ padding: 12, color: "var(--status-failed)", fontWeight: 700 }}>{error}</p>}
      {children}
    </OrganizerContext.Provider>
  );
}

export function useOrganizer() {
  const ctx = useContext(OrganizerContext);
  if (!ctx) throw new Error("useOrganizer must be used inside OrganizerProvider");
  return ctx;
}
