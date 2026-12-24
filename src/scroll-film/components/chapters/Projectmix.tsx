"use client";

import { useLayoutEffect, useRef } from "react";
import { projectmixMarkup } from "@/scroll-film/lib/projectmix/markup";
import { mountNearViewport } from "@/scroll-film/lib/mountNearViewport";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";

export default function Projectmix() {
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
        scale: iconWidth / Math.max(1, mark.offsetWidth * 0.8),
      };
    };

    const disposeDemo = mountNearViewport(container, async () => {
      const { mountProjectmix } = await import("@/scroll-film/lib/projectmix/tour.js");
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
          scrollTrigger: {
            trigger: container, start: "top top",
            end: () => `+=${window.innerHeight * 0.9}`,
            scrub: 0.45, invalidateOnRefresh: true,
          },
        });
        const outgoingCopy = document.querySelector<HTMLElement>("#network .n-download-content");
        const copyExitDuration = 0.18;
        if (outgoingCopy) {
          timeline.fromTo(outgoingCopy,
            { autoAlpha: 1, y: 0 },
            { autoAlpha: 0, y: -24, duration: copyExitDuration, ease: "power2.inOut" }, 0);
        }
        // The animated ring leads a feathered white reveal, then travels
        // into the existing logo as the dashboard and copy appear.
        timeline
          .fromTo(transition, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0)
          .fromTo(wash, { "--pm-reveal": "0%", opacity: 1 },
            { "--pm-reveal": "130%", duration: 0.52, ease: "power1.inOut" }, 0.06)
          .fromTo(mark, { opacity: 0, scale: 0.8, x: 0, y: 0 },
            { opacity: 1, scale: 1, duration: 0.24, ease: "power2.out" }, copyExitDuration)
          .fromTo(container, { backgroundColor: "rgba(255,255,255,0)" },
            { backgroundColor: "#fff", duration: 0.1, ease: "none" }, 0.55)
          .fromTo(demo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.24, ease: "power1.out" }, 0.61)
          .to(wash, { opacity: 0, duration: 0.28, ease: "power2.inOut" }, 0.62)
          .to(mark, {
            x: () => landing().x,
            y: () => landing().y,
            scale: () => landing().scale,
            duration: 0.34,
            ease: "power2.inOut",
          }, 0.60)
          .fromTo(".pm-side",
            { y: 64, rotationY: -6, scale: 0.96, transformPerspective: 1600, opacity: 0 },
            { y: 0, rotationY: 0, scale: 1, opacity: 1, duration: 0.42, ease: "power3.out" }, 0.62)
          .fromTo(".pm-brand-copy > :not(h2)", { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.24, stagger: 0.04, ease: "power2.out" }, 0.68)
          .fromTo(logo, { opacity: 0 }, { opacity: 1, duration: 0.18, ease: "power2.out" }, 0.84)
          .to(mark, { opacity: 0, duration: 0.18, ease: "power2.inOut" }, 0.84)
          .set(transition, { autoAlpha: 0 }, 1.04);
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
    <section ref={section} id="projectmix" className="pm-wrap" aria-label="Projectmix" data-lead="1">
      <div ref={transitionRef} className="pm-transition" aria-hidden="true">
        <div className="pm-transition-wash" />
        <div className="pm-transition-center">
          <div className="pm-transition-mark">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/projectmix-preloader.gif" alt="" width={1000} height={1000} loading="lazy" decoding="async" />
          </div>
        </div>
      </div>
      <div ref={host} className="pm-tour-canvas" />
    </section>
  );
}
