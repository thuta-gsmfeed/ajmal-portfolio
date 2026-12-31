"use client";

import { useEffect } from "react";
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
import { useReducedMotion } from "@/scroll-film/lib/hooks";
import { cancelNavigation } from "@/scroll-film/lib/scroll";
import { prefetchFilms, retireLegacyMediaCache } from "@/scroll-film/lib/media-loader";

export default function Experience() {
  const reduced = useReducedMotion();
  useEffect(() => { void retireLegacyMediaCache(); }, []);
  useEffect(() => { if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) prefetchFilms(); }, []);
  useEffect(() => () => cancelNavigation(), []);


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
      <Footer reduced={reduced} />
    </>
  );
}
