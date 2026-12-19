"use client";

import { usePathname } from "next/navigation";
import { PwaHead } from "./Pwa";

/**
 * Makes the whole site installable. Each area gets its own app: the customer site, the admin panel
 * (this component) and, from their own layouts, the organizer workspace and the door scanner.
 */
export default function SitePwaHead() {
  const pathname = usePathname() || "/";

  // The organizer workspace and the scanner link their own manifests from their own layouts.
  if (pathname.startsWith("/organizer") || pathname.startsWith("/scan")) return null;

  if (pathname.startsWith("/admin")) return <PwaHead manifest="/admin.webmanifest" />;
  return <PwaHead manifest="/manifest.webmanifest" />;
}
