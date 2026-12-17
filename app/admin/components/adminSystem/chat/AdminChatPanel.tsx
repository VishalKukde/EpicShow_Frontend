"use client";

import AssistantChat from "@/app/profile/chat/components/AssistantChat";

/**
 * Support inbox.
 *
 * Reuses the existing AssistantChat component unchanged — it already switches
 * to the admin view on its own (`user.role === "admin"`), listing everyone with
 * an open conversation and loading each thread from `/chat/messages/:userId`.
 *
 * No header here: the chat brings its own, and it manages its own scrolling, so
 * this only has to hand it the full height of the content area.
 */
export default function AdminChatPanel() {
    return (
        <div className="flex min-h-0 flex-1 flex-col p-4">
            <div
                className="admin-lux-card flex min-h-0 flex-1 flex-col overflow-hidden"
                style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)" }}
            >
                <AssistantChat />
            </div>
        </div>
    );
}
