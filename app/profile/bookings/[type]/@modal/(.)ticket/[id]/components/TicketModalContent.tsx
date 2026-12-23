"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import TicketModalSkeleton from "./skeleton/TicketModalSkeleton";
import TicketModalView from "./TicketModalView";
import type { Booking } from "@/types/Booking";
import type { Payment } from "@/types/Payment";
import type { FoodOrder } from "@/types/Food";
import FoodOrderButton from "@/components/food/FoodOrderButton";

type ITicketModalContentProps = {
  id: string;
  type: string;
  closeHref: string;
};

export default function TicketModalContent({
  id,
  type,
  closeHref,
}: ITicketModalContentProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{ booking: Booking; payment: Payment | null; foodOrder?: FoodOrder | null } | null>(null);
  const [show, setShow] = useState<{ name: string; imageUrl?: string } | null>(null);

  useEffect(() => {
    let active = true;

    const loadTicketData = async () => {
      try {
        setLoading(true);
        setError(null);

        const bookingEndpoint =
          type === "sports"
            ? `/sports/booking/${id}`
            : type === "events"
              ? `/events/booking/${id}`
              : type === "gaming" || type === "games"
                ? `/gaming/booking/${id}`
                : `/booking/${id}`;
        const bookingData = (await apiFetch(bookingEndpoint)) as {
          booking: Booking;
          payment: Payment | null;
          foodOrder?: FoodOrder | null;
        };

        if (!active) return;

        const showEndpoint =
          type === "sports"
            ? `/sports/${bookingData.booking.itemId}`
            : type === "gaming" || type === "games"
              ? `/gaming/${bookingData.booking.itemId}`
              : `/${type}/${bookingData.booking.itemId}`;
        const showData = (await apiFetch(showEndpoint)) as {
          name?: string;
          title?: string;
          imageUrl?: string;
          teamA?: string;
          teamB?: string;
        };

        if (!active) return;
        const showName =
          showData?.name ||
          showData?.title ||
          (showData?.teamA && showData?.teamB
            ? `${showData.teamA} vs ${showData.teamB}`
            : "Show");

        setData(bookingData);
        setShow({ name: showName, imageUrl: showData?.imageUrl });
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load ticket");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadTicketData();

    return () => {
      active = false;
    };
  }, [id, type]);

  if (loading) {
    return <TicketModalSkeleton />;
  }

  if (error || !data || !show) {
    return (
      <div className="mx-auto flex w-full items-center justify-center p-4 sm:max-w-3xl">
        <div className="w-full rounded-2xl border border-gray-200 bg-white p-4 shadow-lg sm:p-5">
          <h3 className="text-base font-semibold text-gray-900">Unable to load ticket</h3>
          <p className="mt-1.5 text-sm text-gray-600">{error || "Something went wrong."}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <TicketModalView
        id={id}
        booking={data.booking}
        payment={data.payment}
        show={show}
        closeHref={closeHref}
        type={type}
        footerExtra={type === "movies" && data.foodOrder ? <FoodOrderButton order={data.foodOrder} className="!py-2" /> : undefined}
      />
    </>
  );
}
