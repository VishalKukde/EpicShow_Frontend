"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * A row of tab-like buttons with one highlight that slides to the active one.
 * Mark the active child with data-active; the highlight is measured from it.
 */
export default function SlideGroup({
    children,
    variant = "pill",
    className = "",
    style,
    role,
}: {
    children: ReactNode;
    variant?: "pill" | "underline";
    className?: string;
    style?: CSSProperties;
    role?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const thumbRef = useRef<HTMLSpanElement>(null);

    // Positions the highlight straight on the DOM, so no extra render is needed.
    const place = () => {
        const thumb = thumbRef.current;
        const active = ref.current?.querySelector<HTMLElement>(':scope > [data-active="true"]');
        if (!thumb) return;
        if (!active) {
            thumb.style.opacity = "0";
            return;
        }
        const underline = variant === "underline";
        // The first placement should appear in place, not fly in from the corner.
        const first = !thumb.style.width;
        if (first) thumb.style.transition = "none";
        thumb.style.opacity = "1";
        thumb.style.width = `${active.offsetWidth}px`;
        thumb.style.height = `${underline ? 2 : active.offsetHeight}px`;
        thumb.style.transform = `translate(${active.offsetLeft}px, ${underline ? active.offsetTop + active.offsetHeight - 1 : active.offsetTop}px)`;
        if (first) {
            void thumb.offsetWidth;
            thumb.style.transition = "";
        }
    };

    // Every render: the active child or its label may have changed.
    useLayoutEffect(place);

    useLayoutEffect(() => {
        const node = ref.current;
        if (!node) return;
        const observer = new ResizeObserver(place);
        observer.observe(node);
        return () => observer.disconnect();
    });

    return (
        <div ref={ref} role={role} className={`admin-slide admin-slide-${variant} ${className}`} style={style}>
            <span ref={thumbRef} aria-hidden className="admin-slide-thumb" />
            {children}
        </div>
    );
}
