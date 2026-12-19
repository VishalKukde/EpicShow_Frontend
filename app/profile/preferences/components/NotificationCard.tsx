import { Bell } from "lucide-react";
import { ToggleRow } from "./ToggleRow";

type NotificationCardProps = {
  dark: boolean;
  bookingReminders: boolean;
  emailUpdates: boolean;
  offerAlerts: boolean;
  onToggleBookingReminders: () => void;
  onToggleEmailUpdates: () => void;
  onToggleOfferAlerts: () => void;
};

export function NotificationCard({
  dark,
  bookingReminders,
  onToggleBookingReminders,
}: NotificationCardProps) {
  return (
    <article
      className={`rounded-3xl border p-5 ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}
    >
      <div>
        <h2 className={`text-sm font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>Notification Preferences</h2>
        <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
          Control communication and booking alerts.
        </p>
      </div>

      <div className={`mt-2 divide-y ${dark ? "divide-white/8" : "divide-slate-100"}`}>
        <ToggleRow
          dark={dark}
          title="Show reminders"
          subtitle="Get a notification and email about 3 hours before your show"
          checked={bookingReminders}
          onToggle={onToggleBookingReminders}
          icon={<Bell className="h-4 w-4" />}
        />
      </div>
    </article>
  );
}
