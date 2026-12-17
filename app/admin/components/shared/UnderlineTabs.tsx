import SlideGroup from "./SlideGroup";

type Tab<T extends string> = { key: T; label: string };

export default function UnderlineTabs<T extends string>({ tabs, value, onChange }: { tabs: readonly Tab<T>[]; value: T; onChange: (key: T) => void }) {
    return (
        <SlideGroup variant="underline" role="tablist" style={{ display: "flex", flexWrap: "wrap", gap: 22, borderBottom: "1px solid var(--admin-border)" }}>
            {tabs.map((item) => (
                <button
                    key={item.key}
                    type="button"
                    role="tab"
                    data-active={value === item.key}
                    aria-selected={value === item.key}
                    onClick={() => onChange(item.key)}
                    style={{
                        background: "transparent",
                        border: "none",
                        padding: "0 2px 10px",
                        color: value === item.key ? "var(--admin-text)" : "var(--admin-text-secondary)",
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: "pointer",
                        transition: "color .25s ease",
                    }}
                >
                    {item.label}
                </button>
            ))}
        </SlideGroup>
    );
}
