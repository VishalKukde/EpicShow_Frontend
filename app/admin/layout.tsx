"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth();
    const router = useRouter();
    const mode = useThemeStore((s) => s.mode);

    if (loading) {
        return (
            <div
                className={`min-h-screen flex items-center justify-center select-none ${mode === "dark" ? "bg-zinc-950 text-zinc-100" : "bg-slate-50 text-slate-900"
                    }`}
            >
                <div className="flex items-center gap-3 px-6 py-4">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
                    <span className="text-sm font-extrabold tracking-wide">Verifying Access Permissions...</span>
                </div>
            </div>
        );
    }

    const isNotAdmin = !user || user.role !== "admin";

    if (isNotAdmin) {
        const dark = mode === "dark";
        return (
            <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 select-none ${dark ? "bg-zinc-950 text-zinc-100" : "bg-slate-50 text-slate-900"}`}>
                <div className={`w-full max-w-sm rounded-2xl border p-8 text-center ${dark ? "border-zinc-800 bg-zinc-900" : "border-slate-200 bg-white"}`}>
                    <ShieldAlert className={`mx-auto h-8 w-8 ${dark ? "text-zinc-400" : "text-slate-400"}`} strokeWidth={1.5} />
                    <h1 className="mt-4 text-lg font-semibold tracking-tight">Access denied</h1>
                    <p className={`mt-1.5 text-sm leading-relaxed ${dark ? "text-zinc-400" : "text-slate-500"}`}>
                        You don&apos;t have permission to view the admin dashboard.
                    </p>
                    <button
                        onClick={() => router.push("/")}
                        className={`mt-6 w-full cursor-pointer rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${dark ? "bg-zinc-100 text-zinc-900 hover:bg-white" : "bg-slate-900 text-white hover:bg-slate-800"}`}
                    >
                        Back to home
                    </button>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
