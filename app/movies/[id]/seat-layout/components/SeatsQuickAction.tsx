import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import luxStyles from "../../components/cinemas.module.css";
import styles from "./seats.module.css";
import { useAuth } from "@/context/AuthContext";
import { Seat } from '@/types/Seat';

type SeatsQuickActionProps = {
    selectedSeats: Seat[];
    totalPrice: number;
    goToReviewBooking: () => void
}

const SeatsQuickAction = ({ selectedSeats, totalPrice,goToReviewBooking }: SeatsQuickActionProps) => {
    const barRef = useRef<HTMLDivElement | null>(null);
    const isPro = useAuth()?.user?.membership === "pro";

    useEffect(() => {
        const root = document.documentElement;
        if (selectedSeats.length === 0) {
            root.style.removeProperty("--app-toast-bottom");
            return;
        }

        const updateOffset = () => {
            const height = barRef.current?.getBoundingClientRect().height ?? 0;
            const offsetPx = Math.ceil(height + 12);
            root.style.setProperty(
                "--app-toast-bottom",
                `calc(env(safe-area-inset-bottom) + ${offsetPx}px)`
            );
        };

        updateOffset();
        window.addEventListener("resize", updateOffset);

        return () => {
            window.removeEventListener("resize", updateOffset);
            root.style.removeProperty("--app-toast-bottom");
        };
    }, [selectedSeats.length]);

    return (
        <>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 text-xs font-medium">
                <Legend label="Available" />
                <Legend label="Selected" tone={styles.selected} />
                <Legend label="Locked" tone={styles.locked} />
                <Legend label="Sold" tone={styles.sold} />
                {isPro && <Legend label="Recommended for you" tone={styles.recommended} />}
            </div>

            {selectedSeats.length > 0 && (
                <div ref={barRef} data-bottom-bar className={`${luxStyles.lux} ${luxStyles.bar} fixed bottom-0 left-0 right-0 z-50 px-4 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2`}>
                    <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
                        <div className="min-w-0">
                            <p className="truncate text-base font-semibold">
                                {selectedSeats.map((seat) => seat.id).join(", ")}
                            </p>
                            <p className={`text-sm ${luxStyles.muted}`}>
                                {selectedSeats.length} {selectedSeats.length === 1 ? "seat" : "seats"} · ₹{totalPrice}
                            </p>
                        </div>

                        <button type="button" className={luxStyles.cta} onClick={goToReviewBooking}>
                            Proceed
                            <ArrowRight size={18} />
                        </button>
                    </div>
                </div>
            )}
        </>
    )
}

export default SeatsQuickAction

function Legend({ label, tone = "" }: { label: string; tone?: string }) {
    return (
        <span className="inline-flex items-center gap-1.5">
            <span className={`${styles.legendSwatch} ${tone}`} />
            <span>{label}</span>
        </span>
    );
}
