"use client";

import { useEffect, useState } from "react";
import { Store } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Btn, Field, Notice, Spinner, errorText, input, label, useLoad } from "@/components/marketplace/ui";
import { SettingCard } from "./settingsUi";

type Settings = { settings: { commissionRate: number; reapprovalFields: string[]; autoSettle: { enabled: boolean; frequency: "weekly" | "monthly"; graceDays: number } }; reviewableFields: string[] };

/** Default commission and which edits to a live listing must be reviewed again. */
export default function AdminMarketplaceCard() {
  const { data, error, loading, reload } = useLoad<Settings>("/admin/marketplace/settings");
  const [rate, setRate] = useState("");
  const [fields, setFields] = useState<string[]>([]);
  const [auto, setAuto] = useState({ enabled: false, frequency: "weekly", graceDays: "3" });
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "red" | "green"; text: string } | null>(null);

  useEffect(() => {
    if (!data) return;
    setRate(String(data.settings.commissionRate));
    setFields(data.settings.reapprovalFields);
    setAuto({ enabled: data.settings.autoSettle.enabled, frequency: data.settings.autoSettle.frequency, graceDays: String(data.settings.autoSettle.graceDays) });
  }, [data]);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      await apiFetch("/admin/marketplace/settings", { method: "PATCH", notifyOnError: false, body: JSON.stringify({ commissionRate: Number(rate), reapprovalFields: fields, autoSettle: { enabled: auto.enabled, frequency: auto.frequency, graceDays: Number(auto.graceDays) } }) });
      setMsg({ tone: "green", text: "Marketplace rules saved." });
      reload();
    } catch (err) {
      setMsg({ tone: "red", text: errorText(err) });
    } finally {
      setBusy(false);
    }
  }

  async function runNow() {
    setRunning(true);
    setMsg(null);
    try {
      const res = await apiFetch<{ created: number }>("/admin/marketplace/payouts/run-auto", { method: "POST", notifyOnError: false });
      setMsg({ tone: "green", text: res.created ? `${res.created} settlement(s) created. Review them under Organizer Payouts.` : "Nothing is due yet. No settlements were created." });
    } catch (err) {
      setMsg({ tone: "red", text: errorText(err) });
    } finally {
      setRunning(false);
    }
  }

  return (
    <SettingCard icon={<Store size={18} />} title="Organizer marketplace" description="Default commission and which changes to a live listing need admin approval again.">
      {loading && !data ? <Spinner /> : error ? <Notice>{error}</Notice> : (
        <div style={{ display: "grid", gap: 14 }}>
          <div style={{ maxWidth: 260 }}>
            <Field label="Default commission (%)" hint="Organizers with their own rate keep it. Applied when settlements are created.">
              <input style={input} inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
            </Field>
          </div>
          <div style={{ border: "1px solid var(--admin-border)", borderRadius: 12, padding: 14, display: "grid", gap: 10 }}>
            <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 800, color: "var(--admin-text)" }}>
              <input type="checkbox" checked={auto.enabled} onChange={(e) => setAuto({ ...auto, enabled: e.target.checked })} />
              Create settlements automatically
            </label>
            <p style={{ margin: 0, fontSize: 11.5, color: "var(--admin-text-muted)", fontWeight: 600 }}>
              Every organizer gets a pending settlement and a commission invoice for each completed period. Nothing is paid out automatically. You still check each one and mark it paid.
            </p>
            {auto.enabled && (
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <div style={{ width: 180 }}>
                  <Field label="Settle every">
                    <select style={input} value={auto.frequency} onChange={(e) => setAuto({ ...auto, frequency: e.target.value })}>
                      <option value="weekly">Week</option>
                      <option value="monthly">30 days</option>
                    </select>
                  </Field>
                </div>
                <div style={{ width: 180 }}>
                  <Field label="Wait (days)" hint="Leaves time for late refunds">
                    <input style={input} inputMode="numeric" value={auto.graceDays} onChange={(e) => setAuto({ ...auto, graceDays: e.target.value })} />
                  </Field>
                </div>
              </div>
            )}
            <div><Btn busy={running} onClick={runNow}>Run now with saved settings</Btn></div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: "var(--admin-text-secondary)", marginBottom: 6 }}>Changes that need reapproval</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {data?.reviewableFields.map((f) => (
                <label key={f} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12.5, fontWeight: 700, color: "var(--admin-text)" }}>
                  <input type="checkbox" checked={fields.includes(f)} onChange={(e) => setFields(e.target.checked ? [...fields, f] : fields.filter((x) => x !== f))} />
                  {label(f.replace(/([A-Z])/g, " $1"))}
                </label>
              ))}
            </div>
            <p style={{ margin: "8px 0 0", fontSize: 11, color: "var(--admin-text-muted)", fontWeight: 600 }}>Until an edit is approved, customers keep seeing the last approved version.</p>
          </div>
          {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
          <div><Btn variant="primary" busy={busy} onClick={save}>Save marketplace rules</Btn></div>
        </div>
      )}
    </SettingCard>
  );
}
