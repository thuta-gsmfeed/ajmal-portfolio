"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/scroll-film/lib/gsap";
import { scroller } from "@/scroll-film/lib/scroll";
import { openingStatus, OPENING_MAX_MS, OPENING_POSTER_MS } from "@/scroll-film/lib/opening-loader";

/** Branded opening: wait for fonts, the logo and the first decoded film frame. */
export default function Preloader({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (done) return;
    const start = () => {
      window.dispatchEvent(new Event("film:start"));
    };
    if (reduced) {
      setDone(true);
      start();
      return;
    }

    scroller.lenis?.stop();
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    const began = performance.now();
    let cancelled = false;
    let fontsReady = document.fonts?.status !== "loading";
    let logoReady = false;
    let timedOut = false;
    void document.fonts?.ready.then(() => { if (!cancelled) fontsReady = true; });
    const images = Array.from(mark.current?.querySelectorAll("img") ?? []);
    void Promise.all(images.map(image => image.decode())).then(() => {
      if (!cancelled) logoReady = true;
    }).catch(() => { /* Timeout still releases the page if an asset fails. */ });
    const bail = window.setTimeout(() => { timedOut = true; }, OPENING_MAX_MS);

    // The title card covers the film at first, so a slow connection can open on
    // the poster while the film finishes downloading behind it.
    let still: HTMLImageElement | undefined;
    const posterReady = (film: HTMLVideoElement | null) => {
      if (performance.now() - began < OPENING_POSTER_MS || !film?.poster) return false;
      if (!still) { still = new Image(); still.src = film.poster; }
      return still.complete && still.naturalWidth > 0;
    };

    let shown = 0;
    let leaving = false;
    let exit: gsap.core.Timeline | undefined;
    const tick = () => {
      const film = document.querySelector<HTMLVideoElement>("#journey video");
      const filmReady = (!!film && film.readyState >= 2 && !film.seeking) || posterReady(film);
      const status = openingStatus(fontsReady, logoReady, filmReady,
        timedOut ? OPENING_MAX_MS : performance.now() - began);
      const goal = status.progress;
      shown += (goal - shown) * 0.3;
      if (bar.current) bar.current.style.transform = `scaleX(${shown})`;
      if (fill.current) fill.current.style.clipPath = `inset(${(1 - shown) * 100}% 0 0 0)`;
      if (status.canExit && shown >= 0.999 && !leaving) {
        leaving = true;
        const target = document.querySelector<HTMLImageElement>("#journey .j-lockup img");
        const from = mark.current?.getBoundingClientRect();
        const to = target?.getBoundingClientRect();
        const landing = from && to ? {
          x: to.left + to.width / 2 - (from.left + from.width / 2),
          y: to.top + to.height / 2 - (from.top + from.height / 2),
          scale: to.width / from.width,
        } : { x: 0, y: 0, scale: 1 };
        exit = gsap
          .timeline({
            onComplete: () => {
              gsap.ticker.remove(tick);
              setDone(true);
              document.documentElement.style.overflow = previousOverflow;
              scroller.lenis?.start();
            },
          })
          .to(mark.current, { ...landing, duration: 0.45, ease: "power3.inOut" }, 0)
          .to(".pl-meta", { opacity: 0, duration: 0.3 }, 0)
          .to(root.current?.querySelector(".pl-backdrop") ?? null, { opacity: 0, duration: 0.3, ease: "power2.inOut" }, 0.15)
          .add(start, 0.45)
          .set(mark.current, { opacity: 0 }, 0.45);
      }
    };
    gsap.ticker.add(tick);

    return () => {
      cancelled = true;
      gsap.ticker.remove(tick);
      exit?.kill();
      window.clearTimeout(bail);
      document.documentElement.style.overflow = previousOverflow;
      scroller.lenis?.start();
    };
  }, [reduced, done]);

  if (done || reduced) return null;

  return (
    <div
      ref={root}
      role="status"
      aria-label="Loading the film"
      className="fixed inset-0 z-[90] flex items-center justify-center text-bone"
      style={{ clipPath: "inset(0 0 0% 0)" }}
    >
      <div className="pl-backdrop absolute inset-0 bg-ink" />
      <div ref={mark} className="pl-mark relative aspect-[130.77/32.92] w-[clamp(220px,24vw,400px)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/gholzad-05-white.svg" alt="" className="absolute inset-0 h-full w-full opacity-[0.15]" />
        <div ref={fill} className="absolute inset-0" style={{ clipPath: "inset(100% 0 0 0)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/gholzad-05-white.svg" alt="" className="h-full w-full" />
        </div>
      </div>
      <span className="pl-meta absolute inset-x-0 bottom-0 h-px bg-bone/10">
        <span ref={bar} className="absolute inset-0 origin-left scale-x-0 bg-bone" />
      </span>
    </div>
  );
}
