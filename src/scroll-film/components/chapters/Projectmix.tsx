"use client";

import { useLayoutEffect, useRef } from "react";
import { projectmixMarkup } from "@/scroll-film/lib/projectmix/markup";
import { mountNearViewport } from "@/scroll-film/lib/mountNearViewport";
import { useReducedMotion } from "@/scroll-film/lib/hooks";
import { EV_PLAY_CHAPTER } from "@/scroll-film/lib/scroll";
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
    const logo = demo.querySelector<HTMLImageElement>(".pm-brand-logo");
    const brandCopy = demo.querySelector<HTMLElement>(".pm-brand-copy");
    const wash = transition.querySelector<HTMLElement>(".pm-transition-wash");
    const mark = transition.querySelector<HTMLElement>(".pm-transition-mark");
    if (!logo || !brandCopy || !wash || !mark) return;
    let disposed = false;
    let animationBlob: Promise<Blob | null> | undefined;
    let animationURL: string | undefined;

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
      animationBlob = fetch("/brand/projectmix-transition-once.gif", { cache: "force-cache" })
        .then(response => response.ok ? response.blob() : null).catch(() => null);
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
            end: () => `+=${window.innerHeight * 1.4}`,
            scrub: 0.8, invalidateOnRefresh: true,
          },
        });
        const playIntro = () => {
          const image = mark.querySelector("img");
          if (image) image.src = `/brand/projectmix-transition-once.gif?play=${Date.now()}`;
          void animationBlob?.then(blob => {
            if (!image || !blob || disposed) return;
            if (animationURL) URL.revokeObjectURL(animationURL);
            animationURL = URL.createObjectURL(blob);
            image.src = animationURL;
          });
        };
        ScrollTrigger.create({ trigger: container, start: "top top", end: () => `+=${window.innerHeight * 0.9}`, onEnter: () => playIntro() });
        const copyExitDuration = 0.18;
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
            duration: 0.64,
            ease: "sine.inOut",
          }, 0.60)
          .fromTo(".pm-side",
            { y: 64, rotationY: -6, scale: 0.96, transformPerspective: 1600, opacity: 0 },
            { y: 0, rotationY: 0, scale: 1, opacity: 1, duration: 0.42, ease: "power3.out" }, 0.62)
          .fromTo(".pm-brand-copy > :not(h2)", { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.24, stagger: 0.04, ease: "power2.out" }, 0.68)
          .fromTo(logo, { opacity: 0 }, { opacity: 1, duration: 0.14, ease: "power2.out" }, 1.24)
          .to(mark, { opacity: 0, duration: 0.14, ease: "power2.inOut" }, 1.24)
          .set(transition, { autoAlpha: 0 }, 1.4);
        const requestIntro = (event: Event) => {
          if ((event as CustomEvent<{ id: string }>).detail?.id !== "projectmix") return;
          playIntro();
        };
        window.addEventListener(EV_PLAY_CHAPTER, requestIntro);
        return () => window.removeEventListener(EV_PLAY_CHAPTER, requestIntro);
      }, container);
      return () => { context.revert(); container.style.removeProperty("visibility"); };
    });
    ScrollTrigger.refresh();
    return () => {
      disposed = true;
      if (animationURL) URL.revokeObjectURL(animationURL);
      media.revert();
      disposeDemo();
      demo.replaceChildren();
    };
  }, []);

  return (
    <section ref={section} id="projectmix" className="pm-wrap relative isolate" aria-label="Projectmix" data-lead={reduced ? 0 : 0.6}>
      <div ref={transitionRef} className="pm-transition" aria-hidden="true">
        <div className="pm-transition-wash" />
        <div className="pm-transition-center">
          <div className="pm-transition-mark">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/projectmix-transition-hold.png" alt="" width={1000} height={1000} loading="eager" decoding="async" />
          </div>
        </div>
      </div>
      <div ref={host} className="pm-tour-canvas" />
    </section>
  );
}
