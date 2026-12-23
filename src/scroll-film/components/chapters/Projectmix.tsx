"use client";

import { useLayoutEffect, useRef } from "react";
import { projectmixMarkup } from "@/scroll-film/lib/projectmix/markup";
import { mountNearViewport } from "@/scroll-film/lib/mountNearViewport";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";

export default function Projectmix() {
  const host = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const container = section.current;
    const demo = host.current;
    if (!container || !demo) return;

    // Recreate the supplied demo before mounting its shadow root. This also
    // keeps development remounts from attaching a second root to the same node.
    demo.innerHTML = projectmixMarkup;
    const disposeDemo = mountNearViewport(container, async () => {
      const { mountProjectmix } = await import("@/scroll-film/lib/projectmix/tour");
      return () => {
        const cleanup = mountProjectmix(demo);
        ScrollTrigger.refresh();
        return cleanup;
      };
    });
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const context = gsap.context(() => {
        const reveal = (scroll: number, start: number, end: number) => {
          container.style.visibility = scroll >= start && scroll < end ? "visible" : "hidden";
        };
        ScrollTrigger.create({
          trigger: container, start: "top top", end: "bottom top",
          onToggle: self => reveal(self.scroll(), self.start, self.end),
          onRefresh: self => reveal(self.scroll(), self.start, self.end),
        });
        const timeline = gsap.timeline({
          // Release the entrance mask so the white exit canvas can extend
          // beneath the following globe chapter.
          onComplete: () => { container.style.clipPath = "none"; },
          scrollTrigger: {
            trigger: container, start: "top top",
            end: () => `+=${window.innerHeight * 0.8}`,
            scrub: 0.45, invalidateOnRefresh: true,
          },
        });
        // A full-bleed canvas, with no rounded corners or narrow white panel.
        timeline.fromTo(container,
          { clipPath: () => `inset(${window.innerHeight}px 0px 0px 0px)` },
          { clipPath: "inset(0px 0px 0px 0px)", duration: 1, ease: "power2.inOut" }, 0)
          .fromTo(".pm-side",
            { y: 90, rotationY: -8, rotationZ: 2, scale: 0.92, transformPerspective: 1600, opacity: 0.35 },
            { y: 0, rotationY: 0, rotationZ: 0, scale: 1, opacity: 1, duration: 0.85, ease: "power3.out" }, 0.15)
          .fromTo(".pm-brand-copy > *", { y: 28, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.4, stagger: 0.07, ease: "power2.out" }, 0.3);
      }, container);
      return () => { context.revert(); container.style.removeProperty("visibility"); };
    });
    ScrollTrigger.refresh();
    return () => {
      media.revert();
      disposeDemo();
      demo.replaceChildren();
    };
  }, []);

  return (
    <section ref={section} id="projectmix" className="pm-wrap" aria-label="Projectmix">
      <div ref={host} className="pm-tour-canvas" />
    </section>
  );
}
