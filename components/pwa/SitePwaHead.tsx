"use client";

import { usePathname } from "next/navigation";
import { PwaHead } from "./Pwa";

/**
 * One installable app for the whole website: customers, organizers and admins all install the same
 * EpicShow app. Only the account-free door scanner (/scan/...) keeps its own manifest.
 */
export default function SitePwaHead() {
  const pathname = usePathname() || "/";

  // The door scanner links its own manifest from its own page.
  if (pathname.startsWith("/scan")) return null;
  return <PwaHead manifest="/manifest.webmanifest" />;
}
