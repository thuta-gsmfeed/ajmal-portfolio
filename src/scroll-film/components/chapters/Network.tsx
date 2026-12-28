"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { tourMarkup } from "@/scroll-film/lib/gsmfeed/markup";
import { GSM } from "@/scroll-film/lib/data";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";

const identity = (value: number) => value;
const captionDuration = () => 1.6;

// A stable prop prevents React updates from replacing the mounted shadow host.
const TOUR_HTML = { __html: tourMarkup };

export default function Network({ reduced }: { reduced: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const [tourReady, setTourReady] = useState(false);
  const [captionStops, setCaptionStops] = useState([{ t: 1.1, end: 1.145 }]);
  const lastCaption = captionStops[captionStops.length - 1].t;
  useCountryPlayback(reduced, captionStops, identity, identity, 1.1, lastCaption, lastCaption,
    captionDuration, lastCaption, "network", 1.05);
  useLayoutEffect(() => {
    if (!tourReady || !section.current) return;
    const container = section.current;
    const measure = () => {
      const top = container.getBoundingClientRect().top;
      const stage = container.querySelector<HTMLElement>(".gf-stage");
      const inset = window.matchMedia("(max-width: 860px)").matches && stage
        ? (parseFloat(getComputedStyle(stage).top) || 0) + stage.offsetHeight : 0;
      const stops = Array.from(container.querySelectorAll<HTMLElement>(".gf-step")).map((caption, i) => {
        const t = i === 0 ? 1.1 : Math.max(1.1, (caption.getBoundingClientRect().top - top - inset) / innerHeight);
        return { t, end: t + 0.045 };
      });
      if (stops.length) setCaptionStops(stops);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [tourReady]);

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
      const mobile = window.matchMedia("(max-width: 860px)").matches;
      // Keep mobile panels within the viewport during the handoff.
      const entrance = gsap.timeline({
        scrollTrigger: {
          trigger: container, start: "top top",
          end: () => `+=${window.innerHeight * (mobile ? 0.35 : 0.9)}`,
          scrub: 0.8, invalidateOnRefresh: true,
        },
      });
      entrance.fromTo(container.querySelector(".n-outgoing-logo"), { x: 0 },
        { x: () => -window.innerWidth * (mobile ? 0.25 : 1), duration: 1, ease: "sine.inOut" }, 0)
        .set(container.querySelector(".n-outgoing-logo"), { autoAlpha: 1 }, 0)
        .to(container.querySelector(".n-outgoing-logo"), { autoAlpha: 0, duration: mobile ? 0.35 : 0.1 }, mobile ? 0 : 0.9)
        .fromTo(container.querySelector(".gf-in"), { autoAlpha: mobile ? 0 : 1 }, { autoAlpha: 1, duration: mobile ? 0.55 : 0.01 }, mobile ? 0.4 : 0)
        .fromTo(container.querySelectorAll(".gf-copy, .gf-stage"), { x: () => mobile ? 0 : window.innerWidth },
          { x: 0, duration: 1, ease: "sine.inOut" }, 0)
        .fromTo(container.querySelector(".n-pan-sky"), { x: 0 },
          { x: () => -window.innerWidth * 0.3, duration: 1, ease: "sine.inOut" }, 0);
      const intro = document.querySelector<HTMLElement>("#gsmfeed .g-intro-background");
      const reveal = (active: boolean) => {
        container.style.visibility = active ? "visible" : "hidden";
        // The preceding sticky stage can remain visible in Safari's changing
        // viewport. Hide that original layer once the tour owns the screen.
        if (intro) intro.style.visibility = active ? "hidden" : "";
      };
      ScrollTrigger.create({
        trigger: container, start: "top top", end: "bottom top",
        onToggle: self => reveal(self.isActive),
        onRefresh: self => reveal(self.isActive),
      });
      const download = container.querySelector(".n-download-scene");
      const downloadPanel = container.querySelector(".n-download");
      if (downloadPanel) {
        ScrollTrigger.create({
          trigger: download,
          start: "top top",
          end: () => {
            const next = document.getElementById("projectmix");
            return next
              ? next.getBoundingClientRect().top + window.scrollY + window.innerHeight * 1.4
              : container.getBoundingClientRect().bottom + window.scrollY;
          },
          pin: downloadPanel,
          pinSpacing: false,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        });
      }
      const stage = container.querySelector(".gf-stage");
      const handoff = gsap.timeline({
        scrollTrigger: {
          trigger: download, start: "top top",
          end: () => `+=${window.innerHeight * 0.9}`,
          scrub: true, invalidateOnRefresh: true,
          onUpdate: self => { if (stage instanceof HTMLElement) stage.style.pointerEvents = self.progress > 0.35 ? "none" : ""; },
        },
      });
      handoff.fromTo(container.querySelector(".gf-in"), { autoAlpha: 1 },
          { autoAlpha: 0, duration: 0.3, ease: "sine.inOut" }, 0)
        .fromTo(".n-download", { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.4, ease: "sine.inOut" }, 0.35);
    }, container);
    return () => {
      context.revert();
      container.style.removeProperty("visibility");
      document.querySelector<HTMLElement>("#gsmfeed .g-intro-background")?.style.removeProperty("visibility");
    };
  }, [reduced, tourReady]);

  return (
    <section ref={section} id="network" aria-label="gsmfeed — interactive product tour" className="relative isolate" data-lead={reduced ? 0 : 1.15} style={{ marginTop: reduced ? undefined : "-190svh", visibility: reduced ? undefined : "hidden" }} data-reduced-motion={reduced || undefined}>
      <div aria-hidden="true" className="n-background pointer-events-none fixed inset-0 -z-10">
        <div className="gsmfeed-background n-pan-sky absolute inset-y-0 left-0" />
      </div>
      {!reduced && <div aria-hidden="true" className="n-outgoing-logo pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center gap-6 px-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/gsmfeed-supplied-white.svg" alt="" className="h-auto w-[min(36vw,480px)] brightness-0 invert max-md:w-[64vw]" />
        <p className="font-mono text-[clamp(14px,1.3vw,24px)] uppercase tracking-[0.2em] text-white">{GSM.tagline}</p>
      </div>}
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
