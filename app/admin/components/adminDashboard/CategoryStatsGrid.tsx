import AnimatedNumber from "./AnimatedNumber";
import { categoryColor, sortByCategoryOrder } from "./constants";
import { compact, formatCurrency } from "./formatters";
import type { DashboardData } from "./types";

type CategoryStatsGridProps = {
    stats: DashboardData["categoryStats"];
};

export default function CategoryStatsGrid({ stats }: CategoryStatsGridProps) {
    const rows = sortByCategoryOrder(stats);

    return (
        <div
            className="admin-kpi-grid"
            style={{ display: "grid", gap: 14 }}
        >
            {rows.map((item, index) => {
                const color = categoryColor(item.type);

                return (
                    <div
                        key={item.type || index}
                        className="admin-stat-pill"
                        style={{
                            background: "var(--admin-surface)",
                            border: "1px solid var(--admin-border)",
                            borderRadius: 18,
                            padding: 18,
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            gap: 14,
                            minHeight: 138,
                        }}
                    >
                        <div>
                            {/* Colour rides the mark; the label stays in ink */}
                            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                                <span
                                    style={{
                                        width: 6,
                                        height: 6,
                                        borderRadius: 999,
                                        background: color,
                                        flexShrink: 0,
                                    }}
                                />
                                <p
                                    style={{
                                        margin: 0,
                                        color: "var(--admin-text-secondary)",
                                        fontSize: 10.5,
                                        fontWeight: 700,
                                        letterSpacing: ".14em",
                                        textTransform: "uppercase",
                                    }}
                                >
                                    {item.label}
                                </p>
                            </div>

                            <p
                                style={{
                                    margin: "10px 0 0",
                                    color: "var(--admin-text)",
                                    fontSize: 28,
                                    fontWeight: 800,
                                    letterSpacing: "-.035em",
                                    lineHeight: 1.05,
                                }}
                            >
                                <AnimatedNumber
                                    value={item.totalBookings ?? 0}
                                    formatter={(val) => compact.format(val)}
                                    isInteger={true}
                                />
                            </p>
                            <p
                                style={{
                                    margin: "2px 0 0",
                                    color: "var(--admin-text-muted)",
                                    fontSize: 11,
                                    fontWeight: 500,
                                }}
                            >
                                bookings
                            </p>
                        </div>

                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "baseline",
                                gap: 10,
                                paddingTop: 12,
                                borderTop: "1px solid var(--admin-border)",
                            }}
                        >
                            <span style={{ color: "var(--admin-text-secondary)", fontSize: 11, fontWeight: 500 }}>
                                Revenue
                            </span>
                            <span
                                style={{
                                    fontWeight: 700,
                                    color: "var(--admin-text)",
                                    fontSize: 13,
                                    letterSpacing: "-.01em",
                                }}
                            >
                                <AnimatedNumber
                                    value={item.totalSales ?? 0}
                                    formatter={(val) => formatCurrency(val)}
                                    isInteger={false}
                                />
                            </span>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
