import { categoryColor, sortByCategoryOrder } from "./constants";
import { compact } from "./formatters";
import type { DashboardData } from "./types";

type CategorySplitProps = {
    data: DashboardData["categoryStats"];
};

export default function CategorySplit({ data }: CategorySplitProps) {
    const rows = sortByCategoryOrder(data);

    return (
        <div
            className="admin-dashboard-card"
            style={{
                background: "var(--admin-surface)",
                border: "1px solid var(--admin-border)",
                borderRadius: 20,
                padding: 22,
                display: "flex",
                flexDirection: "column",
                gap: 18,
            }}
        >
            <div>
                <p style={{ margin: 0, color: "var(--admin-text)", fontSize: 14, fontWeight: 700 }}>
                    Category Share
                </p>
                <p
                    style={{
                        margin: "3px 0 0",
                        color: "var(--admin-text-secondary)",
                        fontSize: 11.5,
                        fontWeight: 500,
                    }}
                >
                    Booking distribution across verticals
                </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16, flex: 1, justifyContent: "center" }}>
                {rows.map((item, index) => {
                    const labelName = item.label || item.name || item.type || "Category";
                    const percentVal = item.percent ?? 0;
                    const bookingsCount = item.bookings ?? item.count ?? item.totalBookings ?? 0;

                    return (
                        <div key={item.type || item.name || index}>
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "baseline",
                                    gap: 10,
                                    marginBottom: 7,
                                }}
                            >
                                {/* The colour rides a mark beside the label, never the text itself */}
                                <span
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 7,
                                        color: "var(--admin-text)",
                                        fontSize: 12.5,
                                        fontWeight: 600,
                                        minWidth: 0,
                                    }}
                                >
                                    <span
                                        style={{
                                            width: 7,
                                            height: 7,
                                            borderRadius: 2,
                                            background: categoryColor(item.type),
                                            flexShrink: 0,
                                        }}
                                    />
                                    <span
                                        style={{
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                            whiteSpace: "nowrap",
                                        }}
                                    >
                                        {labelName}
                                    </span>
                                </span>

                                <span
                                    style={{
                                        color: "var(--admin-text-secondary)",
                                        fontSize: 11.5,
                                        fontWeight: 600,
                                        flexShrink: 0,
                                        fontVariantNumeric: "tabular-nums",
                                    }}
                                >
                                    <strong style={{ color: "var(--admin-text)", fontWeight: 700 }}>
                                        {percentVal}%
                                    </strong>{" "}
                                    · {compact.format(bookingsCount)}
                                </span>
                            </div>

                            <div
                                style={{
                                    height: 6,
                                    background: "var(--admin-border)",
                                    borderRadius: 999,
                                    overflow: "hidden",
                                }}
                            >
                                <div
                                    style={{
                                        width: `${Math.min(Math.max(percentVal, 0), 100)}%`,
                                        height: "100%",
                                        background: categoryColor(item.type),
                                        borderRadius: 999,
                                        transition: "width 600ms cubic-bezier(.22,1,.36,1)",
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
