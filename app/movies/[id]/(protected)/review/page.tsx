"use client";

import CheckoutNavbar from "@/components/checkout/CheckoutNavbar";
import CouponModal from "@/components/CouponModal";
import Image from "next/image";
import ReviewSeatTimer from "@/app/components/ReviewSeatTimer";
import { useSeatLayout } from "@/hooks/useSeatLayout";
import { unlockAllSeatsForCurrentShow } from "@/hooks/useSeatActions";
import luxStyles from "../../components/cinemas.module.css";
import styles from "./review.module.css";

import { useAuth } from "@/context/AuthContext";
// import { useSeatSession } from "@/hooks/useSeatSession";
import { apiFetch } from "@/lib/api";
import { useBookingStore } from "@/store/bookingStore";
import { usePaymentStore } from "@/store/paymentStore";
import { useVoiceReviewControls } from "@/hooks/useVoiceReviewControls";
import { AnimatePresence } from "framer-motion";
import { ArrowRight, BadgePercent, Crown, Minus, Plus, ShieldCheck, UtensilsCrossed } from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { useState } from "react";
import { SectionBookingGuard } from "@/components/section/SectionBookingGate";
import FoodModal from "@/components/food/FoodModal";

const MIN_REWARD_POINTS_TO_ELIGIBLE = 150;
const REWARD_REDEEM_POINTS = 100;
const REWARD_REDEEM_DISCOUNT = 100;

