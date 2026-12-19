import { SectionLiveGate } from "@/components/section/SectionLiveGate";

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return <SectionLiveGate section="events">{children}</SectionLiveGate>;
}
