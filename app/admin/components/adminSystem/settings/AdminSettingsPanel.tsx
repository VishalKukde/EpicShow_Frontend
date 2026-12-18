"use client";

import { useState } from "react";
import UnderlineTabs from "../../shared/UnderlineTabs";
import AdminSectionAvailabilityCard from "./AdminSectionAvailabilityCard";
import AdminUserControlsCard from "./AdminUserControlsCard";
import AdminMembershipPerksCard from "./AdminMembershipPerksCard";
import AdminHeroStyleCard from "./AdminHeroStyleCard";
import AdminMarketplaceCard from "./AdminMarketplaceCard";

type Tab = "sections" | "hero" | "users" | "perks" | "marketplace";

const TABS: { key: Tab; label: string; hint: string }[] = [
    { key: "sections", label: "Sections", hint: "Open or close booking per vertical" },
    { key: "hero", label: "Hero Styles", hint: "Choose the look of each page header" },
    { key: "users", label: "User Controls", hint: "Limits, announcements and sign-ups" },
    { key: "perks", label: "Membership & Perks", hint: "Seat holds and loyalty rewards" },
    { key: "marketplace", label: "Marketplace", hint: "Organizer commission and reapproval rules" },
];

export default function AdminSettingsPanel() {
    const [activeTab, setActiveTab] = useState<Tab>("sections");
    const active = TABS.find((tab) => tab.key === activeTab) ?? TABS[0];

    return (
        <div className="space-y-4 pb-16 select-none">
            <UnderlineTabs tabs={TABS} value={activeTab} onChange={setActiveTab} />
            <p style={{ color: "var(--admin-text-secondary)", margin: "0 0 12px" }} className="text-xs font-semibold">
                {active.hint}. Changes apply to users straight away.
            </p>
            <div key={activeTab} className="admin-tab-in">

            {activeTab === "sections" && <AdminSectionAvailabilityCard />}
            {activeTab === "hero" && <AdminHeroStyleCard />}
            {activeTab === "users" && <AdminUserControlsCard />}
            {activeTab === "perks" && <AdminMembershipPerksCard />}
            {activeTab === "marketplace" && <AdminMarketplaceCard />}
            </div>
        </div>
    );
}
