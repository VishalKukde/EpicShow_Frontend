export type Stat = {
    label: string;
    value: string;
    /** Dot colour. */
    color?: string;
};

/** A single compact row of headline numbers. */
export default function StatStrip({ items }: { items: Stat[] }) {
    return (
        <div
            style={{
                display: "flex",
                flexWrap: "wrap",
                background: "var(--admin-surface)",
                border: "1px solid var(--admin-border)",
                borderRadius: 12,
                overflow: "hidden",
            }}
        >
            {items.map((item) => (
                <div
                    key={item.label}
                    style={{
                        flex: "1 1 130px",
                        padding: "9px 14px",
                        boxShadow: "1px 0 0 var(--admin-border), 0 1px 0 var(--admin-border)",
                        minWidth: 0,
                    }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--admin-text-secondary)", fontSize: 10.5, fontWeight: 600, whiteSpace: "nowrap" }}>
                        <span style={{ width: 6, height: 6, borderRadius: 999, background: item.color || "var(--admin-primary)", flexShrink: 0 }} />
                        {item.label}
                    </div>
                    <div style={{ marginTop: 2, color: "var(--admin-text)", fontSize: 16, fontWeight: 800, letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                        {item.value}
                    </div>
                </div>
            ))}
        </div>
    );
}
