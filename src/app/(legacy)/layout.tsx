import { SmoothScroll } from "@/components/animation/SmoothScroll";
import { SectionTransitions } from "@/components/animation/SectionTransitions";
import "./globals.css";
export default function LegacyLayout({ children }: { children: React.ReactNode }) {
  return <SmoothScroll><SectionTransitions />{children}</SmoothScroll>;
}
