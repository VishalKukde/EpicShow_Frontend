"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, UtensilsCrossed, X } from "lucide-react";
import FoodOrderCard from "@/components/food/FoodOrderCard";
import type { FoodOrder } from "@/types/Food";

/**
 * A compact "View food order" button for a booked ticket. The items open in a modal,
 * so a long order never stretches the ticket.
 */
export default function FoodOrderButton({ order, className = "" }: { order: FoodOrder; className?: string }) {
  const [open, setOpen] = useState(false);
  const itemCount = order.items.reduce((n, line) => n + line.qty, 0);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // The ticket modal also listens for Escape; only close this one.
      e.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-left text-gray-900 shadow-sm transition hover:bg-gray-50 ${className}`}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <UtensilsCrossed size={18} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold">View food order</span>
            <span className="block truncate text-xs text-gray-500">
              {order.orderNo} · {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>
          </span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-gray-400" />
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[300] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
            onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Food order ${order.orderNo}`}
              className="flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white text-gray-900 shadow-2xl sm:max-w-md sm:rounded-3xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-3">
                <h2 className="text-base font-bold">Your food order</h2>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="cursor-pointer rounded-full p-2 hover:bg-gray-100">
                  <X size={18} />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
                <FoodOrderCard order={order} showTotal />
              </div>

              <div className="border-t border-gray-200 px-5 py-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
                <button type="button" onClick={() => setOpen(false)} className="w-full cursor-pointer rounded-full bg-gray-900 py-2.5 text-sm font-semibold text-white hover:bg-gray-800">
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
