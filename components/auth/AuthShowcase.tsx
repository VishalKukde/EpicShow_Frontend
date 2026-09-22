"use client";

import { motion } from "framer-motion";
import { Clapperboard, Gamepad2, TrainFront, Trophy, type LucideIcon } from "lucide-react";

const PANEL_BG = "#0b1020";

/** The validated category hues, reused so auth matches the rest of the product. */
const CATEGORIES: { label: string; color: string; icon: LucideIcon; meta: string }[] = [
    { label: "Movies", color: "#3987e5", icon: Clapperboard, meta: "IMAX · Row H 14 · 7:30 PM" },
    { label: "Sports", color: "#d95926", icon: Trophy, meta: "Stand B 22 · Wankhede" },
    { label: "Gaming", color: "#199e70", icon: Gamepad2, meta: "Arena Pass · Finals" },
    { label: "Trains", color: "#9085e9", icon: TrainFront, meta: "Coach A3 · Berth 24" },
];

/** One perforated ticket stub. */
function TicketCard({
    category,
    index,
}: {
    category: (typeof CATEGORIES)[number];
    index: number;
}) {
    const Icon = category.icon;
    const tilt = index % 2 === 0 ? -6 : 5;

    return (
        <motion.div
            initial={{ opacity: 0, y: 24, rotate: tilt }}
            animate={{ opacity: 1, y: [0, -10, 0], rotate: tilt }}
            transition={{
                opacity: { duration: 0.5, delay: index * 0.12 },
                y: { duration: 5 + index, repeat: Infinity, ease: "easeInOut", delay: index * 0.4 },
            }}
            className="relative w-[230px] overflow-hidden rounded-2xl border border-white/15 bg-white/10 backdrop-blur-xl"
            style={{ boxShadow: `0 24px 60px -30px ${category.color}` }}
        >
            {/* Colour wash keyed to the category */}
            <span
                className="pointer-events-none absolute inset-0 opacity-45"
                style={{
                    background: `linear-gradient(135deg, ${category.color}66, transparent 65%)`,
                }}
            />

            <div className="relative flex items-center gap-2.5 px-4 pb-3 pt-3.5">
                <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-xl"
                    style={{ background: category.color }}
                >
                    <Icon size={15} className="text-white" />
                </span>
                <span className="min-w-0">
                    <span className="block text-[13px] font-black text-white">{category.label}</span>
                    <span className="block truncate text-[10px] font-medium text-white/60">
                        {category.meta}
                    </span>
                </span>
            </div>

            {/* Perforation: notches either side of a dashed rule */}
            <div className="relative">
                <span
                    className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full"
                    style={{ background: PANEL_BG }}
                />
                <span
                    className="absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full"
                    style={{ background: PANEL_BG }}
                />
                <span className="mx-4 block border-t border-dashed border-white/25" />
            </div>

            <div className="relative flex items-center justify-between px-4 pb-3.5 pt-3">
                <span className="font-mono text-[10px] tracking-[0.18em] text-white/50">
                    EPIC·{String(1042 + index * 37)}
                </span>
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                    Confirmed
                </span>
            </div>
        </motion.div>
    );
}

/**
 * The decorative half of the auth screen.
 *
 * Shows what the product actually sells — tickets across the four verticals —
 * rather than generic stock art.
 */
export default function AuthShowcase() {
    return (
        <div className="relative h-full w-full overflow-hidden" style={{ background: PANEL_BG }}>
            {/* Aurora wash */}
            <motion.span
                className="pointer-events-none absolute -left-24 -top-32 h-[26rem] w-[26rem] rounded-full blur-[110px]"
                style={{ background: "#3987e5" }}
                animate={{ opacity: [0.35, 0.6, 0.35], scale: [1, 1.12, 1] }}
                transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.span
                className="pointer-events-none absolute -right-20 top-1/3 h-[24rem] w-[24rem] rounded-full blur-[110px]"
                style={{ background: "#9085e9" }}
                animate={{ opacity: [0.45, 0.25, 0.45], scale: [1.1, 1, 1.1] }}
                transition={{ duration: 13, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.span
                className="pointer-events-none absolute -bottom-32 left-1/4 h-[22rem] w-[22rem] rounded-full blur-[110px]"
                style={{ background: "#199e70" }}
                animate={{ opacity: [0.3, 0.5, 0.3] }}
                transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
            />

            {/* Grid overlay */}
            <span
                className="pointer-events-none absolute inset-0 opacity-[0.18]"
                style={{
                    backgroundImage:
                        "linear-gradient(rgba(255,255,255,0.35) 1px, transparent 0), linear-gradient(90deg, rgba(255,255,255,0.35) 1px, transparent 0)",
                    backgroundSize: "56px 56px",
                    maskImage: "radial-gradient(ellipse at 50% 40%, black, transparent 78%)",
                    WebkitMaskImage: "radial-gradient(ellipse at 50% 40%, black, transparent 78%)",
                }}
            />

            <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
                <motion.div
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-white/80 backdrop-blur">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Booking is live
                    </span>

                    <h2 className="mt-6 max-w-lg text-[2.75rem] font-black leading-[1.05] tracking-tight text-white xl:text-5xl">
                        Every seat.
                        <br />
                        <span className="bg-gradient-to-r from-sky-300 via-indigo-300 to-violet-300 bg-clip-text text-transparent">
                            One tap away.
                        </span>
                    </h2>

                    <p className="mt-4 max-w-md text-sm font-medium leading-relaxed text-white/60">
                        Movies, live sport, esports arenas and rail — booked, paid and ticketed from a
                        single account.
                    </p>
                </motion.div>

                {/* A fixed 2x2: flex-wrap gave a lopsided 3+1 row at common widths. */}
                <div className="mx-auto grid max-w-130 grid-cols-2 justify-items-center gap-5 py-8">
                    {CATEGORIES.map((category, index) => (
                        <TicketCard key={category.label} category={category} index={index} />
                    ))}
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="flex flex-wrap items-center gap-x-10 gap-y-4"
                >
                    {[
                        { value: "4", label: "Categories" },
                        { value: "Instant", label: "Confirmation" },
                        { value: "Secure", label: "Checkout" },
                    ].map((stat) => (
                        <div key={stat.label}>
                            <p className="m-0 text-xl font-black tracking-tight text-white">{stat.value}</p>
                            <p className="m-0 text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">
                                {stat.label}
                            </p>
                        </div>
                    ))}
                </motion.div>
            </div>
        </div>
    );
}
