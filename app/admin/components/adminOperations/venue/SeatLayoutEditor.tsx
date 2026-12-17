"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { Loader2, Lock, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import SlideGroup from "../../shared/SlideGroup";
import StatStrip from "../../shared/StatStrip";

type LayoutSeat = { seatId: string; number: number; price: number; col: number };
type LayoutRow = { row: string; seats: LayoutSeat[] };
export type VenueLayout = {
    id: string;
    name: string;
    cinemaId: string;
    columns: number;
    aisles: number[];
    rows: LayoutRow[];
    bookedSeatIds: string[];
};
type Draft = Pick<VenueLayout, "columns" | "aisles" | "rows">;
type Tool = "price" | "shape";

const MAX_ROWS = 30;
const MAX_COLUMNS = 40;
const DEFAULT_PRICE = 200;
// Price bands, cheapest first.
const BAND_COLORS = ["#64748b", "#0d9488", "#7c3aed", "#d97706", "#db2777", "#4f46e5"];

const inr = (value: number) => `₹${value.toLocaleString("en-IN")}`;

const toDraft = (layout: VenueLayout): Draft => ({
    columns: layout.columns,
    aisles: layout.aisles,
    rows: layout.rows,
});

const nextRowLabel = (rows: LayoutRow[]) => {
    const used = new Set(rows.map((row) => row.row));
    for (let index = 0; index < 26 * 27; index += 1) {
        const label =
            index < 26
                ? String.fromCharCode(65 + index)
                : String.fromCharCode(64 + Math.floor(index / 26), 65 + (index % 26));
        if (!used.has(label)) return label;
    }
    return "ZZ";
};

// Existing seats keep their numbers (tickets refer to them); a new seat takes its
// column number if free, otherwise the lowest unused one.
const newSeat = (row: LayoutRow, col: number, price: number): LayoutSeat => {
    const used = new Set(row.seats.map((seat) => seat.number));
    let number = col + 1;
    if (used.has(number)) {
        number = 1;
        while (used.has(number)) number += 1;
    }
    return { seatId: `${row.row}${number}`, number, price, col };
};

const rowPrice = (row?: LayoutRow) => row?.seats[row.seats.length - 1]?.price ?? DEFAULT_PRICE;

