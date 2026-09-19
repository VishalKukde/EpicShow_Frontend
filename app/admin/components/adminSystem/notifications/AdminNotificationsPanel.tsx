"use client";

import { useState, useEffect, useCallback } from "react";
import {
    Bell,
    Send,
    Users,
    Smartphone,
    Sparkles,
    CheckCircle2,
    Clock,
    ExternalLink,
    Search,
    Radio,
    AlertOctagon,
    Layers,
    Loader2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";

export type BroadcastCampaign = {
    id: string;
    title: string;
    body: string;
    channel: "Push Notification" | "In-App Popup" | "SMS Alert";
    targetSegment: "All Registered Users" | "Pro Plan Subscribers" | "Movie Enthusiasts" | "Train Travelers";
    deepLink: string;
    sentCount: number;
    readCount?: number;
    openRate: string;
    dispatchedAt: string;
    status: "Delivered" | "Processing" | "Scheduled" | "Draft";
};

export type BroadcastStats = {
    totalSubscribers: number;
    totalCampaigns: number;
    totalMessagesDelivered: number;
    averageOpenRate: string;
    segmentCounts: {
        "All Registered Users": number;
        "Pro Plan Subscribers": number;
        "Movie Enthusiasts": number;
        "Train Travelers": number;
    };
};

function formatDispatchedDate(dateStr?: string): string {
    if (!dateStr) return "-";
    if (dateStr === "Just now") return "Just now";
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString("en-IN", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return dateStr;
    }
}

export default function AdminNotificationsPanel() {
    const [campaigns, setCampaigns] = useState<BroadcastCampaign[]>([]);
    const [stats, setStats] = useState<BroadcastStats | null>(null);
    const [loading, setLoading] = useState(true);

    const [search, setSearch] = useState("");
    const [channelFilter, setChannelFilter] = useState("all");

    // Broadcast Composer Form State
    const [title, setTitle] = useState("🎉 Weekend Special Offer!");
    const [body, setBody] = useState("Book any movie or train ticket today and get 15% instant discount using code EPIC15.");
    const [channel, setChannel] = useState<BroadcastCampaign["channel"]>("Push Notification");
    const [targetSegment, setTargetSegment] = useState<BroadcastCampaign["targetSegment"]>("All Registered Users");
    const [deepLink, setDeepLink] = useState("/movies");

    const [dispatching, setDispatching] = useState(false);
    const [dispatchSuccess, setDispatchSuccess] = useState("");

    // Site-wide Emergency Announcement Banner Switch
    const [emergencyActive, setEmergencyActive] = useState(false);
    const [emergencyText, setEmergencyText] = useState("⚠️ System Alert: Scheduled server maintenance tonight between 2:00 AM - 3:00 AM IST.");

    const loadCampaignsAndStats = useCallback(async () => {
        try {
            const data = await apiFetch<{
                success: boolean;
                campaigns: BroadcastCampaign[];
                stats: BroadcastStats;
            }>("/notifications/broadcasts");

            if (data?.campaigns) {
                setCampaigns(data.campaigns);
            }
            if (data?.stats) {
                setStats(data.stats);
            }
        } catch (err: any) {
            console.error("Failed to load broadcast campaigns:", err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadCampaignsAndStats();
    }, [loadCampaignsAndStats]);

    const filteredCampaigns = campaigns.filter((c) => {
        const q = search.toLowerCase();
        const matchesSearch = c.title.toLowerCase().includes(q) || c.body.toLowerCase().includes(q);
        const matchesChannel = channelFilter === "all" || c.channel.toLowerCase() === channelFilter.toLowerCase();
        return matchesSearch && matchesChannel;
    });

    const totalSubscribersCount = stats?.totalSubscribers ?? campaigns.reduce((acc, c) => Math.max(acc, c.sentCount), 0);
    const totalSent = stats?.totalMessagesDelivered ?? campaigns.reduce((acc, c) => acc + (c.sentCount || 0), 0);

    const handleDispatchSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedTitle = title.trim();
        const trimmedBody = body.trim();
        if (!trimmedTitle || !trimmedBody) return;

        setDispatching(true);
        setDispatchSuccess("");

        try {
            const res = await apiFetch<{
                success: boolean;
                message: string;
                broadcastId?: string;
                jobId?: string;
            }>("/notifications/broadcast", {
                method: "POST",
                body: JSON.stringify({
                    title: trimmedTitle,
                    message: trimmedBody,
                    channel,
                    targetSegment,
                    deepLink,
                }),
            });

            const recipientEstimate = stats?.segmentCounts?.[targetSegment] ?? totalSubscribersCount;

            const newCampaign: BroadcastCampaign = {
                id: res?.broadcastId || `bcast_${Date.now()}`,
                title: trimmedTitle,
                body: trimmedBody,
                channel,
                targetSegment,
                deepLink,
                sentCount: recipientEstimate,
                readCount: 0,
                openRate: "0.0%",
                dispatchedAt: new Date().toISOString(),
                status: "Delivered",
            };

            setCampaigns((prev) => [newCampaign, ...prev]);
            setDispatchSuccess(res?.message || "Successfully queued broadcast for all users!");
            toast.success("Broadcast dispatched to message queue!");

            setTitle("");
            setBody("");

            // Re-fetch after 1.5s to get actual database stats
            setTimeout(() => {
                loadCampaignsAndStats();
            }, 1500);

            setTimeout(() => {
                setDispatchSuccess("");
            }, 5000);
        } catch (err: any) {
            toast.error(err?.message || "Failed to dispatch broadcast");
        } finally {
            setDispatching(false);
        }
    };

    return (
        <div className="space-y-6 pb-16 select-none">
            {/* Top Banner */}
            <div
                style={{
                    background: "var(--admin-surface)",
                    border: "1px solid var(--admin-border)",
                    borderRadius: 20,
                }}
                className="flex flex-wrap items-center justify-between gap-4 p-5 shadow-sm"
            >
                <div className="flex items-center gap-3">
                    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30">
                        <Bell size={26} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 style={{ color: "var(--admin-text)" }} className="text-lg font-black m-0">
                                Push Broadcast & Customer Alerts
                            </h2>
                            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-black text-emerald-500 uppercase tracking-wider">
                                {loading
                                    ? "Loading..."
                                    : totalSubscribersCount >= 1000000
                                    ? `${(totalSubscribersCount / 1000000).toFixed(2)}M Subscribers`
                                    : `${totalSubscribersCount.toLocaleString("en-IN")} Subscribers`}
                            </span>
                        </div>
                        <p style={{ color: "var(--admin-text-secondary)" }} className="mt-0.5 text-xs font-semibold m-0">
                            Compose real-time mobile push notifications, segment audiences, and trigger emergency banners.
                        </p>
                    </div>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div
                    style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)" }}
                    className="rounded-2xl p-4 shadow-sm"
                >
                    <div className="flex items-center justify-between text-slate-400">
                        <span className="text-xs font-bold uppercase tracking-wider">Total Subscribers</span>
                        <Users size={18} className="text-indigo-500" />
                    </div>
                    <p style={{ color: "var(--admin-text)" }} className="mt-2 text-2xl font-black m-0 font-mono">
                        {loading
                            ? "..."
                            : totalSubscribersCount >= 1000000
                            ? `${(totalSubscribersCount / 1000000).toFixed(2)}M`
                            : totalSubscribersCount.toLocaleString("en-IN")}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-emerald-500 m-0">Active registered users</p>
                </div>

                <div
                    style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)" }}
                    className="rounded-2xl p-4 shadow-sm"
                >
                    <div className="flex items-center justify-between text-slate-400">
                        <span className="text-xs font-bold uppercase tracking-wider">Campaigns Sent</span>
                        <Send size={18} className="text-emerald-500" />
                    </div>
                    <p style={{ color: "var(--admin-text)" }} className="mt-2 text-2xl font-black m-0 font-mono">
                        {loading ? "..." : (stats?.totalCampaigns ?? campaigns.length)}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-emerald-500 m-0">
                        {totalSent.toLocaleString("en-IN")} messages delivered
                    </p>
                </div>

                <div
                    style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)" }}
                    className="rounded-2xl p-4 shadow-sm"
                >
                    <div className="flex items-center justify-between text-slate-400">
                        <span className="text-xs font-bold uppercase tracking-wider">Average Open Rate</span>
                        <Sparkles size={18} className="text-amber-500" />
                    </div>
                    <p style={{ color: "var(--admin-text)" }} className="mt-2 text-2xl font-black m-0 font-mono">
                        {loading ? "..." : (stats?.averageOpenRate ?? "0.0%")}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-amber-500 m-0">
                        Across broadcast messages
                    </p>
                </div>

                <div
                    style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)" }}
                    className="rounded-2xl p-4 shadow-sm"
                >
                    <div className="flex items-center justify-between text-slate-400">
                        <span className="text-xs font-bold uppercase tracking-wider">Site Banner Status</span>
                        <AlertOctagon size={18} className={emergencyActive ? "text-rose-500 animate-pulse" : "text-slate-400"} />
                    </div>
                    <p style={{ color: "var(--admin-text)" }} className="mt-2 text-xl font-black m-0">
                        {emergencyActive ? "Active Broadcast" : "Inactive"}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-slate-400 m-0">Global alert header</p>
                </div>
            </div>

            {/* Main Grid: Composer & Mobile Lockscreen Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Campaign Composer */}
                <div
                    style={{
                        background: "var(--admin-surface)",
                        border: "1px solid var(--admin-border)",
                        borderRadius: 20,
                    }}
                    className="lg:col-span-7 p-6 shadow-lg space-y-4"
                >
                    <div className="flex items-center gap-2">
                        <Radio className="text-indigo-500 animate-pulse" size={20} />
                        <h3 style={{ color: "var(--admin-text)" }} className="text-base font-extrabold m-0">
                            Compose & Dispatch New Broadcast
                        </h3>
                    </div>

                    {dispatchSuccess && (
                        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-center text-xs font-black text-emerald-500">
                            <CheckCircle2 size={20} className="mx-auto mb-1" />
                            {dispatchSuccess}
                        </div>
                    )}

                    <form onSubmit={handleDispatchSubmit} className="space-y-4">
                        <div>
                            <label style={{ color: "var(--admin-text)" }} className="text-xs font-bold block mb-1">
                                Notification Headline
                            </label>
                            <input
                                type="text"
                                required
                                maxLength={60}
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. 🎉 Weekend Special Offer!"
                                style={{
                                    background: "var(--admin-surface)",
                                    border: "1px solid var(--admin-border)",
                                    color: "var(--admin-text)",
                                }}
                                className="w-full rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-indigo-500"
                            />
                            <span className="text-[10px] text-slate-400 float-right mt-1">{title.length}/60 chars</span>
                        </div>

                        <div>
                            <label style={{ color: "var(--admin-text)" }} className="text-xs font-bold block mb-1">
                                Message Body Content
                            </label>
                            <textarea
                                rows={3}
                                required
                                maxLength={140}
                                value={body}
                                onChange={(e) => setBody(e.target.value)}
                                placeholder="Write the message text that users will see..."
                                style={{
                                    background: "var(--admin-surface)",
                                    border: "1px solid var(--admin-border)",
                                    color: "var(--admin-text)",
                                }}
                                className="w-full rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-indigo-500 resize-none"
                            />
                            <span className="text-[10px] text-slate-400 float-right mt-1">{body.length}/140 chars</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label style={{ color: "var(--admin-text)" }} className="text-xs font-bold block mb-1">
                                    Delivery Channel
                                </label>
                                <select
                                    value={channel}
                                    onChange={(e) => setChannel(e.target.value as any)}
                                    style={{
                                        background: "var(--admin-surface)",
                                        border: "1px solid var(--admin-border)",
                                        color: "var(--admin-text)",
                                    }}
                                    className="w-full rounded-xl px-3 py-2 text-xs font-bold outline-none cursor-pointer"
                                >
                                    <option value="Push Notification">Mobile Push Notification</option>
                                    <option value="In-App Popup">In-App Banner Popup</option>
                                    <option value="SMS Alert">SMS Text Alert</option>
                                </select>
                            </div>

                            <div>
                                <label style={{ color: "var(--admin-text)" }} className="text-xs font-bold block mb-1">
                                    Target Audience Segment
                                </label>
                                <select
                                    value={targetSegment}
                                    onChange={(e) => setTargetSegment(e.target.value as any)}
                                    style={{
                                        background: "var(--admin-surface)",
                                        border: "1px solid var(--admin-border)",
                                        color: "var(--admin-text)",
                                    }}
                                    className="w-full rounded-xl px-3 py-2 text-xs font-bold outline-none cursor-pointer"
                                >
                                    <option value="All Registered Users">
                                        All Users ({stats?.segmentCounts?.["All Registered Users"] ?? totalSubscribersCount} Users)
                                    </option>
                                    <option value="Movie Enthusiasts">
                                        Movie Enthusiasts ({stats?.segmentCounts?.["Movie Enthusiasts"] ?? totalSubscribersCount} Users)
                                    </option>
                                    <option value="Train Travelers">
                                        Train Travelers ({stats?.segmentCounts?.["Train Travelers"] ?? totalSubscribersCount} Users)
                                    </option>
                                    <option value="Pro Plan Subscribers">
                                        Pro Plan Subscribers ({stats?.segmentCounts?.["Pro Plan Subscribers"] ?? 0} Users)
                                    </option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label style={{ color: "var(--admin-text)" }} className="text-xs font-bold block mb-1">
                                Deep Link Action URL
                            </label>
                            <input
                                type="text"
                                value={deepLink}
                                onChange={(e) => setDeepLink(e.target.value)}
                                placeholder="e.g. /movies or /trains"
                                style={{
                                    background: "var(--admin-surface)",
                                    border: "1px solid var(--admin-border)",
                                    color: "var(--admin-text)",
                                }}
                                className="w-full rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-indigo-500"
                            />
                        </div>

                        <div className="pt-2 flex items-center justify-end">
                            <button
                                type="submit"
                                disabled={dispatching}
                                className="flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-95 disabled:opacity-50"
                            >
                                {dispatching ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                                <span>{dispatching ? "Dispatching Broadcast..." : "Dispatch Broadcast Now"}</span>
                            </button>
                        </div>
                    </form>
                </div>

                {/* Live Mobile Lock Screen Preview */}
                <div
                    style={{
                        background: "var(--admin-surface)",
                        border: "1px solid var(--admin-border)",
                        borderRadius: 20,
                    }}
                    className="lg:col-span-5 p-6 shadow-lg flex flex-col justify-between"
                >
                    <div>
                        <div className="flex items-center gap-2 mb-4">
                            <Smartphone className="text-indigo-500" size={18} />
                            <h3 style={{ color: "var(--admin-text)" }} className="text-base font-extrabold m-0">
                                Live Smartphone Lock Screen Preview
                            </h3>
                        </div>

                        {/* Mock iPhone Card */}
                        <div className="mx-auto w-full max-w-[280px] rounded-[32px] border-4 border-slate-700 bg-slate-950 p-4 shadow-2xl text-white space-y-4">
                            <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                                <span>9:41 AM</span>
                                <span>5G 🔋 100%</span>
                            </div>

                            {/* Notification Banner Badge */}
                            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 shadow-xl backdrop-blur-md space-y-1.5 animate-pulse">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1.5">
                                        <div className="h-4 w-4 rounded-md bg-indigo-600 grid place-items-center text-[9px] font-bold">
                                            E
                                        </div>
                                        <span className="text-[11px] font-black uppercase text-slate-300">EPICSHOW</span>
                                    </div>
                                    <span className="text-[9px] text-slate-400 font-mono">now</span>
                                </div>

                                <p className="text-xs font-black text-white m-0 line-clamp-1">{title || "Headline preview..."}</p>
                                <p className="text-[11px] font-medium text-slate-300 m-0 line-clamp-2 leading-relaxed">
                                    {body || "Message body preview..."}
                                </p>
                            </div>

                            <div className="text-center pt-6">
                                <span className="text-[10px] text-slate-500 font-medium">Swipe up to open app</span>
                                <div className="h-1 w-20 bg-slate-600 rounded-full mx-auto mt-2" />
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 rounded-xl bg-indigo-500/10 p-3 text-center text-[11px] font-semibold text-indigo-400">
                        Targeting: <strong>{targetSegment}</strong> via <strong>{channel}</strong>
                    </div>
                </div>
            </div>

            {/* Emergency Announcement Banner Toggle */}
            <div
                style={{
                    background: "var(--admin-surface)",
                    border: "1px solid var(--admin-border)",
                    borderRadius: 20,
                }}
                className="p-5 shadow-lg space-y-3"
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <AlertOctagon className={emergencyActive ? "text-rose-500" : "text-slate-400"} size={18} />
                        <h3 style={{ color: "var(--admin-text)" }} className="text-base font-extrabold m-0">
                            Site-Wide Emergency Announcement Banner
                        </h3>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            checked={emergencyActive}
                            onChange={(e) => setEmergencyActive(e.target.checked)}
                            className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
                    </label>
                </div>

                <input
                    type="text"
                    value={emergencyText}
                    onChange={(e) => setEmergencyText(e.target.value)}
                    disabled={!emergencyActive}
                    style={{
                        background: "var(--admin-surface)",
                        border: "1px solid var(--admin-border)",
                        color: "var(--admin-text)",
                    }}
                    className="w-full rounded-xl px-3 py-2 text-xs font-semibold outline-none disabled:opacity-40"
                />
            </div>

            {/* Broadcast Campaign History Table */}
            <div
                style={{
                    background: "var(--admin-surface)",
                    border: "1px solid var(--admin-border)",
                    borderRadius: 20,
                }}
                className="shadow-lg overflow-hidden"
            >
                <div
                    style={{ borderBottom: "1px solid var(--admin-border)", background: "var(--admin-soft)" }}
                    className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative flex items-center">
                            <Search size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Search campaigns..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                style={{
                                    background: "var(--admin-surface)",
                                    border: "1px solid var(--admin-border)",
                                    color: "var(--admin-text)",
                                }}
                                className="w-60 rounded-xl py-2 pl-9 pr-3 text-xs font-semibold outline-none focus:border-indigo-500"
                            />
                        </div>

                        <select
                            value={channelFilter}
                            onChange={(e) => setChannelFilter(e.target.value)}
                            style={{
                                background: "var(--admin-surface)",
                                border: "1px solid var(--admin-border)",
                                color: "var(--admin-text)",
                            }}
                            className="rounded-xl px-3 py-2 text-xs font-bold outline-none cursor-pointer"
                        >
                            <option value="all">All Delivery Channels</option>
                            <option value="Push Notification">Push Notification</option>
                            <option value="In-App Popup">In-App Popup</option>
                            <option value="SMS Alert">SMS Alert</option>
                        </select>
                    </div>

                    <span className="text-xs font-bold text-slate-400">
                        Showing <strong>{filteredCampaigns.length}</strong> {filteredCampaigns.length === 1 ? "campaign" : "campaigns"}
                    </span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr
                                style={{
                                    background: "var(--admin-surface)",
                                    borderBottom: "1px solid var(--admin-border)",
                                }}
                                className="text-[11px] font-black uppercase tracking-wider text-slate-400"
                            >
                                <th className="py-3.5 px-4">Campaign Headline</th>
                                <th className="py-3.5 px-4">Channel & Target</th>
                                <th className="py-3.5 px-4">Recipients</th>
                                <th className="py-3.5 px-4">Open Rate</th>
                                <th className="py-3.5 px-4">Dispatched At</th>
                                <th className="py-3.5 px-4">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                            {loading ? (
                                <>
                                    {[1, 2, 3].map((i) => (
                                        <tr key={i} className="animate-pulse">
                                            <td className="py-4 px-4">
                                                <div className="h-3.5 w-40 bg-slate-200 dark:bg-slate-700 rounded mb-1.5" />
                                                <div className="h-2.5 w-56 bg-slate-100 dark:bg-slate-800 rounded" />
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="h-3 w-20 bg-slate-200 dark:bg-slate-700 rounded mb-1" />
                                                <div className="h-2.5 w-24 bg-slate-100 dark:bg-slate-800 rounded" />
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="h-3.5 w-12 bg-slate-200 dark:bg-slate-700 rounded" />
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="h-3.5 w-12 bg-slate-200 dark:bg-slate-700 rounded" />
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="h-3 w-28 bg-slate-200 dark:bg-slate-700 rounded" />
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="h-5 w-20 bg-slate-200 dark:bg-slate-700 rounded-full" />
                                            </td>
                                        </tr>
                                    ))}
                                </>
                            ) : filteredCampaigns.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center">
                                        <Radio className="mx-auto text-slate-400 mb-2 opacity-50" size={32} />
                                        <p style={{ color: "var(--admin-text)" }} className="font-bold text-sm m-0">
                                            No broadcast campaigns found
                                        </p>
                                        <p style={{ color: "var(--admin-text-secondary)" }} className="text-xs mt-1 m-0">
                                            {search || channelFilter !== "all"
                                                ? "Try adjusting your search query or channel filter."
                                                : "Compose and dispatch your first broadcast using the form above."}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                filteredCampaigns.map((c) => (
                                    <tr key={c.id} className="transition hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                                        <td className="py-3.5 px-4 max-w-[260px]">
                                            <span style={{ color: "var(--admin-text)" }} className="font-extrabold block truncate">
                                                {c.title}
                                            </span>
                                            <p style={{ color: "var(--admin-text-secondary)" }} className="text-[11px] font-medium m-0 truncate">
                                                {c.body}
                                            </p>
                                        </td>

                                        <td className="py-3.5 px-4">
                                            <span className="inline-block rounded-md bg-indigo-500/10 px-2 py-0.5 text-[10px] font-black text-indigo-500 uppercase mb-0.5">
                                                {c.channel}
                                            </span>
                                            <p style={{ color: "var(--admin-text-secondary)" }} className="text-[11px] font-semibold m-0">
                                                {c.targetSegment}
                                            </p>
                                        </td>

                                        <td className="py-3.5 px-4 font-mono font-extrabold text-slate-600 dark:text-slate-300">
                                            {c.sentCount.toLocaleString("en-IN")}
                                        </td>

                                        <td className="py-3.5 px-4 font-mono font-black text-emerald-600 dark:text-emerald-400">
                                            {c.openRate}
                                        </td>

                                        <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                                            {formatDispatchedDate(c.dispatchedAt)}
                                        </td>

                                        <td className="py-3.5 px-4">
                                            {c.status === "Delivered" ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[10.5px] font-black text-emerald-500 uppercase">
                                                    <CheckCircle2 size={12} /> Delivered
                                                </span>
                                            ) : c.status === "Processing" ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 text-[10.5px] font-black text-indigo-500 uppercase">
                                                    <Loader2 size={12} className="animate-spin" /> Processing
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 text-[10.5px] font-black text-amber-500 uppercase">
                                                    <Clock size={12} /> {c.status}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
