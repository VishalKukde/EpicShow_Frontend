"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, PackageCheck, UtensilsCrossed, XCircle } from "lucide-react";
import { getFoodSocket } from "@/lib/foodSocket";
import type { FoodOrder, FoodOrderStatus } from "@/types/Food";

const STATUS: Record<FoodOrderStatus, { label: string; color: string; Icon: typeof Clock; hint: string }> = {
  pending: { label: "Preparing", color: "#d97706", Icon: Clock, hint: "We'll notify you when it's ready." },
  ready: { label: "Ready to collect", color: "#16a34a", Icon: PackageCheck, hint: "Show your booking QR at the counter." },
  completed: { label: "Collected", color: "#64748b", Icon: CheckCircle2, hint: "Enjoy the show!" },
  cancelled: { label: "Cancelled", color: "#dc2626", Icon: XCircle, hint: "This food order was cancelled." },
};

/** The customer's food order for a booking, kept live over the socket. */
export default function FoodOrderCard({ order: initial, className = "", showTotal = false }: { order: FoodOrder; className?: string; showTotal?: boolean }) {
  const [status, setStatus] = useState<FoodOrderStatus>(initial.status);

  useEffect(() => {
    const onStatus = (payload: { id?: string; status?: FoodOrderStatus }) => {
      if (payload?.id === initial.id && payload.status) setStatus(payload.status);
    };
    const socket = getFoodSocket();
    socket.on("food:status", onStatus);
    return () => {
      socket.off("food:status", onStatus);
    };
  }, [initial.id]);

  const meta = STATUS[status] ?? STATUS.pending;

  return (
    <section className={className} aria-label="Food order">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <UtensilsCrossed size={16} />
          Food order {initial.orderNo}
        </span>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold"
          style={{ color: meta.color, background: `${meta.color}1f` }}
          role="status"
        >
          <meta.Icon size={13} />
          {meta.label}
        </span>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {initial.items.map((line) => (
          <li key={line.foodItemId} className="flex justify-between gap-3">
            <span className="truncate">
              {line.name} × {line.qty}
            </span>
            <span className="opacity-70">₹{(line.price * line.qty).toFixed(2)}</span>
          </li>
        ))}
      </ul>
      {showTotal && (
        <div className="mt-3 flex justify-between border-t border-current/15 pt-2 text-sm font-bold">
          <span>Total</span>
          <span>₹{initial.totalAmount.toFixed(2)}</span>
        </div>
      )}
      <p className="mt-2 text-xs opacity-65">{meta.hint}</p>
    </section>
  );
}
