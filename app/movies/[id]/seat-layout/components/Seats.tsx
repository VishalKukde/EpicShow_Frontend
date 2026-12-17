import { Fragment } from 'react';
import styles from './seats.module.css';
import { Seat,SeatRow } from '@/types/Seat';
import type { MovieSeatPreference } from '@/types/Auth';
import { X } from "lucide-react";

type SeatsProps = {
  seats: SeatRow[];   // ✅ NOT Seat[][]
  scale: number;
  recommendedSeatZone?: MovieSeatPreference;
  toggleSeat: (rowIndex: number, seatIndex: number) => void;
  setHoverSeat: (seat: Seat | null) => void;
  setMousePos: (pos: { x: number; y: number }) => void;
};

const ZONES: MovieSeatPreference[] = ["front", "middle", "back"];

const Seats = ({
  seats,
  recommendedSeatZone,
  toggleSeat,
  setHoverSeat,
  setMousePos,
}: SeatsProps) => {
  const columns =
    seats[0]?.columns ??
    Math.max(0, ...seats.flatMap((row) => row.seats.map((seat) => (seat.col ?? 0) + 1)));
  const aisles = new Set(seats[0]?.aisles ?? []);
  // Front, middle and back are thirds of however many rows the hall has.
  function isRecommendedRow(rowIndex: number) {
    if (!recommendedSeatZone) return false;
    return ZONES[Math.min(2, Math.floor((rowIndex * 3) / seats.length))] === recommendedSeatZone;
  }
  const getRowPrice = (row: SeatRow) => {
    const prices = row.seats.map((seat) => seat.price);
    if (!prices.length) return "";
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? `₹${min}` : `₹${min} – ₹${max}`;
  };
  const statusClass = (seat: Seat, recommended: boolean) => {
    if (seat.status === "sold") return styles.sold;
    if (seat.status === "locked") return styles.locked;
    if (seat.status === "selected") return styles.selected;
    return recommended ? styles.recommended : "";
  };

  return (
    <div className="w-full overflow-x-auto seat-scroll" style={{ WebkitOverflowScrolling: "touch" }}>
      <div className={`${styles.rows} mx-auto w-max px-2 py-1`}>
        {seats.map((rowData, rowIndex) => {
          const price = getRowPrice(rowData);
          const startsTier = rowIndex === 0 || price !== getRowPrice(seats[rowIndex - 1]);
          const recommendedRow = isRecommendedRow(rowIndex);
          const indexByCol = new Map(rowData.seats.map((seat, index) => [seat.col ?? index, index]));
          const label = `${styles.rowLabel} ${recommendedRow ? styles.recommendedLabel : ""}`;

          return (
            <Fragment key={rowData.row}>
              {startsTier && <div className={styles.tier}>{price}</div>}
              <div className={styles.row}>
                <span className={label}>{rowData.row}</span>

                <div className={styles.seatsInRow}>
                  {Array.from({ length: columns }, (_, col) => {
                    const aisle = aisles.has(col) ? styles.aisle : "";
                    const seatIndex = indexByCol.get(col);
                    if (seatIndex === undefined) {
                      return <div key={`gap-${col}`} className={`${styles.spacer} ${aisle}`} />;
                    }
                    const seat = rowData.seats[seatIndex];

                    return (
                      <button
                        key={seat.id}
                        type="button"
                        aria-label={`Seat ${rowData.row}${seat.number}, ₹${seat.price}, ${seat.status}`}
                        aria-pressed={seat.status === "selected"}
                        onClick={() => toggleSeat(rowIndex, seatIndex)}
                        onMouseEnter={() => setHoverSeat(seat)}
                        onMouseLeave={() => setHoverSeat(null)}
                        onMouseMove={(e) => setMousePos({ x: e.clientX + 12, y: e.clientY + 12 })}
                        disabled={seat.status === "sold" || seat.status === "locked"}
                        className={`${styles.seat} ${statusClass(seat, recommendedRow)} ${aisle}`}
                      >
                        {seat.status === "sold" ? <X className="h-3 w-3 stroke-[3]" /> : seat.number}
                      </button>
                    );
                  })}
                </div>

                <span className={`${label} hidden sm:block`}>{rowData.row}</span>
              </div>
            </Fragment>
          );
        })}
      </div>
    </div>
  )
}

export default Seats
