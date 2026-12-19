"use client";

import { useEffect,useState,useCallback } from "react";
import { Laptop,Smartphone,Tablet,Globe,RefreshCw,LogOut,CheckCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

export type SessionItemBackend = {
  id: string;
  sessionId: string;
  device: string;
  browser: string;
  os: string;
  deviceType: "desktop" | "mobile" | "tablet";
  ipAddress: string;
  location: string;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
};

type ActiveSessionsCardProps = {
  dark: boolean;
};

function formatLastSeen(dateString?: string, isCurrent?: boolean) {
  if (isCurrent) return "Active now";
  if (!dateString) return "Recently";
  const date = new Date(dateString);
  const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMinutes < 2) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes} mins ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} ${diffDays === 1 ? "day" : "days"} ago`;
  return date.toLocaleDateString();
}

function getDeviceIcon(deviceType?: string) {
  if (deviceType === "mobile") return Smartphone;
  if (deviceType === "tablet") return Tablet;
  return Laptop;
}

export default function ActiveSessionsCard({ dark }: ActiveSessionsCardProps) {
  const [sessions, setSessions] = useState<SessionItemBackend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch("/auth/sessions", { notifyOnError: false });
      setSessions(data.sessions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load active sessions");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleRevokeSession = async (session: SessionItemBackend) => {
    setRevokingId(session.sessionId || session.id);
    try {
      const res = await apiFetch(`/auth/sessions/${session.sessionId || session.id}`, {
        method: "DELETE",
      });

      if (session.isCurrent || res?.isCurrent) {
        window.location.href = "/login";
        return;
      }

      setSessions((prev) => prev.filter((s) => (s.sessionId || s.id) !== (session.sessionId || session.id)));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to revoke session");
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAllOther = async () => {
    if (!confirm("Are you sure you want to log out all other devices?")) return;
    setRevokingAll(true);
    try {
      await apiFetch("/auth/sessions/other", {
        method: "DELETE",
      });
      setSessions((prev) => prev.filter((s) => s.isCurrent));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to log out other devices");
    } finally {
      setRevokingAll(false);
    }
  };

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";
  const bone = dark ? "bg-white/8" : "bg-slate-200";

  return (
    <section
      className={`rounded-3xl border p-5 ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className={`text-base font-semibold tracking-tight ${strong}`}>
              Active Devices & Sessions
            </h2>
            <button
              onClick={fetchSessions}
              disabled={loading}
              title="Refresh sessions list"
              className={`cursor-pointer rounded-full p-1.5 transition ${dark ? "text-zinc-400 hover:bg-white/8" : "text-slate-400 hover:bg-slate-100"}`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
          <p className={`mt-0.5 text-xs ${muted}`}>
            Manage multi-device logins and revoke access from devices you no longer recognize.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRevokeAllOther}
          disabled={revokingAll || otherSessionsCount === 0}
          className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${dark ? "bg-rose-500/15 text-rose-300 hover:bg-rose-500/25" : "bg-rose-50 text-rose-700 hover:bg-rose-100"}`}
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{revokingAll ? "Revoking..." : "Log out all other devices"}</span>
        </button>
      </div>

      {error && (
        <div className={`mb-3 rounded-xl px-3 py-2 text-xs font-medium ${dark ? "bg-rose-500/15 text-rose-300" : "bg-rose-50 text-rose-700"}`}>
          {error}
        </div>
      )}

      {loading ? (
        <div className={`divide-y ${dark ? "divide-white/8" : "divide-slate-100"}`}>
          {[1, 2].map((i) => (
            <div key={i} className="flex animate-pulse items-center gap-3 py-3">
              <div className={`h-10 w-10 shrink-0 rounded-xl ${bone}`} />
              <div className="flex-1 space-y-2">
                <div className={`h-3 w-36 rounded ${bone}`} />
                <div className={`h-2.5 w-52 max-w-full rounded ${bone}`} />
              </div>
              <div className={`h-7 w-16 rounded-full ${bone}`} />
            </div>
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className={`py-10 text-center text-xs font-medium ${muted}`}>
          No active session records found.
        </div>
      ) : (
        <div className={`divide-y ${dark ? "divide-white/8" : "divide-slate-100"}`}>
          {sessions.map((session) => {
            const Icon = getDeviceIcon(session.deviceType);
            const isRevoking = revokingId === (session.sessionId || session.id);

            return (
              <article
                key={session.sessionId || session.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${session.isCurrent
                        ? dark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-50 text-emerald-700"
                        : dark ? "bg-white/8 text-zinc-300" : "bg-slate-100 text-slate-600"
                      }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`truncate text-sm font-semibold ${strong}`}>{session.device}</p>
                      {session.isCurrent && (
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${dark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-50 text-emerald-700"}`}>
                          <CheckCircle2 className="h-3 w-3" /> Current Device
                        </span>
                      )}
                    </div>

                    <div className={`mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs ${muted}`}>
                      <span className="flex items-center gap-1">
                        <Globe className="h-3 w-3" />
                        {session.ipAddress}
                      </span>
                      <span>•</span>
                      <span>{session.location}</span>
                      <span>•</span>
                      <span className={session.isCurrent ? (dark ? "text-emerald-300" : "text-emerald-700") : ""}>
                        {formatLastSeen(session.lastActiveAt, session.isCurrent)}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRevokeSession(session)}
                  disabled={isRevoking}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${dark ? "bg-white/8 text-rose-300 hover:bg-rose-500/15" : "bg-slate-100 text-rose-700 hover:bg-rose-50"}`}
                >
                  {isRevoking ? "Revoking..." : session.isCurrent ? "Log out" : "Revoke"}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
