"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { Booking } from "@/types/Booking";
import type { Payment } from "@/types/Payment";
import TicketModalView from "@/app/profile/bookings/[type]/@modal/(.)ticket/[id]/components/TicketModalView";
import TicketModalSkeleton from "@/app/profile/bookings/[type]/@modal/(.)ticket/[id]/components/skeleton/TicketModalSkeleton";

type TrainTicketModalContentProps = {
  id: string;
  closeHref: string;
};

type TrainShow = {
  name: string;
  imageUrl?: string;
};

export default function TrainTicketModalContent({
  id,
  closeHref,
}: TrainTicketModalContentProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{ booking: Booking; payment: Payment | null } | null>(null);
  const [show, setShow] = useState<TrainShow | null>(null);

  useEffect(() => {
    let active = true;

    const loadTicketData = async () => {
      try {
        setLoading(true);
        setError(null);

        const bookingData = (await apiFetch(`/trains/booking/${id}`)) as {
          booking: Booking;
          payment: Payment | null;
        };

        if (!active) return;

        let trainShow: TrainShow = {
          name: resolveTrainName(bookingData.booking),
        };

        if (bookingData.booking.itemId) {
          const showData = (await apiFetch(`/trains/${bookingData.booking.itemId}`)) as {
            trainName?: string;
            trainNumber?: string;
            imageUrl?: string;
          };

          if (!active) return;

          trainShow = {
            name: showData?.trainName
              ? `${showData.trainName}${showData.trainNumber ? ` #${showData.trainNumber}` : ""}`
              : trainShow.name,
            imageUrl: showData?.imageUrl,
          };
        }

        setData(bookingData);
        setShow(trainShow);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load train ticket");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadTicketData();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <TicketModalSkeleton />;
  }

  if (error || !data || !show) {
    return (
      <div className="mx-auto flex w-full items-center justify-center p-4 sm:max-w-3xl">
        <div className="w-full rounded-2xl border border-gray-200 bg-white p-4 shadow-lg sm:p-5">
          <h3 className="text-base font-semibold text-gray-900">Unable to load train ticket</h3>
          <p className="mt-1.5 text-sm text-gray-600">{error || "Something went wrong."}</p>
        </div>
      </div>
    );
  }

  return (
    <TicketModalView
      id={id}
      booking={data.booking}
      payment={data.payment}
      show={show}
      closeHref={closeHref}
      type="trains"
      displayStatus={getTrainDisplayStatus(data.booking)}
      cancelEndpoint={`/trains/cancel/${id}`}
      cancelMethod="PUT"
    />
  );
}

function resolveTrainName(booking: Booking) {
  if (booking.trainName) {
    return `${booking.trainName}${booking.trainNumber ? ` #${booking.trainNumber}` : ""}`;
  }

  if (booking.trainNumber) {
    return `Train #${booking.trainNumber}`;
  }

  return "Train booking";
}

function getTrainDisplayStatus(booking: Booking) {
  if (booking.status !== "paid") return booking.status;
  return isTrainDeparturePast(booking.date, booking.slot) ? "expired" : booking.status;
}

function isTrainDeparturePast(dateValue?: string, timeValue?: string) {
  const departure = parseTrainDateTime(dateValue, timeValue);
  return departure ? departure.getTime() < Date.now() : false;
}

function parseTrainDateTime(dateValue?: string, timeValue?: string) {
  if (!dateValue || !timeValue || timeValue === "-") return null;

  const dateMatch = String(dateValue).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!dateMatch) return null;

  const time = String(timeValue).trim();
  const timeMatch = time.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!timeMatch) return null;

  let hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2] || 0);
  const meridiem = timeMatch[3]?.toUpperCase();

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;

  return new Date(
    Number(dateMatch[1]),
    Number(dateMatch[2]) - 1,
    Number(dateMatch[3]),
    hours,
    minutes
  );
}
