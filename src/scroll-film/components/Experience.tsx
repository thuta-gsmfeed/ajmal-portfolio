"use client";

import Lenis from "lenis";
import { useEffect, useLayoutEffect } from "react";
import Hud from "@/scroll-film/components/Hud";
import Preloader from "@/scroll-film/components/Preloader";
import Footer from "@/scroll-film/components/Footer";
import Projectmix from "@/scroll-film/components/chapters/Projectmix";
import Borders from "@/scroll-film/components/chapters/Borders";
import Climb from "@/scroll-film/components/chapters/Climb";
import Coolmix from "@/scroll-film/components/chapters/Coolmix";
import Founder from "@/scroll-film/components/chapters/Founder";
import Gsmfeed from "@/scroll-film/components/chapters/Gsmfeed";
import Journey from "@/scroll-film/components/chapters/Journey";
import Logistics from "@/scroll-film/components/chapters/Logistics";
import Network from "@/scroll-film/components/chapters/Network";
import Vision from "@/scroll-film/components/chapters/Vision";
import Yachts from "@/scroll-film/components/chapters/Yachts";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";
import { useReducedMotion } from "@/scroll-film/lib/hooks";
import { cancelNavigation, scroller } from "@/scroll-film/lib/scroll";
import { retireLegacyMediaCache } from "@/scroll-film/lib/media-loader";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export default function Experience() {
  const reduced = useReducedMotion();
  useEffect(() => { void retireLegacyMediaCache(); }, []);
  useEffect(() => () => cancelNavigation(), []);

  useIsoLayoutEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9, anchors: false });
    scroller.lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh);
    return () => {
      window.removeEventListener("load", refresh);
      gsap.ticker.remove(raf);
      lenis.destroy();
      scroller.lenis = null;
    };
  }, [reduced]);

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      {!reduced && <div className="grain" aria-hidden="true" />}
      <Preloader reduced={reduced} />
      <Hud reduced={reduced} />
      <main id="main" tabIndex={-1} className="outline-none">
        <span id="top" />
        <Journey reduced={reduced} />
        <Founder reduced={reduced} />
        <Climb reduced={reduced} />
        <Vision reduced={reduced} />
        <Coolmix reduced={reduced} />
        <Logistics reduced={reduced} />
        <Yachts reduced={reduced} />
        <Gsmfeed reduced={reduced} />
        <Network reduced={reduced} />
        <Projectmix />
        <Borders reduced={reduced} />
      </main>
      <div aria-hidden="true" className="relative h-[clamp(100px,18svh,220px)] bg-ink" />
      <Footer reduced={reduced} />
    </>
  );
}
