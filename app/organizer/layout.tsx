"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { ExternalLink, LogOut, Menu, Plus, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { OrganizerProvider, useOrganizer } from "./components/OrganizerContext";
import { ORG_NAV } from "./components/nav";
import { Badge, Notice } from "@/components/marketplace/ui";
import ApplyForm from "./components/ApplyForm";
import { InstallButton } from "@/components/pwa/Pwa";
import { askLogout } from "@/store/logoutStore";
import { useFoodPendingCount } from "./components/FoodPanels";

const SELECT_CSS = `
.org-shell{--org-pad:20px}@media(max-width:640px){.org-shell{--org-pad:12px}.org-shell img,.org-shell video{max-width:100%}}
.org-shell select{appearance:none;-webkit-appearance:none;cursor:pointer;font-size:12.5px;font-weight:700;line-height:1.2;height:38px;padding:0 34px 0 12px;border-radius:12px;border:1px solid var(--admin-border);color:var(--admin-text);transition:border-color .15s,box-shadow .15s,background-color .15s;background-color:var(--admin-surface);background-repeat:no-repeat;background-position:right 12px center;background-size:14px;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2394a3b8%27 stroke-width=%272.5%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E")}
.org-shell select:hover{border-color:var(--admin-primary-border)}
.org-shell select:focus{outline:none;border-color:var(--admin-primary);box-shadow:0 0 0 3px var(--admin-primary-soft)}
.org-shell select:disabled{opacity:.55;cursor:not-allowed}
.org-shell select option{background:var(--admin-surface);color:var(--admin-text)}
`;

