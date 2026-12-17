"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import SlideGroup from "../../shared/SlideGroup";
import SeatLayoutEditor, { type VenueLayout } from "./SeatLayoutEditor";

export default function AdminVenuesPanel() {
    const [layouts, setLayouts] = useState<VenueLayout[]>([]);
    const [activeCinemaId, setActiveCinemaId] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [dirty, setDirty] = useState(false);

    useEffect(() => {
        let mounted = true;

        apiFetch<{ data: VenueLayout[] }>("/admin/venues/layouts", { notifyOnError: false })
            .then((payload) => {
                if (!mounted) return;
                const next = Array.isArray(payload?.data) ? payload.data : [];
                setLayouts(next);
                setActiveCinemaId(next[0]?.cinemaId ?? "");
            })
            .catch((err) => {
                if (mounted) setError(err instanceof Error ? err.message : "Failed to load seat layouts");
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });

        return () => {
            mounted = false;
        };
    }, []);

    // Closing the tab must not silently drop unsaved seats.
    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    const active = layouts.find((layout) => layout.cinemaId === activeCinemaId);

    const openCinema = (cinemaId: string) => {
        if (cinemaId === activeCinemaId) return;
        if (dirty && !window.confirm("Discard the unsaved changes to this theater?")) return;
        setDirty(false);
        setActiveCinemaId(cinemaId);
    };

    if (loading || error || !active) {
        return (
            <p style={{ padding: 40, textAlign: "center", color: "var(--admin-text-secondary)", fontSize: 13 }}>
                {loading ? "Loading seat layouts…" : error || "No theater layouts found."}
            </p>
        );
    }

    return (
        <section style={{ display: "grid", gap: 14, paddingBottom: 32 }} className="select-none">
            <SlideGroup variant="underline" role="tablist" style={{ display: "flex", flexWrap: "wrap", gap: 22, borderBottom: "1px solid var(--admin-border)" }}>
                {layouts.map((layout) => (
                    <button
                        key={layout.cinemaId}
                        type="button"
                        role="tab"
                        data-active={layout.cinemaId === activeCinemaId}
                        aria-selected={layout.cinemaId === activeCinemaId}
                        onClick={() => openCinema(layout.cinemaId)}
                        style={{ background: "transparent", border: "none", padding: "0 2px 10px", fontSize: 13, fontWeight: 700, cursor: "pointer", color: layout.cinemaId === activeCinemaId ? "var(--admin-text)" : "var(--admin-text-secondary)" }}
                    >
                        {layout.name}
                    </button>
                ))}
            </SlideGroup>

            <div key={active.cinemaId} className="admin-tab-in">
                <SeatLayoutEditor
                    layout={active}
                    onDirtyChange={setDirty}
                    onSaved={(next) => setLayouts((current) => current.map((item) => (item.cinemaId === next.cinemaId ? next : item)))}
                />
            </div>
        </section>
    );
}
