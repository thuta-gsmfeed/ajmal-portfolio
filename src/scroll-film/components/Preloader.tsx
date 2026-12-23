"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/scroll-film/lib/gsap";
import { EV_START, scroller } from "@/scroll-film/lib/scroll";

/** Leader before the first reel: fills the mark while the opening type loads. */
export default function Preloader({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const start = () => {
      window.__filmStarted = true;
      window.dispatchEvent(new Event(EV_START));
    };
    if (reduced) {
      start();
      return;
    }

    scroller.lenis?.stop();
    document.documentElement.style.overflow = "hidden";

    let ready = document.fonts?.status !== "loading";
    void document.fonts?.ready.then(() => { ready = true; });
    const bail = window.setTimeout(() => { ready = true; }, 300);

    let shown = 0;
    let leaving = false;
    let exit: gsap.core.Timeline | undefined;
    const tick = () => {
      const goal = ready ? 1 : 0.75;
      shown += (goal - shown) * 0.3;
      if (bar.current) bar.current.style.transform = `scaleX(${shown})`;
      if (fill.current) fill.current.style.clipPath = `inset(${(1 - shown) * 100}% 0 0 0)`;
      if (shown >= 0.999 && !leaving) {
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
              setDone(true);
              document.documentElement.style.overflow = "";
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
      gsap.ticker.remove(tick);
      exit?.kill();
      window.clearTimeout(bail);
      document.documentElement.style.overflow = "";
    };
  }, [reduced]);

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
