"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Minus, Plus, UtensilsCrossed, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useBookingStore } from "@/store/bookingStore";
import { FOOD_CATEGORY_LABEL, type FoodCategory, type FoodItem, type FoodLine, type FoodMenu } from "@/types/Food";
import luxStyles from "@/app/movies/[id]/components/cinemas.module.css";
import styles from "@/app/movies/[id]/(protected)/review/review.module.css";

const DEFAULT_LIMITS = { maxQtyPerItem: 10, maxItemsPerOrder: 20 };

type Props = {
  /** Tickets already chosen, for the running total. */
  ticketCount: number;
  ticketTotal: number;
  /** "checkout": opened from Proceed (Skip + Continue). "edit": opened from Review (Save only). */
  mode?: "checkout" | "edit";
  onClose: () => void;
  onSkip?: () => void;
  onContinue: (lines: FoodLine[]) => void;
  /** This theatre has no menu: the caller should carry on without food. */
  onUnavailable: () => void;
};

/**
 * Food & drinks picker. A bottom sheet on phones, a centred dialog on larger screens.
 * It deliberately shows no seat-hold timer: the hold keeps running in the background.
 */
export default function FoodModal({ ticketCount, ticketTotal, mode = "checkout", onClose, onSkip, onContinue, onUnavailable }: Props) {
  const venueId = useBookingStore((s) => s.venueId);
  const saved = useBookingStore((s) => s.food);
  // setState directly: it works even if an older cached store instance lacks the action.
  const setFoodAvailable = useCallback((available: boolean | null) => useBookingStore.setState({ foodAvailable: available }), []);

  const [menu, setMenu] = useState<FoodMenu | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<FoodCategory | "all">("all");
  const [collapsed, setCollapsed] = useState<Set<FoodCategory>>(new Set());
  const [qtys, setQtys] = useState<Record<string, number>>(() => Object.fromEntries(saved.map((l) => [l.itemId, l.qty])));
  const dialogRef = useRef<HTMLDivElement | null>(null);

  // Keep the page behind from scrolling, close on Escape, and put focus inside the dialog.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const unavailableRef = useRef(onUnavailable);
  useEffect(() => {
    unavailableRef.current = onUnavailable;
  });

  useEffect(() => {
    if (!venueId) return;
    let active = true;
    apiFetch<FoodMenu>(`/food/menu/${encodeURIComponent(venueId)}`, { notifyOnError: false })
      .then((data) => {
        if (!active) return;
        if (!data.enabled || data.items.length === 0) {
          setFoodAvailable(false);
          unavailableRef.current();
          return;
        }
        setFoodAvailable(true);
        setMenu(data);
        // Drop picks for items that are gone or sold out since last time.
        const live = new Map(data.items.map((i) => [i.id, i]));
        setQtys((cur) => Object.fromEntries(Object.entries(cur).filter(([id]) => live.has(id) && !live.get(id)!.soldOut)));
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load the menu");
      });
    return () => {
      active = false;
    };
  }, [venueId, setFoodAvailable]);

  const limits = menu?.limits ?? DEFAULT_LIMITS;
  const items = useMemo(() => menu?.items ?? [], [menu]);
  const categories = useMemo(() => ["all", ...Array.from(new Set(items.map((i) => i.category)))] as (FoodCategory | "all")[], [items]);
  const visible = category === "all" ? items : items.filter((i) => i.category === category);
  const rowsByCategory = useMemo(() => {
    const groups = new Map<FoodCategory, FoodItem[]>();
    for (const i of visible) groups.set(i.category, [...(groups.get(i.category) ?? []), i]);
    return [...groups.entries()];
  }, [visible]);

  const lines: FoodLine[] = items
    .filter((i) => (qtys[i.id] ?? 0) > 0)
    .map((i) => ({ itemId: i.id, name: i.name, price: i.price, qty: qtys[i.id], image: i.image }));
  const itemCount = lines.reduce((n, l) => n + l.qty, 0);
  const foodTotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);

  const change = (target: FoodItem, delta: number) => {
    setError(null);
    const next = (qtys[target.id] ?? 0) + delta;
    if (next < 0) return;
    if (delta > 0) {
      if (next > limits.maxQtyPerItem) return setError(`You can order at most ${limits.maxQtyPerItem} of one item.`);
      if (itemCount + 1 > limits.maxItemsPerOrder) return setError(`You can order at most ${limits.maxItemsPerOrder} food items per booking.`);
      if (target.stock !== null && next > target.stock) return setError(`Only ${target.stock} left of ${target.name}.`);
    }
    setQtys((q) => {
      const copy = { ...q };
      if (next === 0) delete copy[target.id];
      else copy[target.id] = next;
      return copy;
    });
  };

  // Until we know the theatre has a menu, show nothing: a theatre without food just moves on
  // to review without a flash of an empty dialog. A failed load still shows so it can be closed.
  const knownGood = useBookingStore.getState().foodAvailable === true;
  if (!menu && !error && !knownGood) return null;

  const primaryLabel = mode === "edit" ? "Save" : itemCount > 0 ? "Continue to Review" : "Continue without food";

  return (
    <div
      className={`${luxStyles.lux} fixed inset-0 z-[70] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4`}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Add food and drinks"
        tabIndex={-1}
        className="flex h-[min(88dvh,640px)] w-full flex-col overflow-hidden rounded-t-3xl border border-[var(--lux-line)] bg-[var(--lux-surface)] shadow-2xl outline-none sm:max-w-3xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--lux-line)] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-base font-bold sm:text-lg">
              <UtensilsCrossed size={18} /> Add Food &amp; Drinks
            </h2>
            <p className={`text-xs ${luxStyles.muted}`}>Optional. Collect at the counter with your booking QR.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="shrink-0 cursor-pointer rounded-full p-2 hover:bg-black/10">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-5">
          {error && (
            <p role="alert" className={`${styles.error} mb-3`}>
              {error}
            </p>
          )}
          {!menu && !error && <p className={`py-10 text-center text-sm ${luxStyles.muted}`}>Loading menu…</p>}

          {menu && (
            <>
              <div role="tablist" aria-label="Menu categories" className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="tab"
                    aria-selected={category === c}
                    onClick={() => setCategory(c)}
                    className={`${styles.chip} shrink-0 ${category === c ? styles.chipOn : ""}`}
                  >
                    {FOOD_CATEGORY_LABEL[c]}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {rowsByCategory.map(([cat, list]) => (
                  <CategorySection
                    key={cat}
                    title={FOOD_CATEGORY_LABEL[cat]}
                    items={list}
                    qtys={qtys}
                    onChange={change}
                    collapsed={collapsed.has(cat)}
                    onToggle={() =>
                      setCollapsed((prev) => {
                        const next = new Set(prev);
                        if (next.has(cat)) next.delete(cat);
                        else next.add(cat);
                        return next;
                      })
                    }
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--lux-line)] px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 sm:px-5">
          <div className="mb-2 flex items-end justify-between gap-3 text-sm">
            <span className={luxStyles.muted}>
              Tickets ({ticketCount}) ₹{ticketTotal} · Food ({itemCount}) ₹{foodTotal}
            </span>
            <span className="text-lg font-bold">₹{ticketTotal + foodTotal}</span>
          </div>
          <div className="flex justify-end gap-2">
            {mode === "checkout" && onSkip && (
              <button type="button" onClick={onSkip} className={`${styles.ghost} justify-center !px-4 !py-2 !text-sm`}>
                Skip
              </button>
            )}
            <button type="button" className={`${luxStyles.cta} justify-center !px-4 !py-2 !text-sm`} onClick={() => onContinue(lines)} disabled={!menu && !error}>
              {primaryLabel}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


/* ------------------------------------------------------------------ */

type SectionProps = {
  title: string;
  items: FoodItem[];
  qtys: Record<string, number>;
  onChange: (item: FoodItem, delta: number) => void;
  collapsed: boolean;
  onToggle: () => void;
};

/** One category: a collapsible header with arrow buttons, and a row that scrolls sideways without a scrollbar. */
function CategorySection({ title, items, qtys, onChange, collapsed, onToggle }: SectionProps) {
  const rowRef = useRef<HTMLUListElement | null>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const selected = items.reduce((n, i) => n + (qtys[i.id] ?? 0), 0);

  const measure = useCallback(() => {
    const el = rowRef.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);

  // Re-measure when the row appears, resizes or its items change.
  useEffect(() => {
    if (collapsed) return;
    const el = rowRef.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [collapsed, items, measure]);

  const scrollBy = (direction: 1 | -1) => {
    const el = rowRef.current;
    if (el) el.scrollBy({ left: direction * Math.max(el.clientWidth * 0.8, 200), behavior: "smooth" });
  };

  const arrow = "flex h-8 w-8 items-center justify-center rounded-full border border-[var(--lux-line)] transition enabled:cursor-pointer enabled:hover:bg-black/10 disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <section aria-label={title} className="rounded-2xl border border-[var(--lux-line)]">
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          className="flex min-w-0 cursor-pointer items-center gap-2 text-left"
        >
          <ChevronDown size={16} className={`shrink-0 transition-transform ${collapsed ? "-rotate-90" : ""}`} />
          <span className="truncate text-xs font-bold uppercase tracking-wider">{title}</span>
          <span className="shrink-0 rounded-full bg-black/10 px-2 py-0.5 text-[10px] font-bold">{items.length}</span>
          {selected > 0 && (
            <span className="shrink-0 rounded-full bg-[var(--lux-accent)] px-2 py-0.5 text-[10px] font-bold text-white">{selected} added</span>
          )}
        </button>
        {!collapsed && (
          <div className="flex shrink-0 gap-1.5">
            <button type="button" className={arrow} onClick={() => scrollBy(-1)} disabled={edge.start} aria-label={`Scroll ${title} left`}>
              <ChevronLeft size={16} />
            </button>
            <button type="button" className={arrow} onClick={() => scrollBy(1)} disabled={edge.end} aria-label={`Scroll ${title} right`}>
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {!collapsed && (
        <ul
          ref={rowRef}
          onScroll={measure}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {items.map((i) => (
            <FoodCard key={i.id} item={i} qty={qtys[i.id] ?? 0} onChange={onChange} />
          ))}
        </ul>
      )}
    </section>
  );
}

function FoodCard({ item: i, qty, onChange }: { item: FoodItem; qty: number; onChange: (item: FoodItem, delta: number) => void }) {
  return (
    <li
      className={`relative flex w-36 shrink-0 snap-start flex-col overflow-hidden rounded-xl border bg-[var(--lux-surface)] shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:w-40 ${
        qty > 0 ? "border-[var(--lux-line)] bg-[var(--lux-accent)]/[0.06]" : "border-[var(--lux-line)]"
      } ${i.soldOut ? "opacity-60" : ""}`}
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br from-black/[0.04] to-black/[0.12]">
        {i.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- menu images come from arbitrary organizer-supplied hosts
          <img src={i.image} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <UtensilsCrossed size={20} className="opacity-25" />
          </div>
        )}
        {i.soldOut && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-xs font-bold uppercase tracking-wide text-white">Sold out</span>
        )}
        <span className="absolute bottom-1.5 left-1.5 rounded-full bg-[var(--lux-surface)]/95 px-2 py-0.5 text-xs font-bold shadow">₹{i.price}</span>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-2">
        <div className="min-w-0">
          <h4 className="line-clamp-2 min-h-8 text-xs font-bold leading-4" title={i.name}>{i.name}</h4>
          <p className={`mt-0.5 line-clamp-1 text-[10px] leading-4 ${luxStyles.muted}`}>{i.description || "\u00A0"}</p>
        </div>

        {i.soldOut ? (
          <span className="mt-auto rounded-full bg-black/5 py-1 text-center text-[11px] font-bold opacity-70">Unavailable</span>
        ) : qty === 0 ? (
          <button
            type="button"
            onClick={() => onChange(i, 1)}
            aria-label={`Add ${i.name}`}
            className="mt-auto flex cursor-pointer items-center justify-center gap-1 rounded-full bg-[var(--lux-accent)] py-1 text-xs font-bold text-white transition hover:opacity-90 active:scale-95"
          >
            <Plus size={13} /> Add
          </button>
        ) : (
          <div role="group" aria-label={`${i.name} quantity`} className="mt-auto flex items-center justify-between rounded-full border border-[var(--lux-accent)] bg-[var(--lux-accent)]/10 p-0.5">
            <button type="button" onClick={() => onChange(i, -1)} aria-label={`Remove one ${i.name}`} className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--lux-accent)]/20 active:scale-90">
              <Minus size={13} />
            </button>
            <span className="text-xs font-bold" aria-live="polite">{qty}</span>
            <button type="button" onClick={() => onChange(i, 1)} aria-label={`Add one more ${i.name}`} className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[var(--lux-accent)] text-white transition hover:opacity-90 active:scale-90">
              <Plus size={13} />
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