export default function SeatLayoutEditor({
    layout,
    onSaved,
    onDirtyChange,
}: {
    layout: VenueLayout;
    onSaved: (next: VenueLayout) => void;
    onDirtyChange: (dirty: boolean) => void;
}) {
    const [draft, setDraft] = useState<Draft>(() => toDraft(layout));
    const [tool, setTool] = useState<Tool>("price");
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [price, setPrice] = useState("");
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);

    const booked = useMemo(() => new Set(layout.bookedSeatIds), [layout.bookedSeatIds]);
    const allSeats = draft.rows.flatMap((row) => row.seats);
    const prices = Array.from(new Set(allSeats.map((seat) => seat.price))).sort((a, b) => a - b);
    const bandColor = (value: number) => BAND_COLORS[prices.indexOf(value) % BAND_COLORS.length];
    const aisles = new Set(draft.aisles);

    const change = (next: Draft) => {
        setDraft(next);
        setDirty(true);
        onDirtyChange(true);
    };

    const reset = (source: VenueLayout) => {
        setDraft(toDraft(source));
        setSelected(new Set());
        setDirty(false);
        onDirtyChange(false);
    };

    const select = (ids: string[]) => {
        setSelected((current) => {
            const next = new Set(current);
            const allOn = ids.every((id) => next.has(id));
            ids.forEach((id) => (allOn ? next.delete(id) : next.add(id)));
            return next;
        });
    };

    const refuseBooked = (ids: string[]) => {
        const held = ids.filter((id) => booked.has(id));
        if (held.length) {
            toast.warning(`${held.join(", ")} booked for an upcoming show, so it cannot be removed.`);
        }
        return held.length > 0;
    };

    const clickCell = (rowIndex: number, col: number) => {
        const row = draft.rows[rowIndex];
        const seat = row.seats.find((item) => item.col === col);

        if (tool === "price") {
            if (seat) select([seat.seatId]);
            return;
        }

        if (seat && refuseBooked([seat.seatId])) return;

        const seats = seat
            ? row.seats.filter((item) => item !== seat)
            : [...row.seats, newSeat(row, col, rowPrice(row))].sort((a, b) => a.col - b.col);

        change({ ...draft, rows: draft.rows.map((item, index) => (index === rowIndex ? { ...item, seats } : item)) });
    };

    const applyPrice = () => {
        const value = Number(price);
        if (!Number.isInteger(value) || value < 1 || value > 100000) {
            toast.warning("Enter a whole price from 1 to 100000.");
            return;
        }
        change({
            ...draft,
            rows: draft.rows.map((row) => ({
                ...row,
                seats: row.seats.map((seat) => (selected.has(seat.seatId) ? { ...seat, price: value } : seat)),
            })),
        });
        setSelected(new Set());
    };

    const removeSelected = () => {
        if (refuseBooked(Array.from(selected))) return;
        change({
            ...draft,
            rows: draft.rows.map((row) => ({ ...row, seats: row.seats.filter((seat) => !selected.has(seat.seatId)) })),
        });
        setSelected(new Set());
    };

    const addRow = () => {
        if (draft.rows.length >= MAX_ROWS) return;
        const label = nextRowLabel(draft.rows);
        const last = draft.rows[draft.rows.length - 1];
        // Copies the shape of the row in front of it.
        const cols = last?.seats.length ? last.seats.map((seat) => seat.col) : Array.from({ length: draft.columns }, (_, i) => i);
        const seats = cols.map((col, index) => ({ seatId: `${label}${index + 1}`, number: index + 1, price: rowPrice(last), col }));
        change({ ...draft, rows: [...draft.rows, { row: label, seats }] });
    };

    const removeRow = (rowIndex: number) => {
        const row = draft.rows[rowIndex];
        if (draft.rows.length === 1 || refuseBooked(row.seats.map((seat) => seat.seatId))) return;
        setSelected(new Set());
        change({ ...draft, rows: draft.rows.filter((_, index) => index !== rowIndex) });
    };

    const addColumn = (side: "left" | "right") => {
        if (draft.columns >= MAX_COLUMNS) return;
        if (side === "right") {
            change({ ...draft, columns: draft.columns + 1 });
            return;
        }
        change({
            columns: draft.columns + 1,
            aisles: draft.aisles.map((col) => col + 1),
            rows: draft.rows.map((row) => ({ ...row, seats: row.seats.map((seat) => ({ ...seat, col: seat.col + 1 })) })),
        });
    };

    // Drops the outer columns that hold no seats.
    const trimColumns = () => {
        const cols = allSeats.map((seat) => seat.col);
        if (!cols.length) return;
        const first = Math.min(...cols);
        const width = Math.max(...cols) - first + 1;
        change({
            columns: width,
            aisles: draft.aisles.map((col) => col - first).filter((col) => col >= 0 && col < width - 1),
            rows: draft.rows.map((row) => ({ ...row, seats: row.seats.map((seat) => ({ ...seat, col: seat.col - first })) })),
        });
    };

    const toggleAisle = (col: number) => {
        if (col >= draft.columns - 1) return;
        change({ ...draft, aisles: aisles.has(col) ? draft.aisles.filter((item) => item !== col) : [...draft.aisles, col] });
    };

    const save = async () => {
        setSaving(true);
        try {
            const res = await apiFetch<{ data: VenueLayout }>(`/admin/venues/layouts/${layout.cinemaId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(draft),
            });
            onSaved(res.data);
            reset(res.data);
            toast.success(`${layout.name} seat layout saved.`);
        } catch {
            // apiFetch already shows the server's reason.
        } finally {
            setSaving(false);
        }
    };

    const colGap = (col: number) => (aisles.has(col) ? 24 : 0);

    return (
        <div style={{ display: "grid", gap: 14 }}>
            <StatStrip
                items={[
                    { label: "Seats", value: String(allSeats.length), color: "var(--admin-primary)" },
                    { label: "Rows", value: String(draft.rows.length), color: "var(--admin-status-success)" },
                    { label: "Price range", value: prices.length ? `${inr(prices[0])} – ${inr(prices[prices.length - 1])}` : "—", color: "var(--admin-accent)" },
                    { label: "Booked (upcoming)", value: String(booked.size), color: "var(--admin-status-danger)" },
                ]}
            />

            {/* Toolbar */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
                <SlideGroup style={{ display: "inline-flex", gap: 2, padding: 3, borderRadius: 12, border: "1px solid var(--admin-border)", background: "var(--admin-surface)" }}>
                    {([["price", "Select & price"], ["shape", "Add / remove seats"]] as const).map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            data-active={tool === key}
                            aria-pressed={tool === key}
                            onClick={() => {
                                setTool(key);
                                setSelected(new Set());
                            }}
                            style={{ border: "none", background: "transparent", color: "var(--admin-text-secondary)", borderRadius: 9, padding: "7px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                        >
                            {label}
                        </button>
                    ))}
                </SlideGroup>

                <button type="button" onClick={addRow} style={chip}><Plus size={13} /> Row</button>
                <button type="button" onClick={() => addColumn("left")} style={chip}><Plus size={13} /> Column left</button>
                <button type="button" onClick={() => addColumn("right")} style={chip}><Plus size={13} /> Column right</button>
                <button type="button" onClick={trimColumns} style={chip}>Trim empty edges</button>

                <span style={{ flex: 1 }} />

                <button type="button" onClick={() => reset(layout)} disabled={!dirty || saving} style={{ ...chip, opacity: dirty ? 1 : 0.45 }}>
                    <RotateCcw size={13} /> Discard
                </button>
                <button
                    type="button"
                    onClick={save}
                    disabled={!dirty || saving}
                    className="bg-indigo-600 text-white"
                    style={{ ...chip, border: "none", color: "#fff", opacity: dirty ? 1 : 0.45 }}
                >
                    {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                    Save layout
                </button>
            </div>

            {/* What a click does, or the actions for the selection */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, minHeight: 34, fontSize: 12, color: "var(--admin-text-secondary)" }}>
                {tool === "shape" ? (
                    <span>Click a seat to remove it, or an empty spot to add one. Click a column number to put a walkway after it.</span>
                ) : selected.size === 0 ? (
                    <>
                        <span>Click seats or a row letter to select them, then set a price.</span>
                        <button type="button" onClick={() => select(allSeats.map((seat) => seat.seatId))} style={chip}>Select all</button>
                    </>
                ) : (
                    <>
                        <strong style={{ color: "var(--admin-text)" }}>{selected.size} selected</strong>
                        <input
                            type="number"
                            min={1}
                            value={price}
                            onChange={(event) => setPrice(event.target.value)}
                            onKeyDown={(event) => event.key === "Enter" && applyPrice()}
                            placeholder="Price ₹"
                            aria-label="Price for selected seats"
                            style={{ ...chip, width: 110, cursor: "text" }}
                        />
                        <button type="button" onClick={applyPrice} className="bg-indigo-600" style={{ ...chip, border: "none", color: "#fff" }}>Apply price</button>
                        <button type="button" onClick={removeSelected} style={{ ...chip, color: "var(--admin-status-danger)" }}><Trash2 size={13} /> Remove seats</button>
                        <button type="button" onClick={() => setSelected(new Set())} style={chip}>Clear</button>
                    </>
                )}
            </div>

            {/* Hall */}
            <div className="admin-lux-card" style={{ border: "1px solid var(--admin-border)", background: "var(--admin-surface)", padding: "26px 16px 20px", overflowX: "auto" }}>
                <div style={{ width: "max-content", margin: "0 auto" }}>
                    <svg viewBox="0 0 600 40" style={{ display: "block", width: "100%", maxWidth: 620, margin: "0 auto 6px" }} aria-hidden>
                        <path d="M20 34 Q300 -6 580 34" fill="none" stroke="var(--admin-primary)" strokeWidth="5" strokeLinecap="round" />
                        <text x="300" y="37" textAnchor="middle" fontSize="10" letterSpacing="4" fill="var(--admin-text-secondary)">SCREEN</text>
                    </svg>

                    {/* Column numbers double as walkway switches */}
                    <div style={{ display: "flex", gap: 6, marginBottom: 8, paddingLeft: 40 }}>
                        {Array.from({ length: draft.columns }, (_, col) => (
                            <button
                                key={col}
                                type="button"
                                onClick={() => toggleAisle(col)}
                                title={aisles.has(col) ? "Remove the walkway after this column" : "Add a walkway after this column"}
                                style={{ width: 28, height: 18, marginRight: colGap(col), border: "none", borderRadius: 5, fontSize: 9.5, fontWeight: 700, cursor: "pointer", background: aisles.has(col) ? "var(--admin-primary-soft)" : "transparent", color: aisles.has(col) ? "var(--admin-primary)" : "var(--admin-text-muted)" }}
                            >
                                {col + 1}
                            </button>
                        ))}
                    </div>

                    {draft.rows.map((row, rowIndex) => {
                        const byCol = new Map(row.seats.map((seat) => [seat.col, seat]));
                        return (
                            <div key={row.row} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                                <button
                                    type="button"
                                    onClick={() => tool === "price" && select(row.seats.map((seat) => seat.seatId))}
                                    title={tool === "price" ? `Select row ${row.row}` : `Row ${row.row}`}
                                    style={{ width: 34, height: 26, borderRadius: 8, border: "1px solid var(--admin-border)", background: "transparent", color: "var(--admin-text)", fontSize: 12, fontWeight: 800, cursor: "pointer" }}
                                >
                                    {row.row}
                                </button>

                                {Array.from({ length: draft.columns }, (_, col) => {
                                    const seat = byCol.get(col);
                                    const isSelected = seat ? selected.has(seat.seatId) : false;
                                    const isBooked = seat ? booked.has(seat.seatId) : false;

                                    if (!seat) {
                                        return tool === "shape" ? (
                                            <button
                                                key={col}
                                                type="button"
                                                onClick={() => clickCell(rowIndex, col)}
                                                aria-label={`Add a seat in row ${row.row}, column ${col + 1}`}
                                                style={{ width: 28, height: 28, marginRight: colGap(col), border: "1px dashed var(--admin-border)", borderRadius: 8, background: "transparent", color: "var(--admin-text-muted)", cursor: "pointer" }}
                                            >
                                                +
                                            </button>
                                        ) : (
                                            <span key={col} style={{ width: 28, height: 28, marginRight: colGap(col) }} />
                                        );
                                    }

                                    const color = bandColor(seat.price);
                                    return (
                                        <button
                                            key={col}
                                            type="button"
                                            onClick={() => clickCell(rowIndex, col)}
                                            aria-pressed={tool === "price" ? isSelected : undefined}
                                            aria-label={`Seat ${seat.seatId}, ${inr(seat.price)}${isBooked ? ", booked" : ""}`}
                                            title={`${seat.seatId} • ${inr(seat.price)}${isBooked ? " • booked for an upcoming show" : ""}`}
                                            className="transition-transform hover:-translate-y-0.5"
                                            style={{
                                                position: "relative",
                                                width: 28,
                                                height: 28,
                                                marginRight: colGap(col),
                                                borderRadius: "9px 9px 5px 5px",
                                                borderStyle: "solid",
                                                borderColor: color,
                                                borderWidth: "1.5px 1.5px 4px",
                                                background: isSelected ? color : `color-mix(in srgb, ${color} 14%, transparent)`,
                                                color: isSelected ? "#fff" : "var(--admin-text)",
                                                fontSize: 10.5,
                                                fontWeight: 800,
                                                cursor: "pointer",
                                            }}
                                        >
                                            {seat.number}
                                            {isBooked && <Lock size={9} style={{ position: "absolute", top: -4, right: -4, color: "var(--admin-status-danger)" }} />}
                                        </button>
                                    );
                                })}

                                <button
                                    type="button"
                                    onClick={() => removeRow(rowIndex)}
                                    disabled={draft.rows.length === 1}
                                    aria-label={`Delete row ${row.row}`}
                                    title={`Delete row ${row.row}`}
                                    style={{ width: 28, height: 28, border: "none", background: "transparent", color: "var(--admin-text-muted)", cursor: "pointer", display: "grid", placeItems: "center" }}
                                >
                                    <Trash2 size={13} />
                                </button>
                            </div>
                        );
                    })}
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 16, marginTop: 14, fontSize: 12, color: "var(--admin-text-secondary)" }}>
                    {prices.map((value) => (
                        <button
                            key={value}
                            type="button"
                            disabled={tool !== "price"}
                            onClick={() => select(allSeats.filter((seat) => seat.price === value).map((seat) => seat.seatId))}
                            style={{ display: "inline-flex", alignItems: "center", gap: 6, border: "none", background: "transparent", color: "inherit", cursor: tool === "price" ? "pointer" : "default" }}
                        >
                            <span style={{ width: 11, height: 11, borderRadius: 3, background: bandColor(value) }} />
                            {inr(value)} · {allSeats.filter((seat) => seat.price === value).length}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

const chip: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    border: "1px solid var(--admin-border)",
    background: "var(--admin-surface)",
    color: "var(--admin-text)",
    borderRadius: 999,
    padding: "7px 13px",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
};
