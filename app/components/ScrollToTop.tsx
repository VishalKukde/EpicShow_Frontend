"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";

/**
 * Start every page at the top. This runs before the browser paints the new page and jumps
 * instantly, so the user never sees the old scroll position and then a smooth scroll up.
 */
export default function ScrollToTop() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto"; // override any CSS `scroll-behavior: smooth`
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previous;
  }, [pathname]);

  return null;
}
