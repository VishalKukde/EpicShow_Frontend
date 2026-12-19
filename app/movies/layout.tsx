import { SectionLiveGate } from "@/components/section/SectionLiveGate";

export default function MoviesLayout({ children }: { children: React.ReactNode }) {
  return <SectionLiveGate section="movies">{children}</SectionLiveGate>;
}
