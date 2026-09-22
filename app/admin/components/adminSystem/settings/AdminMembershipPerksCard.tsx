"use client";

import { useCallback, useEffect, useState } from "react";
import { Gift, Loader2, Save, Timer } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
    DEFAULT_PLATFORM_SETTINGS,
    usePlatformStore,
    type PlatformSettings,
} from "@/store/platformStore";
import {
    FieldAction,
    SettingCard,
    settingInputStyle as inputStyle,
    settingLabelClass,
} from "./settingsUi";

function Field({
    label,
    hint,
    children,
}: {
    label: string;
    hint?: string;
    children: React.ReactNode;
}) {
    return (
        <label className="block">
            <span style={{ color: "var(--admin-text-secondary)" }} className={settingLabelClass}>
                {label}
            </span>
            {children}
            {hint && (
                <span
                    style={{ color: "var(--admin-text-muted)" }}
                    className="mt-1 block text-[11px] font-semibold"
                >
                    {hint}
                </span>
            )}
        </label>
    );
}

/** Seat-hold length and loyalty rates, per membership tier. */
export default function AdminMembershipPerksCard() {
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
            toast.error("Could not load membership settings.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const save = async (patch: Partial<PlatformSettings>, key: string, message: string) => {
        setSavingKey(key);
        try {
            const data = await apiFetch("/admin/platform-settings", {
                method: "PATCH",
                body: JSON.stringify(patch),
            });
            if (data?.settings) {
                setSettings(data.settings);
                applyToStore(data.settings);
            }
            toast.success(message);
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

    const { seatHoldSeconds, rewards } = settings;
    const holdInvalid = seatHoldSeconds.free < 60 || seatHoldSeconds.pro < 60;
    const rewardsInvalid = rewards.earnRate < 0 || rewards.proMultiplier < 1;

    const perRupee = (rate: number) => `${(rate * 100).toFixed(0)} points per ₹100 spent`;

    return (
        <div className="grid gap-4">
            {/* ── Seat hold ── */}
            <SettingCard
                icon={<Timer size={17} />}
                title="Seat hold duration"
                description="How long selected seats stay reserved while a customer checks out. Too short loses bookings; too long blocks inventory."
            >
                <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
                    {(["free", "pro"] as const).map((tier) => (
                        <Field
                            key={tier}
                            label={tier === "free" ? "Free members" : "Pro members"}
                            hint={`${Math.round(seatHoldSeconds[tier] / 60)} min`}
                        >
                            <input
                                type="number"
                                min={60}
                                max={3600}
                                step={30}
                                value={seatHoldSeconds[tier]}
                                onChange={(e) =>
                                    setSettings((prev) => ({
                                        ...prev,
                                        seatHoldSeconds: {
                                            ...prev.seatHoldSeconds,
                                            [tier]: Number(e.target.value),
                                        },
                                    }))
                                }
                                style={inputStyle}
                            />
                        </Field>
                    ))}

                    <FieldAction>
                    <button
                        type="button"
                        disabled={savingKey === "hold" || holdInvalid}
                        onClick={() => save({ seatHoldSeconds }, "hold", "Seat hold duration updated.")}
                        className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-extrabold text-white shadow-md transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {savingKey === "hold" ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                        <span>Save</span>
                    </button>
                    </FieldAction>
                </div>

                {holdInvalid && (
                    <p className="m-0 mt-2 text-[11px] font-bold text-rose-500">
                        A hold must be at least 60 seconds.
                    </p>
                )}
            </SettingCard>

            {/* ── Rewards ── */}
            <SettingCard
                icon={<Gift size={17} />}
                title="Loyalty rewards"
                description="Points earned on every completed booking. The multiplier is the main tangible Pro benefit."
            >
                <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
                    <Field label="Earn rate (points per ₹1)" hint={perRupee(rewards.earnRate)}>
                        <input
                            type="number"
                            min={0}
                            max={1}
                            step={0.01}
                            value={rewards.earnRate}
                            onChange={(e) =>
                                setSettings((prev) => ({
                                    ...prev,
                                    rewards: { ...prev.rewards, earnRate: Number(e.target.value) },
                                }))
                            }
                            style={inputStyle}
                        />
                    </Field>

                    <Field
                        label="Pro multiplier"
                        hint={`Pro earns ${perRupee(rewards.earnRate * rewards.proMultiplier)}`}
                    >
                        <input
                            type="number"
                            min={1}
                            max={10}
                            step={0.5}
                            value={rewards.proMultiplier}
                            onChange={(e) =>
                                setSettings((prev) => ({
                                    ...prev,
                                    rewards: { ...prev.rewards, proMultiplier: Number(e.target.value) },
                                }))
                            }
                            style={inputStyle}
                        />
                    </Field>

                    <FieldAction>
                    <button
                        type="button"
                        disabled={savingKey === "rewards" || rewardsInvalid}
                        onClick={() => save({ rewards }, "rewards", "Reward rates updated.")}
                        className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-extrabold text-white shadow-md transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {savingKey === "rewards" ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                        <span>Save</span>
                    </button>
                    </FieldAction>
                </div>

                {rewardsInvalid && (
                    <p className="m-0 mt-2 text-[11px] font-bold text-rose-500">
                        Earn rate cannot be negative and the multiplier must be at least 1.
                    </p>
                )}
            </SettingCard>
        </div>
    );
}
