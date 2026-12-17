"use client";

import { usePathname, useRouter } from "next/navigation";
import MovieSearchModal from "@/components/MovieSearchModal";

export default function ExploreModalPage() {
  const router = useRouter();
  // The slot stays mounted after navigating away, so only show it on /explore.
  const pathname = usePathname();

  return <MovieSearchModal open={pathname === "/explore"} onClose={() => router.back()} />;
}
