"use client";

import { useEffect } from "react";
import ActiveLanding from "@/components/landing";

// Which landing page renders here is controlled in components/landing/config.ts
export default function LandingPage() {
  useEffect(() => {
    const blockBack = () => {
      window.history.pushState(null, "", "/");
      window.addEventListener("popstate", blockBack);

      return () => window.removeEventListener("popstate", blockBack);
    };

    window.addEventListener("popstate", blockBack);
    return () => window.removeEventListener("popstate", blockBack);
  }, []);

  return <ActiveLanding />;
}
