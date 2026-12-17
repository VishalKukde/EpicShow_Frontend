"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ZoomOut } from "lucide-react";
import type { SeatRow } from "@/types/Seat";

export type StadiumStand = {
  id: string;
  label: string;
  shortLabel: string;
  tierLabel: string;
  color: string;
  price: number;
  /** Bearing of the stand's centre around the bowl, clockwise from the top. */
  angle: number;
};

const DARK_PALETTE = {
  bg: "#060914", skyIn: "#1b2a4a", skyOut: "#060914",
  ground: "#0d1324", wall: "#2a3145", rim1: "#aeb8cc", rim2: "#6b7690", rim3: "#e5e9f2", moat: "#1a2033",
  bowl: "#39415a", bowlInner: "#525b73", floor: "#656f89", step: "#2b3248", stair: "#9aa3b8", upper: "#2b3248",
  rowText: "#ffffff", hit: "#ffffff", chip: "#0b1020", chipText: "#ffffff", chipSub: "#cbd5e1",
  btn: "border-white/20 bg-black/60 text-white hover:bg-black/80", hint: "text-white/70", legend: "text-white/75", legendBorder: "border-white/10", legendBg: "bg-black/40", legendRing: "ring-white/30",
};
const LIGHT_PALETTE = {
  bg: "#e9eef9", skyIn: "#ffffff", skyOut: "#e9eef9",
  ground: "#d5dcec", wall: "#c0c9dd", rim1: "#98a3bc", rim2: "#c9d1e2", rim3: "#f4f6fb", moat: "#e1e6f3",
  bowl: "#b7c0d6", bowlInner: "#cdd4e5", floor: "#9fabc4", step: "#7f8bab", stair: "#6f7b98", upper: "#8995b3",
  rowText: "#0f172a", hit: "#4f46e5", chip: "#ffffff", chipText: "#0f172a", chipSub: "#475569",
  btn: "border-slate-300 bg-white/85 text-slate-800 hover:bg-white", hint: "text-slate-600", legend: "text-slate-700", legendBorder: "border-slate-300/70", legendBg: "bg-white/60", legendRing: "ring-slate-400/50",
};

const C = 500;
const SECTOR = 45;
const ROW_RADIUS = 300;
const ROW_GAP = 23;
/** Degrees between neighbouring seats, and half the centre walkway. */
const SEAT_STEP = 1.9;
const AISLE_HALF = 1.6;

const polar = (radius: number, angle: number) => {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: C + radius * Math.cos(rad), y: C + radius * Math.sin(rad) };
};

const arc = (radius: number, start: number, end: number) => {
  const a = polar(radius, start);
  const b = polar(radius, end);
  return `M ${a.x} ${a.y} A ${radius} ${radius} 0 ${end - start > 180 ? 1 : 0} 1 ${b.x} ${b.y}`;
};

const sector = (inner: number, outer: number, start: number, end: number) => {
  const a = polar(outer, start);
  const b = polar(outer, end);
  const c = polar(inner, end);
  const d = polar(inner, start);
  return `M ${a.x} ${a.y} A ${outer} ${outer} 0 0 1 ${b.x} ${b.y} L ${c.x} ${c.y} A ${inner} ${inner} 0 0 0 ${d.x} ${d.y} Z`;
};

/**
 * Offset of a seat from the stand's centre line, in degrees. Seat 1 is the
 * clockwise end, which is on the left once the stand is turned to face you.
 */
const seatOffset = (index: number, count: number) => {
  const half = count / 2;
  return index < half
    ? AISLE_HALF + (half - 1 - index) * SEAT_STEP
    : -(AISLE_HALF + (index - half) * SEAT_STEP);
};

