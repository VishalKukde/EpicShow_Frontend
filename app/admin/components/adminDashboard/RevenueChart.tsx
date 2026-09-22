"use client";

import { useState } from "react";
import { categoryColor } from "./constants";
import { compact, formatCurrency } from "./formatters";
import type { DashboardData } from "./types";

type RevenueChartProps = {
    data: DashboardData["monthlyRevenue"];
    expanded?: boolean;
};

/**
 * Rounds up to a clean axis top. The steps are fine-grained on purpose: a coarse
 * 1/2/5/10 ladder sends a peak of 5.1 to a top of 10 and wastes half the plot.
 */
const AXIS_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

function niceCeiling(value: number) {
    if (value <= 0) return 1;
    const magnitude = 10 ** Math.floor(Math.log10(value));
    const normalized = value / magnitude;
    const step = AXIS_STEPS.find((candidate) => normalized <= candidate) ?? 10;
    return step * magnitude;
}

const TOOLTIP_CATEGORIES = [
    { key: "movies", label: "Movies" },
    { key: "sports", label: "Sports" },
    { key: "gaming", label: "Gaming" },
    { key: "trains", label: "Trains" },
] as const;

export default function RevenueChart({ data = [], expanded }: RevenueChartProps) {
    const chartData = data || [];
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    const peak = Math.max(...chartData.map((i) => i.revenue), 0);
    const axisMax = niceCeiling(peak);
    const plotHeight = expanded ? 180 : 148;
    const currentMonth = new Date().getMonth();

    // Four gridlines carry the values that aren't directly labelled.
    const ticks = [1, 0.75, 0.5, 0.25, 0].map((fraction) => ({
        fraction,
        value: axisMax * fraction,
    }));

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
                position: "relative",
            }}
        >
            <div>
                <p style={{ margin: 0, color: "var(--admin-text)", fontSize: 14, fontWeight: 700 }}>
                    Monthly Revenue
                </p>
                <p
                    style={{
                        margin: "3px 0 0",
                        color: "var(--admin-text-secondary)",
                        fontSize: 11.5,
                        fontWeight: 500,
                    }}
                >
                    Paid sales across active verticals · peak {formatCurrency(peak)}
                </p>
            </div>

            {/* Plot: y-axis ticks + gridlines, so values are readable without hovering */}
            <div style={{ display: "flex", gap: 10 }}>
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        height: plotHeight,
                        paddingBottom: 22,
                        fontVariantNumeric: "tabular-nums",
                    }}
                >
                    {ticks.map((tick) => (
                        <span
                            key={tick.fraction}
                            style={{
                                color: "var(--admin-text-muted)",
                                fontSize: 10,
                                fontWeight: 500,
                                lineHeight: 1,
                                textAlign: "right",
                                minWidth: 30,
                            }}
                        >
                            {tick.value >= 1000 ? `₹${compact.format(tick.value)}` : `₹${Math.round(tick.value)}`}
                        </span>
                    ))}
                </div>

                <div style={{ flex: 1, position: "relative" }}>
                    {/* Hairline gridlines, solid and recessive */}
                    <div
                        style={{
                            position: "absolute",
                            inset: `0 0 22px 0`,
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            pointerEvents: "none",
                        }}
                    >
                        {ticks.map((tick) => (
                            <div
                                key={tick.fraction}
                                style={{
                                    height: 1,
                                    background: "var(--admin-border)",
                                    opacity: tick.fraction === 0 ? 1 : 0.6,
                                }}
                            />
                        ))}
                    </div>

                    <div
                        style={{
                            height: plotHeight,
                            display: "flex",
                            alignItems: "flex-end",
                            gap: 2,
                            position: "relative",
                        }}
                    >
                        {chartData.map((item, i) => {
                            const isHovered = hoveredIndex === i;
                            const isCurrentMonth = i === currentMonth;
                            const cats = item.byCategory;
                            const barHeight = Math.max((item.revenue / axisMax) * (plotHeight - 22), 3);

                            return (
                                <div
                                    key={item.month}
                                    onMouseEnter={() => setHoveredIndex(i)}
                                    onMouseLeave={() => setHoveredIndex(null)}
                                    style={{
                                        flex: 1,
                                        display: "flex",
                                        flexDirection: "column",
                                        alignItems: "center",
                                        justifyContent: "flex-end",
                                        height: "100%",
                                        cursor: "pointer",
                                        position: "relative",
                                    }}
                                >
                                    {isHovered && (
                                        <div
                                            style={{
                                                position: "absolute",
                                                bottom: "calc(100% + 8px)",
                                                left: i > 8 ? "auto" : i < 3 ? "0" : "50%",
                                                right: i > 8 ? "0" : "auto",
                                                transform: i > 8 || i < 3 ? "none" : "translateX(-50%)",
                                                background: "var(--admin-surface)",
                                                border: "1px solid var(--admin-border)",
                                                borderRadius: 14,
                                                padding: "12px 14px",
                                                boxShadow: "0 18px 44px rgba(15,13,26,.20)",
                                                zIndex: 100,
                                                whiteSpace: "nowrap",
                                                pointerEvents: "none",
                                                display: "flex",
                                                flexDirection: "column",
                                                gap: 9,
                                                minWidth: 236,
                                            }}
                                        >
                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "baseline",
                                                    gap: 14,
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        fontWeight: 700,
                                                        color: "var(--admin-text-secondary)",
                                                        fontSize: 11,
                                                        letterSpacing: ".1em",
                                                        textTransform: "uppercase",
                                                    }}
                                                >
                                                    {item.month}
                                                </span>
                                                <span
                                                    style={{
                                                        fontWeight: 800,
                                                        color: "var(--admin-text)",
                                                        fontSize: 14,
                                                        letterSpacing: "-.02em",
                                                    }}
                                                >
                                                    {formatCurrency(item.revenue)}
                                                </span>
                                            </div>

                                            <div style={{ height: 1, background: "var(--admin-border)" }} />

                                            {/* Payment outcomes — status marks, text stays in ink */}
                                            <div style={{ display: "flex", flexDirection: "column", gap: 5, fontSize: 11 }}>
                                                {[
                                                    { label: `Successful (${item.paidCount || 0})`, value: item.paidAmount ?? item.revenue, dot: "var(--admin-status-success)" },
                                                    { label: `Failed (${item.failedCount || 0})`, value: item.failedAmount || 0, dot: "var(--admin-status-danger)" },
                                                    { label: `Refunded (${item.refundedCount || 0})`, value: item.refundedAmount || 0, dot: "var(--admin-primary)" },
                                                ].map((row) => (
                                                    <div
                                                        key={row.label}
                                                        style={{
                                                            display: "flex",
                                                            justifyContent: "space-between",
                                                            gap: 16,
                                                            color: "var(--admin-text-secondary)",
                                                        }}
                                                    >
                                                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                                                            <span style={{ width: 5, height: 5, borderRadius: 999, background: row.dot }} />
                                                            {row.label}
                                                        </span>
                                                        <strong style={{ color: "var(--admin-text)", fontWeight: 600 }}>
                                                            {formatCurrency(row.value)}
                                                        </strong>
                                                    </div>
                                                ))}
                                            </div>

                                            {cats && (
                                                <>
                                                    <div style={{ height: 1, background: "var(--admin-border)" }} />
                                                    <div
                                                        style={{
                                                            display: "grid",
                                                            gridTemplateColumns: "1fr 1fr",
                                                            gap: "5px 16px",
                                                            fontSize: 10.5,
                                                        }}
                                                    >
                                                        {TOOLTIP_CATEGORIES.map(({ key, label }) => (
                                                            <div
                                                                key={key}
                                                                style={{
                                                                    display: "flex",
                                                                    justifyContent: "space-between",
                                                                    gap: 8,
                                                                    color: "var(--admin-text-secondary)",
                                                                }}
                                                            >
                                                                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                                                                    <span
                                                                        style={{
                                                                            width: 5,
                                                                            height: 5,
                                                                            borderRadius: 999,
                                                                            background: categoryColor(key),
                                                                        }}
                                                                    />
                                                                    {label} ({cats[key]?.count || 0})
                                                                </span>
                                                                <strong style={{ color: "var(--admin-text)", fontWeight: 600 }}>
                                                                    {formatCurrency(cats[key]?.sales || 0)}
                                                                </strong>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    )}

                                    {/* Bar: capped thickness, 4px rounded cap, square at the baseline */}
                                    <div
                                        className="admin-revenue-bar"
                                        style={{
                                            width: "100%",
                                            maxWidth: 24,
                                            height: barHeight,
                                            marginBottom: 22,
                                            borderRadius: "4px 4px 0 0",
                                            background:
                                                isHovered || isCurrentMonth
                                                    ? "var(--admin-primary)"
                                                    : "var(--admin-chart-muted)",
                                            transition: "background 180ms ease",
                                        }}
                                    />

                                    <span
                                        style={{
                                            position: "absolute",
                                            bottom: 0,
                                            color:
                                                isHovered || isCurrentMonth
                                                    ? "var(--admin-text)"
                                                    : "var(--admin-text-muted)",
                                            fontSize: 10.5,
                                            fontWeight: isHovered || isCurrentMonth ? 700 : 500,
                                            transition: "color 150ms ease",
                                        }}
                                    >
                                        {item.month}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
