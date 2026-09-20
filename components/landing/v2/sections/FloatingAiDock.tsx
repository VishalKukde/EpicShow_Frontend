"use client";

import { useEffect, useState } from "react";
import LandingFloatingAiButton from "@/components/LandingFloatingAiButton";
import styles from "../landingV2.module.css";

/**
 * Wraps the floating AI button and fades it out once the footer scrolls into view,
 * so it never sits on top of the footer links.
 */
export default function FloatingAiDock() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const footer = document.querySelector("[data-landing-footer]");
    if (!footer || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => setHidden(entry.isIntersecting),
      { rootMargin: "0px 0px -15% 0px", threshold: 0 }
    );

    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={`${styles.aiDock} ${hidden ? styles.aiDockHidden : ""}`} aria-hidden={hidden}>
      <LandingFloatingAiButton />
    </div>
  );
}
