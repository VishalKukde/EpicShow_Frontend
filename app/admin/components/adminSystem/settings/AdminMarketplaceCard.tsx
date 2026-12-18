"use client";

import { useEffect, useState } from "react";
import { Store } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Btn, Field, Notice, Spinner, errorText, input, label, useLoad } from "@/components/marketplace/ui";
import { SettingCard } from "./settingsUi";

type Settings = { settings: { commissionRate: number; reapprovalFields: string[] }; reviewableFields: string[] };

/** Default commission and which edits to a live listing must be reviewed again. */
export default function AdminMarketplaceCard() {
  const { data, error, loading, reload } = useLoad<Settings>("/admin/marketplace/settings");
  const [rate, setRate] = useState("");
  const [fields, setFields] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "red" | "green"; text: string } | null>(null);

  useEffect(() => {
    if (!data) return;
    setRate(String(data.settings.commissionRate));
    setFields(data.settings.reapprovalFields);
  }, [data]);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      await apiFetch("/admin/marketplace/settings", { method: "PATCH", notifyOnError: false, body: JSON.stringify({ commissionRate: Number(rate), reapprovalFields: fields }) });
      setMsg({ tone: "green", text: "Marketplace rules saved." });
      reload();
    } catch (err) {
      setMsg({ tone: "red", text: errorText(err) });
    } finally {
      setBusy(false);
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
