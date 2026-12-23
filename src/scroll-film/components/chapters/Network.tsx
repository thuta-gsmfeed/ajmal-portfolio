"use client";

import { useLayoutEffect, useRef } from "react";
import { tourMarkup } from "@/scroll-film/lib/gsmfeed/markup";
import { mountNearViewport } from "@/scroll-film/lib/mountNearViewport";
import { GSM } from "@/scroll-film/lib/data";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";

export default function Network({ reduced }: { reduced: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const container = host.current;
    if (!container) return;
    const cleanup = mountNearViewport(container, async () => {
      const { mountTour } = await import("@/scroll-film/lib/gsmfeed/tour");
      return () => {
        const unmount = mountTour(container);
        ScrollTrigger.refresh();
        return unmount;
      };
    });
    return () => {
      cleanup();
      container.innerHTML = tourMarkup;
    };
  }, []);

  useLayoutEffect(() => {
    if (reduced || !section.current || !host.current) return;
    const container = section.current;
    const tour = host.current;
    const context = gsap.context(() => {
      // Hide the entire incoming section, including its black background,
      // until the full-screen fade can start at the top of the viewport.
      const reveal = (active: boolean) => { container.style.visibility = active ? "visible" : "hidden"; };
      ScrollTrigger.create({
        trigger: container,
        start: "top top",
        end: "bottom top",
        onToggle: self => reveal(self.isActive),
        onRefresh: self => reveal(self.isActive),
      });
      gsap.fromTo(tour, { filter: "brightness(0)" }, {
        filter: "brightness(1)", ease: "power1.inOut",
        scrollTrigger: { trigger: container, start: "top top", end: () => `+=${window.innerHeight * 0.65}`, scrub: 0.45 },
      });
      const download = container.querySelector(".n-download-scene");
      const stage = container.querySelector(".gf-stage");
      const handoff = gsap.timeline({
        scrollTrigger: {
          trigger: download, start: "top top",
          end: () => `+=${window.innerHeight * 0.9}`,
          scrub: 0.5, invalidateOnRefresh: true,
        },
      });
      handoff.fromTo(stage,
        { scale: 1, filter: "blur(0px)", opacity: 1 },
        { scale: 0.9, filter: "blur(12px)", opacity: 0, duration: 0.75, ease: "power2.inOut" }, 0)
        .fromTo(".n-download", { opacity: 0 },
          { opacity: 1, duration: 0.65, ease: "power2.inOut" }, 0.15)
        .fromTo(".n-download-content > *", { y: 65, scale: 0.95, filter: "blur(8px)", opacity: 0 },
          { y: 0, scale: 1, filter: "blur(0px)", opacity: 1, duration: 0.6, stagger: 0.12, ease: "power3.out" }, 0.25);
    }, container);
    return () => { context.revert(); container.style.removeProperty("visibility"); };
  }, [reduced]);

  return (
    <section ref={section} id="network" aria-label="gsmfeed — interactive product tour" className="relative bg-black" data-lead={reduced ? 0 : 0.65} style={{ marginTop: reduced ? undefined : "-100svh", visibility: reduced ? undefined : "hidden" }} data-reduced-motion={reduced || undefined}>
      <div ref={host} dangerouslySetInnerHTML={{ __html: tourMarkup }} />
      <div className="n-download-scene relative min-h-[200svh]">
        <div className="n-download bg-black flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
          <div className="n-download-content flex w-full flex-col items-center">
            <h3 className="font-display text-[clamp(52px,8.4vw,168px)] leading-[0.94] max-md:text-[15vw]">
              {GSM.appHead[0]}<br /><em className="text-[#8ea3ff]">{GSM.appHead[1]}</em>
            </h3>
            <p className="mx-auto mt-8 max-w-[40ch] text-[clamp(16px,1.3vw,21px)] leading-[1.55] text-white/75">{GSM.appBody}</p>
            <a href={GSM.appUrl} target="_blank" rel="noreferrer" className="mt-8 inline-flex rounded-xl bg-white px-6 py-3 text-black">Download on the App Store ↗</a>
          </div>
        </div>
      </div>
    </section>
  );
}
