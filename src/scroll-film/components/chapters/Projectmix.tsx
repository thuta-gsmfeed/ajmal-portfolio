"use client";

import { useLayoutEffect, useRef } from "react";
import { projectmixMarkup } from "@/scroll-film/lib/projectmix/markup";
import { mountNearViewport } from "@/scroll-film/lib/mountNearViewport";
import { useReducedMotion } from "@/scroll-film/lib/hooks";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";

export default function Projectmix() {
  const reduced = useReducedMotion();
  const host = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const transitionRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = section.current;
    const demo = host.current;
    const transition = transitionRef.current;
    if (!container || !demo || !transition) return;

    // Recreate the supplied demo before mounting its shadow root. This also
    // keeps development remounts from attaching a second root to the same node.
    demo.innerHTML = projectmixMarkup;
    // The tour puts its demo first on phones. Do it now, so mounting the tour
    // later cannot change the page height while someone is scrolling.
    const side = demo.querySelector<HTMLElement>(".pm-side");
    if (side && window.matchMedia("(max-width: 820px)").matches) side.parentElement?.prepend(side);
    const logo = demo.querySelector<HTMLImageElement>(".pm-brand-logo");
    const brandCopy = demo.querySelector<HTMLElement>(".pm-brand-copy");
    const wash = transition.querySelector<HTMLElement>(".pm-transition-wash");
    const mark = transition.querySelector<HTMLElement>(".pm-transition-mark");
    if (!logo || !brandCopy || !wash || !mark) return;

    // Measure the symbol's position in the original lockup, independent of
    // the current scroll position of the sticky copy.
    const landing = () => {
      const logoBounds = logo.getBoundingClientRect();
      const copyBounds = brandCopy.getBoundingClientRect();
      const transitionBounds = transition.getBoundingClientRect();
      const stickyTop = parseFloat(getComputedStyle(brandCopy).top) || 0;
      const iconWidth = logoBounds.width * (116 / 522.1);
      return {
        x: logoBounds.left + iconWidth / 2 - transitionBounds.left - transitionBounds.width / 2,
        y: stickyTop + logoBounds.top - copyBounds.top + logoBounds.height / 2 - transitionBounds.height / 2,
        scale: iconWidth / Math.max(1, mark.offsetWidth * 0.42),
      };
    };

    const disposeDemo = mountNearViewport(container, async () => {
      const { mountProjectmix } = await import("@/scroll-film/lib/projectmix/tour.js");
      return () => {
        const cleanup = mountProjectmix(demo);
        // Wait for scrolling to stop: a refresh mid-gesture interrupts it.
        ScrollTrigger.refresh(true);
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
          scrollTrigger: {
            trigger: container, start: "top top",
            end: () => `+=${window.innerHeight * 1.4}`,
            scrub: 0.3, invalidateOnRefresh: true,
          },
        });
        // The opening and title are owned by scroll, including on entry/re-entry.
        // One unit is one viewport. The gsmfeed copy clears, a white disc opens
        // behind the ring, the ring travels to its lockup, then the page arrives.
        const outgoing = document.querySelector("#network .n-download-content");
        if (outgoing) timeline.fromTo(outgoing, { autoAlpha: 1, scale: 1 },
          { autoAlpha: 0, scale: 0.96, duration: 0.2, ease: "sine.in", immediateRender: false }, 0);
        timeline
          .fromTo(transition, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.08)
          .fromTo(wash, { scale: 0 }, { scale: 2.8, duration: 0.42, ease: "power1.in" }, 0.1)
          .fromTo(mark, { opacity: 0, scale: 0.6, x: 0, y: 0 },
            { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out" }, 0.14)
          .fromTo(container, { backgroundColor: "rgba(255,255,255,0)" },
            { backgroundColor: "#fff", duration: 0.02, ease: "none" }, 0.52)
          .set(wash, { autoAlpha: 0 }, 0.55)
          .to(mark, {
            x: () => landing().x,
            y: () => landing().y,
            scale: () => landing().scale,
            duration: 0.5,
            ease: "power2.inOut",
          }, 0.52)
          .fromTo(demo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.7)
          .fromTo(".pm-side",
            { y: 56, scale: 0.97, opacity: 0 },
            { y: 0, scale: 1, opacity: 1, duration: 0.4, ease: "power2.out" }, 0.8)
          // Staggered copy is not hidden until its own turn, so hide it up front.
          .set(".pm-brand-copy > :not(h2)", { opacity: 0 }, 0)
          .fromTo(".pm-brand-copy > :not(h2)", { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.24, stagger: 0.04, ease: "power2.out" }, 0.94)
          // Bring the full lockup up beneath the ring before removing it.
          .fromTo(logo, { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "sine.inOut" }, 1.02)
          .to(mark, { opacity: 0, duration: 0.08, ease: "sine.inOut" }, 1.18)
          .set(transition, { autoAlpha: 0 }, 1.27)
          .set({}, {}, 1.4);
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
    <section ref={section} id="projectmix" className="pm-wrap relative isolate" aria-label="Projectmix" data-lead={reduced ? 0 : 1.3}>
      <div ref={transitionRef} className="pm-transition" aria-hidden="true">
        <div className="pm-transition-wash" />
        <div className="pm-transition-center">
          <div className="pm-transition-mark">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/projectmix-transition-hold.png" alt="" width={1000} height={1000} loading="eager" fetchPriority="low" decoding="async" />
          </div>
        </div>
      </div>
      <div ref={host} className="pm-tour-canvas" />
    </section>
  );
}
