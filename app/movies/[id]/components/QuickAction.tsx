"use client";

import { BrainCircuit, Heart, MessageSquareText, Play } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "@/lib/toast";
import { getYouTubeId } from "@/lib/youtube";
import TrailerDialog from "./TrailerDialog";
import { warmMovieAi } from "./AskAiModal";

type QuickActionProps = {
  movieTitle: string;
  releaseDate?: string;
  movieId: string;
  trailerUrl?: string;
  reviewCount?: number;
  onOpenAskAi?: () => void;
};

const QuickAction = ({
  movieTitle,
  releaseDate,
  movieId,
  trailerUrl,
  reviewCount = 0,
  onOpenAskAi,
}: QuickActionProps) => {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const { user, loading } = useAuth();
  const [trailerOpen, setTrailerOpen] = useState(false);
  const trailerId = getYouTubeId(trailerUrl);

  const fetchWishlistStatus = useEffectEvent(async () => {
    if (loading || !user) {
      setIsWishlisted(false);
      return;
    }

    try {
      const res = await apiFetch("/getwishlist");
      const isPresent = res?.data?.some(
        (movie: { _id: string }) => movie._id === movieId
      );

      setIsWishlisted(isPresent);
    } catch (error) {
      console.error("Wishlist fetch error:", error);
    }
  });

  useEffect(() => {
    void fetchWishlistStatus();
  }, [movieId, user, loading]);

  const toggleWishlist = async (movieId: string) => {
    if (loading) return;

    if (!user) {
      toast.error("Please log in to use wishlist.");
      return;
    }

    const prevState = isWishlisted;
    // 🔥 instant UI update
    setIsWishlisted(!prevState);

    try {
      const res = await apiFetch(`/wishlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movieId }),
      });

      // optional: sync with backend response
      if (res.action === "added") {
        setIsWishlisted(true);
      } else {
        setIsWishlisted(false);
      }
    } catch {
      // rollback if failed
      setIsWishlisted(prevState);
    }
  };

  const scrollToReviews = () => {
    const reviewsSection = document.getElementById("movie-reviews");
    if (reviewsSection) {
      reviewsSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Hovering or touching the button starts writing the summary, so the click shows it at once
  const warmAskAi = () => warmMovieAi(movieTitle, releaseDate);

  const handleAskAiClick = () => {
    onOpenAskAi?.();
  };

  return (
    <>
      {/* ⚡ Quick Actions */}
      <div
        className="flex flex-wrap items-center gap-3">
        {trailerId ? (
          <button
            type="button"
            onClick={() => setTrailerOpen(true)}
            aria-haspopup="dialog"
            className="flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
          >
            <Play size={16} fill="currentColor" />
            <span>Trailer</span>
          </button>
        ) : null}

        <button
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition hover:bg-gray-200 cursor-pointer border border-gray-200 ${isWishlisted
            ? "bg-gray-100 text-red-600"
            : "bg-gray-100 text-gray-700 "
            }`}
          onClick={() => toggleWishlist(movieId)}
        >
          <Heart size={16} fill={isWishlisted ? "red" : "none"} />
          <span>{isWishlisted ? "Remove" : "Wishlist"}</span>
        </button>

        <button
          type="button"
          className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl border border-transparent bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-all duration-300 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
          onClick={handleAskAiClick}
          onPointerEnter={warmAskAi}
          onFocus={warmAskAi}
          onTouchStart={warmAskAi}
          aria-label={`Ask AI about ${movieTitle}${releaseDate ? `, released ${releaseDate}` : ""}`}
          title={`Ask AI about ${movieTitle}`}
        >
          <span className="absolute inset-0 rounded-xl bg-[linear-gradient(135deg,#22d3ee,#a78bfa,#f472b6,#f59e0b)] opacity-80 blur-[1px]" />
          <span className="absolute inset-[1.5px] rounded-[10px] bg-gray-100 group-hover:bg-gray-200" />
          <span className="relative z-10 flex items-center gap-2">
            <BrainCircuit size={16} className="text-violet-600" />
            <span className="inline">Ask AI</span>
          </span>
        </button>

        <button
          type="button"
          onClick={scrollToReviews}
          className="flex cursor-pointer items-center gap-2 rounded-xl bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-200 border border-gray-200"
        >
          <MessageSquareText size={16} />
          <span className="inline">
            Reviews {reviewCount > 0 ? `(${reviewCount})` : ""}
            {/* {reviewCount > 0 ? ` • ${averageRating.toFixed(1)}/5` : ""} */}
          </span>
        </button>
      </div>

      {trailerOpen && trailerId ? (
        <TrailerDialog videoId={trailerId} title={movieTitle} onClose={() => setTrailerOpen(false)} />
      ) : null}
    </>

  )
}

export default QuickAction
