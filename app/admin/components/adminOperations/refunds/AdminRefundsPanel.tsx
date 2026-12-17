"use client";

import { useState } from "react";
import UnderlineTabs from "../../shared/UnderlineTabs";
import AdminRefundsTable from "./AdminRefundsTable";
import AdminCompletedRefundsTable from "./AdminCompletedRefundsTable";

const TABS = [
    { key: "pending", label: "Waiting for approval" },
    { key: "completed", label: "Completed" },
] as const;

export default function AdminRefundsPanel() {
    const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("pending");

    return (
        <div style={{ display: "grid", gap: 12 }}>
            <UnderlineTabs tabs={TABS} value={tab} onChange={setTab} />
            <div key={tab} className="admin-tab-in">
                {tab === "pending" ? <AdminRefundsTable /> : <AdminCompletedRefundsTable />}
            </div>
        </div>
    );
}
