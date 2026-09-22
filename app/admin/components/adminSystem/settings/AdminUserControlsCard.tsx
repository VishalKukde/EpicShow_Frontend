"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Megaphone, Save, Ticket, UserPlus } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
    DEFAULT_PLATFORM_SETTINGS,
    usePlatformStore,
    type AnnouncementTone,
    type PlatformSettings,
} from "@/store/platformStore";
import {
    FieldAction,
    SettingCard,
    Toggle,
    settingInputStyle,
    settingLabelClass,
} from "./settingsUi";

const TONES: { value: AnnouncementTone; label: string }[] = [
    { value: "info", label: "Info" },
    { value: "warning", label: "Warning" },
    { value: "success", label: "Success" },
];

const ANNOUNCEMENT_MAX = 300;

const inputStyle = settingInputStyle;

// The announcement textarea needs its own height, so it overrides the shared one.
const textareaStyle: React.CSSProperties = {
    ...settingInputStyle,
    height: "auto",
    padding: "10px 12px",
    resize: "vertical",
};

/** Platform-wide controls an admin applies to every user. */
export default function AdminUserControlsCard() {
    const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
    const [loading, setLoading] = useState(true);
    const [savingKey, setSavingKey] = useState<string | null>(null);
    const applyToStore = usePlatformStore((s) => s.setSettings);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            const data = await apiFetch("/admin/platform-settings");
            if (data?.settings) setSettings(data.settings);
        } catch {
            toast.error("Could not load platform settings.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const save = async (patch: Partial<PlatformSettings>, key: string, successMessage: string) => {
        setSavingKey(key);
        try {
            const data = await apiFetch("/admin/platform-settings", {
                method: "PATCH",
                body: JSON.stringify(patch),
            });
            if (data?.settings) {
                setSettings(data.settings);
                // Keep this admin session's own storefront view in step.
                applyToStore(data.settings);
            }
            toast.success(successMessage);
        } catch {
            toast.error("Could not save that change.");
            void load();
        } finally {
            setSavingKey(null);
        }
    };

    if (loading) {
        return (
            <div
                style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", borderRadius: 20 }}
                className="grid place-items-center p-10"
            >
                <Loader2 size={22} className="animate-spin text-indigo-500" />
            </div>
        );
    }

    const limitsDirty =
        settings.ticketLimits.free < 1 || settings.ticketLimits.pro < 1;

    return (
        <div className="grid gap-4">
            {/* ── Seats per booking ── */}
            <SettingCard
                icon={<Ticket size={17} />}
                title="Seats per booking"
                description="How many seats a member of each tier can hold in one booking. Applies to movies, sports and trains."
            >
                <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
                    {(["free", "pro"] as const).map((tier) => (
                        <label key={tier} className="block">
                            <span
                                style={{ color: "var(--admin-text-secondary)" }}
                                className={settingLabelClass}
                            >
                                {tier === "free" ? "Free members" : "Pro members"}
                            </span>
                            <input
                                type="number"
                                min={1}
                                max={20}
                                value={settings.ticketLimits[tier]}
                                onChange={(e) =>
                                    setSettings((prev) => ({
                                        ...prev,
                                        ticketLimits: { ...prev.ticketLimits, [tier]: Number(e.target.value) },
                                    }))
                                }
                                style={inputStyle}
                            />
                        </label>
                    ))}

                    <FieldAction>
                        <button
                            type="button"
                            disabled={savingKey === "limits" || limitsDirty}
                            onClick={() => save({ ticketLimits: settings.ticketLimits }, "limits", "Seat limits updated.")}
                            className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-extrabold text-white shadow-md transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {savingKey === "limits" ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                            <span>Save</span>
                        </button>
                    </FieldAction>
                </div>

                {limitsDirty && (
                    <p className="m-0 mt-2 text-[11px] font-bold text-rose-500">Each limit must be at least 1.</p>
                )}
            </SettingCard>

            {/* ── Announcement ── */}
            <SettingCard
                icon={<Megaphone size={17} />}
                title="Announcement banner"
                description="Shown at the top of the storefront for every visitor until they dismiss it."
                action={
                    <Toggle
                        checked={settings.announcement.enabled}
                        busy={savingKey === "announcement-toggle"}
                        onChange={(next) =>
                            save(
                                { announcement: { ...settings.announcement, enabled: next } },
                                "announcement-toggle",
                                next ? "Announcement is live." : "Announcement hidden."
                            )
                        }
                    />
                }
            >
                <textarea
                    rows={2}
                    maxLength={ANNOUNCEMENT_MAX}
                    value={settings.announcement.message}
                    placeholder="e.g. Scheduled maintenance on Sunday 2-4 AM IST. Bookings may be briefly unavailable."
                    onChange={(e) =>
                        setSettings((prev) => ({
                            ...prev,
                            announcement: { ...prev.announcement, message: e.target.value },
                        }))
                    }
                    style={textareaStyle}
                />

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        {TONES.map((tone) => (
                            <button
                                key={tone.value}
                                type="button"
                                onClick={() =>
                                    setSettings((prev) => ({
                                        ...prev,
                                        announcement: { ...prev.announcement, tone: tone.value },
                                    }))
                                }
                                className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-extrabold transition ${settings.announcement.tone === tone.value
                                    ? "border-indigo-600 bg-indigo-600 text-white"
                                    : "border-slate-200 text-slate-500 hover:text-slate-800 dark:border-slate-700 dark:hover:text-slate-200"
                                    }`}
                            >
                                {tone.label}
                            </button>
                        ))}
                        <span style={{ color: "var(--admin-text-muted)" }} className="ml-1 text-[11px] font-bold">
                            {settings.announcement.message.length}/{ANNOUNCEMENT_MAX}
                        </span>
                    </div>

                    <button
                        type="button"
                        disabled={savingKey === "announcement"}
                        onClick={() =>
                            save({ announcement: settings.announcement }, "announcement", "Announcement saved.")
                        }
                        className="flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-indigo-700 active:scale-95 disabled:opacity-50"
                    >
                        {savingKey === "announcement" ? (
                            <Loader2 size={14} className="animate-spin" />
                        ) : (
                            <Save size={14} />
                        )}
                        <span>Save message</span>
                    </button>
                </div>
            </SettingCard>

            {/* ── Registration ── */}
            <SettingCard
                icon={<UserPlus size={17} />}
                title="New user registration"
                description="Turn sign-ups off to stop new accounts being created. Existing users can still log in and book."
                action={
                    <Toggle
                        checked={settings.registrationEnabled}
                        busy={savingKey === "registration"}
                        onChange={(next) =>
                            save(
                                { registrationEnabled: next },
                                "registration",
                                next ? "Registration is open." : "Registration is closed."
                            )
                        }
                    />
                }
            >
                <p
                    style={{ color: "var(--admin-text-secondary)" }}
                    className="m-0 text-xs font-semibold"
                >
                    {settings.registrationEnabled
                        ? "Anyone can create an account."
                        : "Sign-up requests are rejected with a temporary-closure message."}
                </p>
            </SettingCard>
        </div>
    );
}
