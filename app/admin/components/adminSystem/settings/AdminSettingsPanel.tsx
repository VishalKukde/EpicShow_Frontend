"use client";

import { useState } from "react";
import { Crown, Settings, ToggleRight, Users } from "lucide-react";
import AdminSectionAvailabilityCard from "./AdminSectionAvailabilityCard";
import AdminUserControlsCard from "./AdminUserControlsCard";
import AdminMembershipPerksCard from "./AdminMembershipPerksCard";

type Tab = "sections" | "users" | "perks";

const TABS: { key: Tab; label: string; icon: typeof ToggleRight; hint: string }[] = [
    {
        key: "sections",
        label: "Sections",
        icon: ToggleRight,
        hint: "Open or close booking per vertical",
    },
    {
        key: "users",
        label: "User Controls",
        icon: Users,
        hint: "Limits, announcements and sign-ups",
    },
    {
        key: "perks",
        label: "Membership & Perks",
        icon: Crown,
        hint: "Seat holds and loyalty rewards",
    },
];

export default function AdminSettingsPanel() {
    const [activeTab, setActiveTab] = useState<Tab>("sections");
    const active = TABS.find((tab) => tab.key === activeTab) ?? TABS[0];

    return (
        <div className="space-y-4 pb-16 select-none">
            {/* Header */}
            <div
                style={{
                    background: "var(--admin-surface)",
                    border: "1px solid var(--admin-border)",
                    borderRadius: 20,
                }}
                className="flex flex-wrap items-center gap-3 p-5"
            >
                <span
                    style={{ background: "var(--admin-soft)", color: "var(--admin-text-secondary)" }}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                >
                    <Settings size={20} />
                </span>
                <div className="min-w-0">
                    <h2 style={{ color: "var(--admin-text)" }} className="m-0 text-base font-black">
                        Portal Settings
                    </h2>
                    <p
                        style={{ color: "var(--admin-text-secondary)" }}
                        className="m-0 mt-0.5 text-xs font-semibold"
                    >
                        Controls that take effect for users straight away — nothing here needs a deploy.
                    </p>
                </div>
            </div>

            {/* Tabs */}
            <div
                style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", borderRadius: 16 }}
                className="flex flex-wrap items-center gap-1.5 p-1.5"
            >
                {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.key;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${isActive
                                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                                : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                                }`}
                        >
                            <Icon size={15} />
                            <span>{tab.label}</span>
                        </button>
                    );
                })}

                <span
                    style={{ color: "var(--admin-text-muted)" }}
                    className="ml-auto hidden pr-3 text-[11px] font-bold sm:block"
                >
                    {active.hint}
                </span>
            </div>

            {activeTab === "sections" && <AdminSectionAvailabilityCard />}
            {activeTab === "users" && <AdminUserControlsCard />}
            {activeTab === "perks" && <AdminMembershipPerksCard />}
        </div>
    );
}