/** Both views use the same list of transforms, so the browser can tween between them. */
const sceneTransform = (stand?: StadiumStand) => {
  if (!stand) {
    return "translate(500px, 380px) scale(0.75) translate(0px, 0px) rotate(0deg) translate(-500px, -500px)";
  }
  // Turn the chosen stand to the bottom, pitch above it, taking the short way round.
  let turn = 180 - stand.angle;
  if (turn > 180) turn -= 360;
  return `translate(500px, 470px) scale(3.05) translate(0px, -334px) rotate(${turn}deg) translate(-500px, -500px)`;
};

export default function StadiumView({
  stands,
  layouts,
  activeStandId,
  onSelectStand,
  onToggle,
  dark = true,
}: {
  dark?: boolean;
  stands: StadiumStand[];
  layouts: Record<string, SeatRow[]>;
  activeStandId: string | null;
  onSelectStand: (standId: string | null) => void;
  onToggle: (standId: string, rowIndex: number, seatIndex: number) => void;
}) {
  const P = dark ? DARK_PALETTE : LIGHT_PALETTE;
  const [hoverId, setHoverId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeIndex = stands.findIndex((stand) => stand.id === activeStandId);
  const active = activeIndex >= 0 ? stands[activeIndex] : undefined;
  const zoomed = Boolean(active);

  const step = (delta: number) =>
    onSelectStand(stands[(activeIndex + delta + stands.length) % stands.length].id);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onSelectStand(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed, onSelectStand]);

  // On narrow screens the zoomed map scrolls sideways; start in the middle.
  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollLeft = (node.scrollWidth - node.clientWidth) / 2;
  }, [activeStandId]);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: P.bg }}>
      <div ref={scrollRef} className="h-full overflow-x-auto">
        <svg
          viewBox="0 0 1000 760"
          className={`block h-full w-full ${zoomed ? "min-w-[640px]" : ""}`}
          role="group"
          aria-label={active ? `${active.label} seats` : "Stadium map. Choose a stand."}
        >
          <defs>
            <radialGradient id="sv-night" cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor={P.skyIn} />
              <stop offset="100%" stopColor={P.skyOut} />
            </radialGradient>
            <radialGradient id="sv-turf" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#5cb85c" />
              <stop offset="70%" stopColor="#3d9142" />
              <stop offset="100%" stopColor="#25682f" />
            </radialGradient>
            <radialGradient id="sv-glow">
              <stop offset="0%" stopColor="#fffbe6" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#fde68a" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
            </radialGradient>
            <clipPath id="sv-field">
              <circle cx={C} cy={C} r={236} />
            </clipPath>
          </defs>


          <g className="motion-reduce:!transition-none" style={{ transform: sceneTransform(active), transition: "transform 1s cubic-bezier(.65,0,.2,1)" }}>
            {/* Ground, outer wall and roof canopy */}
            <circle cx={C} cy={C} r={492} fill={P.ground} />
            <circle cx={C} cy={C} r={478} fill={P.wall} />
            <circle cx={C} cy={C} r={462} fill="none" stroke={P.rim1} strokeWidth={24} />
            <circle cx={C} cy={C} r={462} fill="none" stroke={P.rim2} strokeWidth={24} strokeDasharray="2 16" />
            <circle cx={C} cy={C} r={449} fill="none" stroke={P.rim3} strokeWidth={2.5} />
            <circle cx={C} cy={C} r={448} fill={P.moat} />

            {/* Concrete bowl */}
            <circle cx={C} cy={C} r={444} fill={P.bowl} />
            <circle cx={C} cy={C} r={284} fill={P.bowlInner} />

            {stands.map((stand) => {
              const rows = layouts[stand.id] ?? [];
              const start = stand.angle - SECTOR / 2 + 0.8;
              const end = stand.angle + SECTOR / 2 - 0.8;
              const isActive = stand.id === activeStandId;

              return (
                <g key={stand.id} style={{ opacity: zoomed && !isActive ? 0.45 : 1, transition: "opacity .6s" }}>
                  {/* Lower tier floor with one step per row, tinted by price band */}
                  <path d={sector(286, 382, start, end)} fill={P.floor} />
                  <path d={sector(286, 382, start, end)} fill={stand.color} opacity={0.16} />
                  {rows.map((row, rowIndex) => (
                    <path
                      key={row.row}
                      d={arc(ROW_RADIUS + rowIndex * ROW_GAP + 10, start, end)}
                      fill="none"
                      stroke={P.step}
                      strokeWidth={2}
                    />
                  ))}
                  {/* Centre stairway */}
                  <path d={arc(334, stand.angle - 0.55, stand.angle + 0.55)} fill="none" stroke={P.stair} strokeWidth={94} strokeDasharray="0" opacity={0.55} />

                  {/* Upper tier, filled with spectators */}
                  <path d={sector(394, 442, start, end)} fill={P.upper} />
                  {[401, 410, 419, 428, 436].map((radius, i) => (
                    <path
                      key={radius}
                      d={arc(radius, start + 0.6, end - 0.6)}
                      fill="none"
                      stroke={i % 2 ? stand.color : "#cbd5e1"}
                      strokeOpacity={i % 2 ? 0.75 : 0.35}
                      strokeWidth={4.2}
                      strokeLinecap="round"
                      strokeDasharray={i % 2 ? "0.1 7.5" : "0.1 9"}
                    />
                  ))}
                  <path d={arc(388, start, end)} fill="none" stroke={stand.color} strokeWidth={4} />
                </g>
              );
            })}

            {/* Boundary boards and the field */}
            <circle cx={C} cy={C} r={272} fill="#1f5e2c" />
            <circle cx={C} cy={C} r={258} fill="none" stroke="#e2e8f0" strokeWidth={11} />
            <circle cx={C} cy={C} r={258} fill="none" stroke="#4f46e5" strokeWidth={11} strokeDasharray="46 46" />
            <circle cx={C} cy={C} r={236} fill="url(#sv-turf)" />
            <g clipPath="url(#sv-field)" opacity={0.09}>
              {Array.from({ length: 10 }, (_, i) => (
                <rect key={i} x={C - 240} y={C - 240 + i * 50} width={480} height={25} fill="#fff" />
              ))}
            </g>
            <circle cx={C} cy={C} r={227} fill="none" stroke="#fff" strokeWidth={2.4} />
            <ellipse cx={C} cy={C} rx={108} ry={132} fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={1.4} strokeDasharray="5 6" />
            <rect x={C - 34} y={C - 78} width={68} height={156} rx={3} fill="#8fbf6a" opacity={0.7} />
            <rect x={C - 15} y={C - 70} width={30} height={140} rx={2} fill="#d9bc8c" />
            {[-52, 52].map((dy) => (
              <line key={dy} x1={C - 19} x2={C + 19} y1={C + dy} y2={C + dy} stroke="#fff" strokeWidth={1.4} />
            ))}
            {[-63, 63].map((dy) =>
              [-4, 0, 4].map((dx) => <circle key={`${dy}${dx}`} cx={C + dx} cy={C + dy} r={1.4} fill="#fff" />)
            )}

            {/* Floodlight towers */}
            {[22.5, 112.5, 202.5, 292.5].map((angle) => {
              const base = polar(468, angle);
              const lamp = polar(490, angle);
              return (
                <g key={angle} pointerEvents="none">
                  <line x1={base.x} y1={base.y} x2={lamp.x} y2={lamp.y} stroke="#64748b" strokeWidth={7} />
                  <circle cx={lamp.x} cy={lamp.y} r={46} fill="url(#sv-glow)" />
                  <g transform={`rotate(${angle} ${lamp.x} ${lamp.y})`}>
                    <rect x={lamp.x - 17} y={lamp.y - 7} width={34} height={14} rx={3} fill="#111827" />
                    {[-11, -4, 3, 10].map((dx) => (
                      <circle key={dx} cx={lamp.x + dx} cy={lamp.y} r={2.6} fill="#fffbe6" />
                    ))}
                  </g>
                </g>
              );
            })}

            {/* Seats */}
            {stands.map((stand) => {
              const isActive = stand.id === activeStandId;
              return (
                <g key={stand.id} style={{ opacity: zoomed && !isActive ? 0.4 : 1, transition: "opacity .6s" }}>
                  {(layouts[stand.id] ?? []).map((row, rowIndex) => {
                    const radius = ROW_RADIUS + rowIndex * ROW_GAP;
                    return (
                      <g key={row.row}>
                        {isActive &&
                          [-(AISLE_HALF + (row.seats.length / 2) * SEAT_STEP), AISLE_HALF + (row.seats.length / 2) * SEAT_STEP].map((offset) => {
                            const p = polar(radius, stand.angle + offset * 0.985);
                            return (
                              <text
                                key={offset}
                                x={p.x}
                                y={p.y}
                                textAnchor="middle"
                                dominantBaseline="central"
                                transform={`rotate(${stand.angle + 180} ${p.x} ${p.y})`}
                                fontSize={7}
                                fontWeight={800}
                                fill={P.rowText}
                              >
                                {row.row}
                              </text>
                            );
                          })}

                        {row.seats.map((seat, seatIndex) => {
                          const angle = stand.angle + seatOffset(seatIndex, row.seats.length);
                          const unavailable = seat.status === "sold" || seat.status === "locked";
                          const selected = seat.status === "selected";
                          const fill = selected
                            ? "#22c55e"
                            : seat.status === "sold"
                              ? "#1f2433"
                              : seat.status === "locked"
                                ? "#f43f5e"
                                : stand.color;
                          const toggle = () => !unavailable && onToggle(stand.id, rowIndex, seatIndex);

                          return (
                            <g
                              key={seat.id}
                              transform={`translate(${C} ${C}) rotate(${angle}) translate(0 ${-radius})`}
                              role={isActive ? "button" : undefined}
                              tabIndex={isActive && !unavailable ? 0 : -1}
                              aria-label={isActive ? `Seat ${seat.id}, ₹${seat.price}, ${seat.status}` : undefined}
                              aria-pressed={isActive ? selected : undefined}
                              aria-disabled={isActive ? unavailable : undefined}
                              onClick={isActive ? toggle : undefined}
                              onKeyDown={
                                isActive
                                  ? (event) => {
                                      if (event.key !== "Enter" && event.key !== " ") return;
                                      event.preventDefault();
                                      toggle();
                                    }
                                  : undefined
                              }
                              className={`outline-none ${isActive ? (unavailable ? "cursor-not-allowed" : "cursor-pointer [&:focus-visible>rect]:stroke-white [&:hover>rect]:brightness-125") : ""}`}
                            >
                              {isActive && <title>{`${seat.id} • ₹${seat.price} • ${seat.status}`}</title>}
                              {/* shadow, backrest (away from the pitch), cushion */}
                              <rect x={-4.2} y={-5.4} width={8.8} height={11.8} rx={2.4} fill="#000" opacity={0.3} stroke="none" />
                              <rect x={-4.6} y={-7.2} width={9.2} height={4.4} rx={1.8} fill={fill} strokeWidth={0.8} />
                              <rect x={-4} y={-2.3} width={8} height={7.4} rx={2} fill={fill} strokeWidth={0.8} />
                              <rect x={-3} y={-6.5} width={6} height={1.1} rx={0.5} fill="#fff" opacity={seat.status === "sold" ? 0.1 : 0.45} stroke="none" />
                              {isActive && (
                                <text
                                  x={0}
                                  y={1.5}
                                  transform="rotate(180 0 1.5)"
                                  textAnchor="middle"
                                  dominantBaseline="central"
                                  fontSize={4.4}
                                  fontWeight={800}
                                  fill={seat.status === "sold" ? "#64748b" : "#0b1020"}
                                  pointerEvents="none"
                                >
                                  {seat.status === "sold" ? "✕" : selected ? "✓" : seat.number}
                                </text>
                              )}
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* Whole-stand hit areas; the open stand keeps none so its seats are clickable */}
            {stands.map((stand) => {
              if (stand.id === activeStandId) return null;
              const left = (layouts[stand.id] ?? []).flatMap((row) => row.seats).filter((seat) => seat.status === "available").length;
              const picked = (layouts[stand.id] ?? []).flatMap((row) => row.seats).filter((seat) => seat.status === "selected").length;
              const label = polar(415, stand.angle);
              const hovered = hoverId === stand.id;

              return (
                <g
                  key={stand.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${stand.label}, ${stand.tierLabel}, ₹${stand.price}, ${left} seats left`}
                  className="cursor-pointer outline-none"
                  onClick={() => onSelectStand(stand.id)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    onSelectStand(stand.id);
                  }}
                  onMouseEnter={() => setHoverId(stand.id)}
                  onMouseLeave={() => setHoverId(null)}
                  onFocus={() => setHoverId(stand.id)}
                  onBlur={() => setHoverId(null)}
                >
                  <path
                    d={sector(284, 446, stand.angle - SECTOR / 2 + 0.5, stand.angle + SECTOR / 2 - 0.5)}
                    fill={P.hit}
                    fillOpacity={hovered ? 0.14 : 0}
                    stroke={P.hit}
                    strokeWidth={hovered ? 3 : 0}
                  />
                  <g style={{ opacity: zoomed ? 0 : 1, transition: "opacity .4s" }}>
                    <rect x={label.x - 40} y={label.y - 24} width={80} height={48} rx={12} fill={P.chip} fillOpacity={0.92} stroke={stand.color} strokeWidth={2} />
                    <text x={label.x} y={label.y - 9} textAnchor="middle" dominantBaseline="central" fontSize={17} fontWeight={900} fill={P.chipText}>
                      {stand.shortLabel}
                      <tspan dx={6} fontSize={12} fill={stand.color}>
                        ₹{stand.price}
                      </tspan>
                    </text>
                    <text x={label.x} y={label.y + 12} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700} fill={left ? P.chipSub : "#fb7185"}>
                      {picked ? `${picked} picked` : left ? `${left} left` : "Sold out"}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {active ? (
        <>
          <button
            type="button"
            onClick={() => onSelectStand(null)}
            className={`absolute left-3 top-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold backdrop-blur transition sm:left-6 ${P.btn}`}
          >
            <ZoomOut size={14} /> Full stadium
          </button>
          <div className={`absolute right-3 top-3 flex items-center gap-1 rounded-full border p-1 backdrop-blur sm:right-6 ${P.btn}`}>
            <button type="button" onClick={() => step(-1)} aria-label="Previous stand" className="grid h-7 w-7 cursor-pointer place-items-center rounded-full hover:bg-black/10 dark:hover:bg-white/15">
              <ChevronLeft size={16} />
            </button>
            <span className="px-1 text-xs font-black">
              {active.label}
              <span className="ml-1.5 font-semibold" style={{ color: active.color }}>
                {active.tierLabel} · ₹{active.price.toLocaleString()}
              </span>
            </span>
            <button type="button" onClick={() => step(1)} aria-label="Next stand" className="grid h-7 w-7 cursor-pointer place-items-center rounded-full hover:bg-black/10 dark:hover:bg-white/15">
              <ChevronRight size={16} />
            </button>
          </div>
        </>
      ) : null}

      {zoomed && (
        <div className={`pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3`}><div className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-full border px-4 py-2 backdrop-blur ${P.legendBorder} ${P.legendBg}`}>
          {[
            ["Available", active?.color ?? "#cbd5e1"],
            ["Selected", "#22c55e"],
            ["Held", "#f43f5e"],
            ["Sold", "#1f2433"],
          ].map(([label, color]) => (
            <span key={label} className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${P.legend}`}>
              <span className={`h-3 w-3 rounded-[4px] ring-1 ${P.legendRing}`} style={{ background: color }} />
              {label}
            </span>
          ))}
        </div></div>
      )}
    </div>
  );
}
