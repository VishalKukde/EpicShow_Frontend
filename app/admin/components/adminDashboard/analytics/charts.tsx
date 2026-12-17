"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { compact } from "../formatters";
import { DIMENSIONS, dimension, group, isSold, type Fact, type Measure, type Row } from "./data";

type Format = (value: number) => string;

export const cardStyle: CSSProperties = {
    background: "var(--admin-surface)",
    border: "1px solid var(--admin-border)",
    borderRadius: 14,
    minWidth: 0,
};

const muted: CSSProperties = { color: "var(--admin-text-secondary)", fontSize: 11 };
const ellipsis: CSSProperties = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
const empty = <p style={{ ...muted, margin: 0, padding: "28px 0", textAlign: "center" }}>No data for this selection.</p>;

export function Header({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
    return (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div>
                <p style={{ margin: 0, color: "var(--admin-text)", fontSize: 13, fontWeight: 800 }}>{title}</p>
                {hint && <p style={{ ...muted, margin: "1px 0 0" }}>{hint}</p>}
            </div>
            {children}
        </div>
    );
}

/** A titled chart with a switch to the same numbers as a table. */
export function ChartCard({ title, hint, rows, format, children }: { title: string; hint?: string; rows: Row[]; format: Format; children: ReactNode }) {
    const [asTable, setAsTable] = useState(false);

    return (
        <div style={{ ...cardStyle, padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
            <Header title={title} hint={hint}>
                <button
                    type="button"
                    onClick={() => setAsTable((value) => !value)}
                    aria-pressed={asTable}
                    style={{ ...muted, background: "transparent", border: "none", cursor: "pointer", fontWeight: 700, padding: 0 }}
                >
                    {asTable ? "Chart" : "Table"}
                </button>
            </Header>
            {asTable ? (
                <div style={{ maxHeight: 240, overflow: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, color: "var(--admin-text)" }}>
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row.label} style={{ borderTop: "1px solid var(--admin-border)" }}>
                                    <td style={{ padding: "5px 0" }}>{row.label}</td>
                                    <td style={{ padding: "5px 0", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{format(row.value)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                children
            )}
        </div>
    );
}

export function BarList({ rows, format }: { rows: Row[]; format: Format }) {
    const max = Math.max(...rows.map((row) => row.value), 0);
    const total = rows.reduce((sum, row) => sum + row.value, 0);
    if (!total) return empty;

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {rows.map((row) => (
                <div key={row.label} title={`${row.label}: ${format(row.value)} (${Math.round((row.value / total) * 100)}%)`}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, color: "var(--admin-text)", fontSize: 12, marginBottom: 4 }}>
                        <span style={{ fontWeight: 600, ...ellipsis }}>{row.label}</span>
                        <span style={{ fontWeight: 700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{format(row.value)}</span>
                    </div>
                    <div style={{ height: 8, background: "var(--admin-soft)", borderRadius: 4 }}>
                        <div style={{ width: `${(row.value / max) * 100}%`, height: "100%", background: row.color || "var(--admin-primary)", borderRadius: "0 4px 4px 0", transition: "width .3s" }} />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function Columns({ rows, format, labelEvery = 1 }: { rows: Row[]; format: Format; labelEvery?: number }) {
    const [hover, setHover] = useState<number | null>(null);
    const max = Math.max(...rows.map((row) => row.value), 0);
    if (!max) return empty;
    const peak = rows.find((row) => row.value === max) as Row;
    const active = hover === null ? peak : rows[hover];

    return (
        <div>
            <p style={{ ...muted, margin: "0 0 8px" }}>
                {hover === null ? "Peak " : ""}
                <strong style={{ color: "var(--admin-text)" }}>{active.label}</strong> · {format(active.value)}
            </p>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 130, borderBottom: "1px solid var(--admin-border)" }} onMouseLeave={() => setHover(null)}>
                {rows.map((row, index) => (
                    <div key={row.label} onMouseEnter={() => setHover(index)} title={`${row.label}: ${format(row.value)}`} style={{ flex: 1, height: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                        <div style={{ width: "100%", maxWidth: 28, height: `${(row.value / max) * 100}%`, background: "var(--admin-primary)", opacity: hover === null || hover === index ? 1 : 0.45, borderRadius: "4px 4px 0 0" }} />
                    </div>
                ))}
            </div>
            <div style={{ display: "flex", gap: 2, marginTop: 5 }}>
                {rows.map((row, index) => (
                    <span key={row.label} style={{ ...muted, fontSize: 10, flex: 1, minWidth: 0, textAlign: "center", whiteSpace: "nowrap" }}>
                        {index % labelEvery === 0 ? row.label : ""}
                    </span>
                ))}
            </div>
        </div>
    );
}

const PLOT = { height: 220, left: 56, right: 12, top: 10, bottom: 22 };

export function Trend({ rows, format }: { rows: Row[]; format: Format }) {
    const box = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(600);
    const [hover, setHover] = useState<number | null>(null);

    useEffect(() => {
        if (!box.current) return;
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(box.current);
        return () => observer.disconnect();
    }, []);

    const max = Math.max(...rows.map((row) => row.value), 0);
    const step = 10 ** Math.floor(Math.log10(max || 1));
    const top = Math.max(Math.ceil(max / step) * step, 1);
    const innerWidth = Math.max(width - PLOT.left - PLOT.right, 1);
    const innerHeight = PLOT.height - PLOT.top - PLOT.bottom;
    const x = (index: number) => PLOT.left + (rows.length > 1 ? (index / (rows.length - 1)) * innerWidth : innerWidth / 2);
    const y = (value: number) => PLOT.top + innerHeight - (value / top) * innerHeight;
    const line = rows.map((row, index) => `${index ? "L" : "M"}${x(index)},${y(row.value)}`).join(" ");
    const labelEvery = Math.max(Math.ceil(rows.length / Math.max(Math.floor(innerWidth / 64), 1)), 1);
    const active = hover !== null && hover < rows.length ? rows[hover] : null;

    return (
        <div ref={box} style={{ position: "relative", minWidth: 0 }}>
            {!rows.length || !max ? (
                empty
            ) : (
                <svg
                    width={width}
                    height={PLOT.height}
                    style={{ display: "block", overflow: "visible" }}
                    onMouseLeave={() => setHover(null)}
                    onMouseMove={(event) => {
                        const offset = event.clientX - event.currentTarget.getBoundingClientRect().left - PLOT.left;
                        const index = Math.round((offset / innerWidth) * (rows.length - 1));
                        setHover(Math.min(Math.max(index, 0), rows.length - 1));
                    }}
                >
                    <rect width={width} height={PLOT.height} fill="transparent" />
                    {[0, 0.5, 1].map((fraction) => (
                        <g key={fraction}>
                            <line x1={PLOT.left} x2={width - PLOT.right} y1={y(top * fraction)} y2={y(top * fraction)} stroke="var(--admin-border)" />
                            <text x={PLOT.left - 8} y={y(top * fraction) + 3} textAnchor="end" fontSize={10} fill="var(--admin-text-secondary)">
                                {compact.format(top * fraction)}
                            </text>
                        </g>
                    ))}
                    {rows.length > 1 && (
                        <>
                            <path d={`${line} L${x(rows.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill="var(--admin-primary)" opacity={0.12} />
                            <path d={line} fill="none" stroke="var(--admin-primary)" strokeWidth={2} strokeLinejoin="round" />
                        </>
                    )}
                    {rows.length === 1 && <circle cx={x(0)} cy={y(rows[0].value)} r={4} fill="var(--admin-primary)" />}
                    {rows.map((row, index) =>
                        index % labelEvery === 0 ? (
                            <text key={row.label} x={x(index)} y={PLOT.height - 6} textAnchor="middle" fontSize={10} fill="var(--admin-text-secondary)">
                                {row.label}
                            </text>
                        ) : null
                    )}
                    {active && hover !== null && (
                        <>
                            <line x1={x(hover)} x2={x(hover)} y1={PLOT.top} y2={y(0)} stroke="var(--admin-text-muted)" />
                            <circle cx={x(hover)} cy={y(active.value)} r={4} fill="var(--admin-primary)" stroke="var(--admin-surface)" strokeWidth={2} />
                        </>
                    )}
                </svg>
            )}
            {active && hover !== null && (
                <div style={{ ...cardStyle, position: "absolute", top: 0, left: Math.min(Math.max(x(hover) - 55, 0), Math.max(width - 120, 0)), padding: "5px 10px", pointerEvents: "none", boxShadow: "0 8px 24px rgba(0,0,0,.14)" }}>
                    <p style={{ ...muted, margin: 0 }}>{active.label}</p>
                    <p style={{ margin: 0, color: "var(--admin-text)", fontSize: 12.5, fontWeight: 800 }}>{format(active.value)}</p>
                </div>
            )}
        </div>
    );
}

const selectStyle: CSSProperties = {
    background: "var(--admin-surface)",
    border: "1px solid var(--admin-border)",
    borderRadius: 8,
    color: "var(--admin-text)",
    fontSize: 12,
    fontWeight: 700,
    padding: "5px 8px",
};

const MAX_COLUMNS = 8;
const MAX_ROWS = 12;

/** Any two dimensions against each other, shaded by size. */
export function Compare({ facts, measure, format }: { facts: Fact[]; measure: Measure; format: (value: number, measure: Measure) => string }) {
    const [down, setDown] = useState("venue");
    const [across, setAcross] = useState("category");

    // Comparing statuses only makes sense as a count of every booking.
    const byStatus = down === "status" || across === "status";
    const used = byStatus ? facts : facts.filter(isSold);
    const shown: Measure = byStatus ? "bookings" : measure;

    const rowKeys = group(used, down, shown).map((row) => row.label);
    const columnKeys = group(used, across, shown).map((row) => row.label);
    const rows = rowKeys.slice(0, MAX_ROWS);
    const columns = columnKeys.slice(0, MAX_COLUMNS);

    const cells = new Map<string, number>();
    const rowTotals = new Map<string, number>();
    for (const fact of used) {
        const row = dimension(down).get(fact);
        const column = dimension(across).get(fact);
        const value = shown === "revenue" ? fact.amount : shown === "tickets" ? fact.tickets : 1;
        cells.set(`${row}|${column}`, (cells.get(`${row}|${column}`) ?? 0) + value);
        rowTotals.set(row, (rowTotals.get(row) ?? 0) + value);
    }
    const max = Math.max(...cells.values(), 0);

    const picker = (label: string, value: string, onChange: (key: string) => void) => (
        <label style={{ ...muted, display: "inline-flex", alignItems: "center", gap: 6 }}>
            {label}
            <select value={value} onChange={(event) => onChange(event.target.value)} style={selectStyle}>
                {DIMENSIONS.map((item) => (
                    <option key={item.key} value={item.key}>{item.label}</option>
                ))}
            </select>
        </label>
    );

    const head: CSSProperties = { ...muted, padding: "6px 8px", textAlign: "right", fontWeight: 700, whiteSpace: "nowrap" };
    const cell: CSSProperties = { padding: "7px 8px", textAlign: "right", border: "1px solid var(--admin-surface)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" };
    const hidden = rowKeys.length - rows.length + (columnKeys.length - columns.length);

    return (
        <div style={{ ...cardStyle, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
            <Header title="Compare any two" hint={byStatus ? "Counting all bookings, whatever their status" : `${shown.charAt(0).toUpperCase() + shown.slice(1)} from paid bookings`}>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {picker("Rows", down, setDown)}
                    {picker("Columns", across, setAcross)}
                </div>
            </Header>
            {!max ? (
                empty
            ) : (
                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, color: "var(--admin-text)" }}>
                        <thead>
                            <tr>
                                <th style={{ ...head, textAlign: "left" }}>{dimension(down).label}</th>
                                {columns.map((column) => <th key={column} style={head}>{column}</th>)}
                                <th style={head}>Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row}>
                                    <th style={{ ...cell, textAlign: "left", maxWidth: 220, ...ellipsis }} title={row}>{row}</th>
                                    {columns.map((column) => {
                                        const value = cells.get(`${row}|${column}`) ?? 0;
                                        return (
                                            <td
                                                key={column}
                                                title={`${row} × ${column}: ${format(value, shown)}`}
                                                style={{ ...cell, background: value ? `color-mix(in srgb, var(--admin-primary) ${Math.round(10 + (value / max) * 45)}%, transparent)` : "var(--admin-soft)" }}
                                            >
                                                {value ? format(value, shown) : "–"}
                                            </td>
                                        );
                                    })}
                                    <td style={{ ...cell, fontWeight: 800 }}>{format(rowTotals.get(row) ?? 0, shown)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {hidden > 0 && <p style={{ ...muted, margin: 0 }}>Showing the largest {MAX_ROWS} rows and {MAX_COLUMNS} columns.</p>}
        </div>
    );
}
