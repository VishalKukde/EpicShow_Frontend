"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

/** New visitors go to sign-up with the code; members go to their own invite page. */
export default function InviteRedirect({ code }: { code: string }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (user) router.replace("/profile/share");
    else router.replace(code ? `/register?code=${code}` : "/register");
  }, [code, loading, user, router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-gray-300 border-t-indigo-600 rounded-full" />
    </div>
  );
}
