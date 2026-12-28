"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { tourMarkup } from "@/scroll-film/lib/gsmfeed/markup";
import { GSM } from "@/scroll-film/lib/data";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";

const identity = (value: number) => value;
const captionTravelDuration = () => 1.6;
const INITIAL_CAPTION_STOPS = [{ t: 1.1, end: 2.545 }];
// A stable prop prevents React updates from replacing the mounted shadow host.
const TOUR_HTML = { __html: tourMarkup };

export default function Network({ reduced }: { reduced: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const [tourReady, setTourReady] = useState(false);
  const [captionStops, setCaptionStops] = useState(INITIAL_CAPTION_STOPS);
  const lastCaption = captionStops[captionStops.length - 1].end - 0.045;
  useCountryPlayback(reduced, captionStops, identity, identity, 0, lastCaption, lastCaption, captionTravelDuration, lastCaption, "network", 1.1);
  useLayoutEffect(() => {
    const container = section.current;
    if (!container) return;
    const measure = () => {
      const sectionTop = container.getBoundingClientRect().top;
      const captions = Array.from(container.querySelectorAll<HTMLElement>(".gf-step"));
      const stage = container.querySelector<HTMLElement>(".gf-stage");
      const mobile = window.matchMedia("(max-width: 860px)").matches;
      const inset = mobile && stage
        ? (parseFloat(getComputedStyle(stage).top) || 0) + stage.offsetHeight
        : 0;
      const positions = captions.map(caption => Math.max(0,
        (caption.getBoundingClientRect().top - sectionTop - inset) / window.innerHeight));
      if (positions.length > 1) {
        const next = positions.slice(0, -1).map((t, index) => ({
          t: index === 0 ? 1.1 : t, end: positions[index + 1] + 0.045,
        }));
        setCaptionStops(previous => previous.length === next.length && previous.every((stop, i) =>
          Math.abs(stop.t - next[i].t) < 0.001 && Math.abs(stop.end - next[i].end) < 0.001) ? previous : next);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  useLayoutEffect(() => {
    const container = host.current;
    if (!container) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    void import("@/scroll-film/lib/gsmfeed/tour").then(({ mountTour }) => {
      if (cancelled) return;
      cleanup = mountTour(container);
      setTourReady(true);
      ScrollTrigger.refresh();
    }).catch(error => { if (!cancelled) console.error("Could not initialize the GSMfeed tour", error); });
    return () => {
      cancelled = true;
      cleanup?.();
      container.innerHTML = tourMarkup;
    };
  }, []);

  useLayoutEffect(() => {
    if (reduced || !tourReady || !section.current || !host.current) return;
    const container = section.current;
    const context = gsap.context(() => {
      // Build against the mounted tour, then start exactly when it is shown.
      const entrance = gsap.timeline({ paused: true });
      entrance.fromTo(container.querySelector(".gf-stage"), { xPercent: 120, autoAlpha: 0 },
        { xPercent: 0, autoAlpha: 1, duration: 2.2, ease: "power2.inOut" }, 0)
        .fromTo(container.querySelectorAll(".gf-step:first-child .gf-copy > *"), { opacity: 0, y: 90 },
          { opacity: 1, y: 0, duration: 1.25, stagger: 0.16, ease: "power2.out" }, 0.5);
      let entered = false;
      const reveal = (active: boolean) => {
        container.style.visibility = active ? "visible" : "hidden";
        if (active && !entered) {
          entered = true;
          entrance.restart();
        } else if (!active && container.getBoundingClientRect().top > 0) {
          entered = false;
          entrance.pause(0);
        }
      };
      ScrollTrigger.create({
        trigger: container, start: "top top", end: "bottom top",
        onToggle: self => reveal(self.isActive),
        onRefresh: self => reveal(self.isActive),
      });
      const download = container.querySelector(".n-download-scene");
      const stage = container.querySelector(".gf-stage");
      const handoff = gsap.timeline({
        scrollTrigger: {
          trigger: download, start: "top top",
          end: () => `+=${window.innerHeight * 0.9}`,
          scrub: true, invalidateOnRefresh: true,
          onUpdate: self => { if (stage instanceof HTMLElement) stage.style.pointerEvents = self.progress > 0.35 ? "none" : ""; },
        },
      });
      handoff.fromTo(".n-download", { opacity: 0 },
          { opacity: 1, duration: 0.45, ease: "power2.inOut" }, 0)
        .fromTo(".n-download-content > *", { y: 65, scale: 0.95, filter: "blur(8px)", opacity: 0 },
          { y: 0, scale: 1, filter: "blur(0px)", opacity: 1, duration: 0.6, stagger: 0.12, ease: "power3.out" }, 0.55);
    }, container);
    return () => { context.revert(); container.style.removeProperty("visibility"); };
  }, [reduced, tourReady]);

  return (
    <section ref={section} id="network" aria-label="gsmfeed — interactive product tour" className="relative isolate" data-lead={reduced ? 0 : 1.15} style={{ marginTop: reduced ? undefined : "-100svh", visibility: reduced ? undefined : "hidden" }} data-reduced-motion={reduced || undefined}>
      <div aria-hidden="true" className="n-background pointer-events-none absolute inset-0 -z-10">
        <div className="gsmfeed-background sticky top-0 h-svh" />
      </div>
      <div ref={host} dangerouslySetInnerHTML={TOUR_HTML} />
      <div className="n-download-scene relative z-20 min-h-[200svh]">
        <div className="n-download gsmfeed-background relative overflow-hidden flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
          <div className="n-download-content pointer-events-auto relative z-30 flex w-full flex-col items-center">
            <h3 className="font-display text-[clamp(52px,8.4vw,168px)] leading-[0.94] max-md:text-[15vw]">
              {GSM.appHead[0]}<br /><em className="text-[#8ea3ff]">{GSM.appHead[1]}</em>
            </h3>
            <p className="mx-auto mt-8 max-w-[40ch] text-[clamp(16px,1.3vw,21px)] leading-[1.55] text-white/75">{GSM.appBody}</p>
            <a href={GSM.appUrl} target="_blank" rel="noreferrer" aria-label="Download gsmfeed on the App Store" className="pointer-events-auto relative z-40 mt-8 inline-flex cursor-pointer items-center gap-4 rounded-xl border border-white/40 bg-[#202020] p-1.5 pl-3 transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/gsmfeed-supplied-white.svg" alt="gsmfeed" width="94" height="28" className="h-7 w-[94px] object-contain" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/gsmfeed/app-store-button.svg" alt="Download on the App Store" width="122" height="36" className="h-9 w-auto rounded-md" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