const TicketReview = () => {
  const { user } = useAuth();
  const router = useRouter();
  const [showCoupon, setShowCoupon] = useState(false);
  const [showFood, setShowFood] = useState(false);
  // const [loading, setLoading] = useState(false);

  const {
    item,
    seats,
    totalPrice,
    venueId,
    venue,
    date,
    slot,
    appliedCoupon,
    redeemReward,
    food,
    foodAvailable,
    setFood,
    applyCoupon,
    removeCoupon,
    setRedeemReward,
  } = useBookingStore();

  const discount = appliedCoupon?.off || 0;
  const rewardDiscount = redeemReward ? REWARD_REDEEM_DISCOUNT : 0;
  // Coupons and rewards discount the tickets only; food is added on top.
  const foodTotal = food.reduce((sum, line) => sum + line.price * line.qty, 0);
  const foodCount = food.reduce((sum, line) => sum + line.qty, 0);
  const total = Math.max(totalPrice - discount - rewardDiscount, 0) + foodTotal;

  const changeFoodQty = (itemId: string, delta: number) => {
    setFood(
      food
        .map((line) => (line.itemId === itemId ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0)
    );
  };
  const userRewardPoints = Number(user?.rewardPoints ?? 0);
  const canRedeemReward = userRewardPoints >= MIN_REWARD_POINTS_TO_ELIGIBLE;

  const setPaymentData = usePaymentStore(state => state.setPaymentData);
  const setLoading = usePaymentStore(state => state.setLoading);
  const loading = usePaymentStore(state => state.loading);
  const error = usePaymentStore(state => state.error);
  const setError = usePaymentStore(state => state.setError);
  // const sessionId = useSeatSession();


  const { setSeats } = useSeatLayout({
    type: "movie",
    venueId,
    item: item?._id ? { _id: item._id } : null,
    date,
    slot,
  });

  const handleChangeShow = () => {
    unlockAllSeatsForCurrentShow(setSeats, user?.id);
    router.replace(`/movies/${item?._id}`);
  };

  const showDate = date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
    : "-";

  const handleProceedToPay = async () => {
    try {
      setLoading(true);
      if (!user?.id) {
        throw new Error("Session expired. Please login again.");
      }

      const selectedSeatIds = seats.map(s => s.id);

      const data = await apiFetch("/payment/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieId: item?._id,
          cinemaId: venueId,
          showDate: date,
          showSlot: slot,
          seatIds: selectedSeatIds,
          coupon: appliedCoupon || null,
          redeemReward,
          food: food.map((line) => ({ itemId: line.itemId, qty: line.qty })),
          userId: user?.id
        })
      });

      // ✅ Store backend verified result
      setPaymentData(data.finalAmount, data.verifiedSeats, Number(data.foodAmount ?? 0));

      // 👉 go to payment page
      router.push(`/movies/${item?._id}/payment`)

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Payment validation failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useVoiceReviewControls(handleProceedToPay);

  const handleToggleRewardRedemption = () => {
    setError(null);

    if (redeemReward) {
      setRedeemReward(false);
      return;
    }

    if (appliedCoupon) {
      setError("Coupon and reward redemption cannot be used together.");
      return;
    }

    if (!canRedeemReward) {
      setError("At least 150 reward points are required to redeem.");
      return;
    }

    setRedeemReward(true);
  };


  return (
    <div className={`${luxStyles.lux} min-h-screen select-none bg-background px-4 pb-10 pt-22`}>
      <CheckoutNavbar
        backUrl={`/movies/${item?._id}/seat-layout`}
        title="Review Booking"
        badgeText="Secure Booking Summary"
      />

      <main className={styles.layout}>
        <div className="space-y-3">
          {/* Ticket */}
          <section className={styles.card}>
            <div className="flex items-start gap-4">
              <div className={styles.poster}>
                <Image src={item?.imageUrl || "/dummy.webp"} alt={item?.name || "Movie"} fill sizes="72px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-xl font-bold">{item?.name || "Movie Ticket"}</h1>
                <p className={`truncate text-xs ${luxStyles.muted}`}>
                  {[item?.language, Array.isArray(item?.genre) ? item.genre.join(", ") : item?.genre].filter(Boolean).join(" · ")}
                </p>
                <p className="mt-2 truncate text-sm font-semibold">{venue || "Cinema"}</p>
                <p className={`text-sm ${luxStyles.muted}`}>
                  {showDate} · {slot || "-"}
                </p>
              </div>
              <ReviewSeatTimer />
            </div>

            <div className={styles.tear} />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className={styles.label}>
                  {seats.length} {seats.length === 1 ? "seat" : "seats"}
                </span>
                {seats.map((seat) => (
                  <span key={seat.id} className={styles.seat}>
                    {seat.id}
                  </span>
                ))}
              </div>
              <button type="button" onClick={handleChangeShow} className={styles.link}>
                Change date / time
              </button>
            </div>
          </section>

          {/* Food & drinks: hidden when this theatre has no menu */}
          {foodAvailable !== false && (
          <section className={styles.card} aria-label="Food and drinks">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <UtensilsCrossed size={16} /> Food &amp; Drinks
              </span>
              <button type="button" onClick={() => setShowFood(true)} className={styles.link}>
                {food.length ? "Edit" : "Add food"}
              </button>
            </div>
            {food.length === 0 ? (
              <p className={`mt-1 text-xs ${luxStyles.muted}`}>No food added.</p>
            ) : (
              <>
                <ul className="mt-2 space-y-2">
                  {food.map((line) => (
                    <li key={line.itemId} className="flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0 flex-1 truncate">{line.name}</span>
                      <span className="flex items-center gap-2">
                        <button type="button" className={styles.chip} onClick={() => changeFoodQty(line.itemId, -1)} aria-label={`Remove one ${line.name}`}>
                          <Minus size={13} />
                        </button>
                        <span className="w-5 text-center font-bold">{line.qty}</span>
                        <button type="button" className={styles.chip} onClick={() => changeFoodQty(line.itemId, 1)} aria-label={`Add one more ${line.name}`}>
                          <Plus size={13} />
                        </button>
                      </span>
                      <span className="w-16 text-right font-semibold">₹{line.price * line.qty}</span>
                    </li>
                  ))}
                </ul>
                <p className={`mt-3 text-xs ${luxStyles.muted}`}>Collect your food at the counter by showing your booking QR.</p>
              </>
            )}
          </section>
          )}

          {/* Coupon */}
          <button
            type="button"
            onClick={() => {
              if (redeemReward) {
                setError("Remove reward redemption before applying a coupon.");
                return;
              }
              setError(null);
              setShowCoupon(true);
            }}
            className={`${styles.card} ${styles.offer} cursor-pointer`}
          >
            <span className={styles.offerIcon}>
              <BadgePercent size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{appliedCoupon ? "Coupon applied" : "Apply coupon"}</span>
              <span className={`block text-xs ${appliedCoupon ? styles.saving : luxStyles.muted}`}>
                {appliedCoupon
                  ? `${appliedCoupon.code} saved you ₹${appliedCoupon.off.toFixed(2)}`
                  : "Choose from your collected coupons"}
              </span>
            </span>
            <span className={styles.chip}>{appliedCoupon ? "Change" : "Select"}</span>
          </button>

          {/* Reward points */}
          <section className={`${styles.card} ${styles.offer}`}>
            <span className={styles.offerIcon}>
              <Crown size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Epic Reward Points: {userRewardPoints.toFixed(2)}</p>
              <p className={`text-xs ${redeemReward ? styles.saving : luxStyles.muted}`}>
                {redeemReward
                  ? `₹${REWARD_REDEEM_DISCOUNT} discount applied`
                  : canRedeemReward
                    ? `Redeem ${REWARD_REDEEM_POINTS} points for ₹${REWARD_REDEEM_DISCOUNT} off`
                    : `You need at least ${MIN_REWARD_POINTS_TO_ELIGIBLE} points to redeem`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleRewardRedemption}
              aria-pressed={redeemReward}
              className={`${styles.chip} ${redeemReward ? styles.chipOn : ""}`}
            >
              {redeemReward ? "✓ Applied" : "Use points"}
            </button>
          </section>

          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
        </div>

        {/* Price summary */}
        <aside className={`${styles.card} lg:sticky lg:top-24`}>
          <h2 className={styles.label}>Price summary</h2>

          <div className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className={luxStyles.muted}>Tickets ({seats.length})</span>
              <span>₹{totalPrice}</span>
            </div>
            {foodCount > 0 && (
              <div className="flex justify-between">
                <span className={luxStyles.muted}>Food ({foodCount} {foodCount === 1 ? "item" : "items"})</span>
                <span>₹{foodTotal}</span>
              </div>
            )}
            {discount > 0 && (
              <div className={`flex justify-between ${styles.saving}`}>
                <span>Coupon discount</span>
                <span>-₹{discount}</span>
              </div>
            )}
            {redeemReward && (
              <div className={`flex justify-between ${styles.saving}`}>
                <span>Reward discount</span>
                <span>-₹{REWARD_REDEEM_DISCOUNT}</span>
              </div>
            )}
          </div>

          <div className={styles.tear} />

          <div className="flex items-end justify-between">
            <span className="font-semibold">Total payable</span>
            <span className="text-2xl font-bold">₹{total}</span>
          </div>

          <button type="button" className={`${luxStyles.cta} mt-4 w-full disabled:cursor-not-allowed disabled:opacity-50`} onClick={handleProceedToPay} disabled={loading}>
            {loading ? "Preparing payment..." : `Proceed to pay ₹${total}`}
            <ArrowRight size={18} />
          </button>

          <p className={`mt-3 flex items-center justify-center gap-1.5 text-xs ${luxStyles.muted}`}>
            <ShieldCheck size={14} />
            Verified before payment
          </p>
        </aside>
      </main>

      {showFood && (
        <FoodModal
          mode="edit"
          ticketCount={seats.length}
          ticketTotal={Math.max(totalPrice - discount - rewardDiscount, 0)}
          onClose={() => setShowFood(false)}
          onContinue={(lines) => {
            useBookingStore.setState({ food: lines });
            setShowFood(false);
          }}
          onUnavailable={() => setShowFood(false)}
        />
      )}

      {/* 🎟 Coupon Modal */}
      <AnimatePresence>
        {showCoupon && (
          <CouponModal
            appliedCoupon={appliedCoupon}
            onClose={() => setShowCoupon(false)}
            bookingType="movie"
            amount={totalPrice}
            onApply={(coupon) => {
              if (redeemReward) {
                setError("Coupon and reward redemption cannot be used together.");
                return;
              }
              applyCoupon(coupon);
              setShowCoupon(false);
            }}
            onRemove={() => {
              removeCoupon();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
export default function TicketReviewRoute() {
  const params = useParams();
  const id = String(params?.id ?? "");

  return (
    <SectionBookingGuard section="movies" backHref={`/movies/${id}`} backLabel="Back to movie">
      <TicketReview />
    </SectionBookingGuard>
  );
}
