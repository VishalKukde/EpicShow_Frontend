"use client";

import { useLoad } from "@/components/marketplace/ui";
import { useOrganizer } from "./OrganizerContext";

/** useLoad pinned to the active organization. */
export function useOrgLoad<T>(path: string | null) {
  const { orgFetch } = useOrganizer();
  return useLoad<T>(path, orgFetch as (path: string, options?: { notifyOnError?: boolean }) => Promise<T>);
}