function Shell({ children }: { children: React.ReactNode }) {
  const { active, memberships, can, selectOrg } = useOrganizer();
  const pathname = usePathname();
  // The drawer belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const foodPending = useFoodPendingCount();
  const setOpen = (value: boolean | ((v: boolean) => boolean)) => setOpenOn((current) => ((typeof value === "function" ? value(current === pathname) : value) ? pathname : null));

  if (!active) return <ApplyForm />;

  const org = active.organization;
  const here = pathname.replace(/^\/organizer\/?/, "").replace(/\/$/, "");
  const isActive = (slug: string) => (slug === "" ? here === "" : slug === "listings" ? here === "listings" || (here.startsWith("listings/") && here !== "listings/new") : here === slug || here.startsWith(`${slug}/`));

  const nav = (
    <nav aria-label="Organizer navigation" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 16 }}>
      {ORG_NAV.map((section) => {
        const items = section.items.filter((item) => !item.perm || can(item.perm));
        if (!items.length) return null;
        return (
          <div key={section.label} style={{ minWidth: 0 }}>
            <p className="mb-1.5 px-2 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500" style={{ margin: "0 0 6px" }}>{section.label}</p>
            {items.map((item) => {
              const Icon = item.icon;
              const on = isActive(item.slug);
              const cls = `flex w-full min-w-0 items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-extrabold transition-all duration-150 ${on ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/80"} ${item.soon ? "opacity-50" : ""}`;
              const inner = (
                <>
                  <span className="flex min-w-0 items-center gap-2.5"><Icon className="h-4 w-4 shrink-0" /><span className="truncate">{item.label}</span></span>
                  {item.slug === "food-orders" && foodPending ? <span className="shrink-0 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-black text-white" aria-label={`${foodPending} pending`}>{foodPending}</span> : null}
                  {item.soon && <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[9px] font-black uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">Soon</span>}
                </>
              );
              return item.soon ? (
                <Link key={item.slug} href={`/organizer/${item.slug}`} className={cls} aria-label={`${item.label} (coming soon)`}>{inner}</Link>
              ) : (
                <Link key={item.slug} href={`/organizer/${item.slug}`} className={cls} aria-current={on ? "page" : undefined}>{inner}</Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  const sidebar = (
    <>
      <div style={{ height: 72, boxSizing: "border-box", padding: "0 20px", display: "flex", flexDirection: "column", justifyContent: "center", borderBottom: "1px solid var(--admin-border)", flexShrink: 0 }}>
        <Link href="/" className="text-2xl font-black leading-none tracking-tight text-slate-900 dark:text-white" style={{ textDecoration: "none" }}>EpicShow</Link>
        <div style={{ fontSize: 10.5, fontWeight: 800, color: "var(--admin-primary)", textTransform: "uppercase", letterSpacing: ".06em" }}>Organizer</div>
      </div>
      {memberships.length > 1 && (
        <div style={{ padding: "10px 16px 0" }}>
          <select aria-label="Organization" value={org.id} onChange={(e) => selectOrg(e.target.value)} style={{ width: "100%" }}>
            {memberships.map((m) => <option key={m.organization.id} value={m.organization.id}>{m.organization.name}</option>)}
          </select>
        </div>
      )}
      <div style={{ flex: 1, minHeight: 0, minWidth: 0, overflowY: "auto", overflowX: "hidden", padding: "16px" }}>{nav}</div>
      <div style={{ borderTop: "1px solid var(--admin-border)", padding: "10px 16px", display: "flex", gap: 8 }}>
        <button type="button" onClick={() => askLogout()} className="flex flex-1 cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40" style={{ background: "none", border: "none" }}><LogOut className="h-4 w-4" />Sign out</button>
      </div>
    </>
  );

  return (
    <div className="admin-shell org-shell" style={{ display: "flex", height: "100dvh", overflow: "hidden", fontSize: 13, fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}>
      <style>{SELECT_CSS}</style>
      <aside className="hidden h-screen w-[260px] min-w-[260px] flex-col overflow-x-hidden border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">{sidebar}</aside>
      {open && (
        <div style={{ position: "fixed", inset: 0, zIndex: 60, display: "flex" }}>
          <aside className="flex h-screen w-[280px] flex-col overflow-x-hidden border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">{sidebar}</aside>
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} style={{ flex: 1, background: "rgba(2,6,23,.6)", border: "none" }} />
        </div>
      )}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <header className="box-border flex h-[72px] shrink-0 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
          <button type="button" aria-label="Open menu" className="lg:hidden" onClick={() => setOpen((v) => !v)} style={{ background: "none", border: "none", color: "var(--admin-text)", cursor: "pointer" }}>{open ? <X /> : <Menu />}</button>
          <div style={{ minWidth: 0, display: "flex", alignItems: "center", gap: 10 }}>
            <strong className="truncate" style={{ color: "var(--admin-text)", fontSize: 14, fontWeight: 800 }}>{org.name}</strong>
            <Badge status={org.status} />
          </div>
          <div style={{ flex: 1 }} />
          <InstallButton compact />
          {can("listing.create") && (
            <Link href="/organizer/listings/new" className="hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold text-white transition hover:opacity-90 sm:inline-flex" style={{ background: "var(--admin-primary-strong)", textDecoration: "none" }}>
              <Plus className="h-3.5 w-3.5" />New listing
            </Link>
          )}
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition hover:bg-slate-50 dark:hover:bg-slate-800 sm:px-3" style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", textDecoration: "none" }}>
            <ExternalLink className="h-3.5 w-3.5" /><span className="hidden min-[400px]:inline">Customer view</span><span className="min-[400px]:hidden">Site</span>
          </Link>
        </header>
        <main style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "var(--org-pad, 20px)" }}>
          {org.status !== "active" && (
            <div style={{ marginBottom: 14 }}>
              <Notice tone={org.status === "pending" ? "amber" : "red"}>
                {org.status === "pending" && "Your organization is waiting for EpicShow verification. You can prepare drafts now; submitting listings opens once you are verified."}
                {org.status === "suspended" && `Your organization is suspended. ${org.statusReason || ""} You can view your data but not make changes.`}
                {org.status === "deactivated" && `Your organization was deactivated. ${org.statusReason || ""}`}
              </Notice>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

export default function OrganizerLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login?redirect=/organizer");
  }, [loading, user, router]);

  if (loading || !user) return <div className="app-state" role="status" aria-label="Loading"><span className="app-state-spinner" /></div>;
  if (user.role === "admin") {
    return (
      <div className="app-state" style={{ padding: 40, textAlign: "center" }}>
        <p className="app-state-title">Admin accounts manage organizers from the admin dashboard.</p>
        <Link href="/admin" className="app-state-button app-state-button-primary">Open admin dashboard</Link>
      </div>
    );
  }
  return <OrganizerProvider><Shell>{children}</Shell></OrganizerProvider>;
}
