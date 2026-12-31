"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type BuildCtx = {
  /** Scrubbed timeline. One unit of time = one viewport of scroll. */
  tl: gsap.core.Timeline;
  q: ReturnType<typeof gsap.utils.selector>;
  len: number;
  mobile: boolean;
  stage: HTMLDivElement;
};

type Props = {
  id: string;
  label: string;
  /** Pinned length in viewports. The first is the transition in, the last is
   *  spent underneath the next chapter's transition. */
  len: number;
  first?: boolean;
  /** Timeline position shown when this chapter is selected in the rail. */
  lead?: number;
  overlap?: number;
  interactive?: boolean;
  /** How this scene arrives over the previous one. */
  enter?: "none" | "fade" | "iris" | "custom";
  irisAt?: string;
  reduced: boolean;
  /** Still used for the reduced-motion edition. */
  still?: string;
  /** Semantic script of the scene for assistive tech (and reduced motion). */
  sr: ReactNode;
  build?: (ctx: BuildCtx) => void;
  /** Called every scroll update with the position in viewports. */
  onProgress?: (screens: number, ctx: BuildCtx) => void;
  stageClassName?: string;
  /** Accessible controls rendered alongside the decorative scene. */
  controls?: ReactNode;
  children: ReactNode;
};

/**
 * A sticky full-screen scene. The default handoff starts after the preceding
 * timeline completes; explicit shared-element transitions can overlap earlier.
 */
export default function Chapter({
  id,
  label,
  len,
  first = false,
  lead = 1,
  overlap = 1,
  interactive = false,
  enter = "fade",
  irisAt = "50% 50%",
  reduced,
  still,
  sr,
  build,
  onProgress,
  stageClassName = "",
  controls,
  children,
}: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const buildRef = useRef(build);
  const progressRef = useRef(onProgress);
  useEffect(() => {
    buildRef.current = build;
    progressRef.current = onProgress;
  });

  useIsoLayoutEffect(() => {
    if (reduced) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    const mm = gsap.matchMedia();
    mm.add({ mobile: "(max-width: 767px)", desktop: "(min-width: 768px)" }, (c) => {
      const mobile = !!c.conditions?.mobile;
      const q = gsap.utils.selector(stage);
      const ctx = { q, len, mobile, stage } as BuildCtx;

      const cleanups: Array<() => void> = [];

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        // Media and copy follow the same eased playhead, including its settle
        // after the last scroll event. Do not ease each video seek a second time.
        onUpdate: () => progressRef.current?.(ctx.tl.time(), ctx),
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.45,
          onRefresh: (self) => progressRef.current?.(self.progress * len, ctx),
        },
      });
      ctx.tl = tl;

      if (enter === "iris") {
        gsap.fromTo(
          q(".chapter-iris"),
          { clipPath: `circle(0% at ${irisAt})` },
          {
            clipPath: `circle(150% at ${irisAt})`,
            ease: "power1.inOut",
            scrollTrigger: {
              trigger: section,
              start: "top top",
              end: () => `+=${stage.offsetHeight * 0.65}`,
              scrub: true,
            },
          },
        );
      } else if (enter === "fade") {
        // Keep the stage opaque: fading opacity would expose the previous chapter.
        if (mobile) {
          const shade = q(".chapter-shade");
          tl.fromTo(shade, { opacity: 1 }, { opacity: 0, duration: 0.65, ease: "power1.inOut" }, 0);
        } else tl.fromTo(stage, { filter: "brightness(0)" }, { filter: "brightness(1)", duration: 0.65, ease: "power1.inOut" }, 0);
      }

      buildRef.current?.(ctx);
      tl.set({}, {}, len);

      // Camera drift: layers marked data-depth lean a few pixels against the
      // pointer, deeper layers less, so the frame never feels locked off.
      const layers = q("[data-depth]") as HTMLElement[];
      if (!mobile && layers.length && window.matchMedia("(pointer: fine)").matches) {
        const movers = layers.map((el) => ({
          depth: Number(el.dataset.depth),
          x: gsap.quickTo(el, "x", { duration: 1.1, ease: "power3.out" }),
          y: gsap.quickTo(el, "y", { duration: 1.1, ease: "power3.out" }),
        }));
        const drift = (e: PointerEvent) => {
          if (stage.style.visibility === "hidden") return;
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          movers.forEach((m) => {
            m.x(-nx * m.depth);
            m.y(-ny * m.depth);
          });
        };
        window.addEventListener("pointermove", drift, { passive: true });
        cleanups.push(() => window.removeEventListener("pointermove", drift));
      }

      if (!first) {
        const show = (on: boolean) => {
          stage.style.visibility = on ? "visible" : "hidden";
        };
        ScrollTrigger.create({
          trigger: section,
          start: "top top",
          end: "bottom top",
          onToggle: (self) => show(self.isActive),
          onRefresh: (self) => show(self.isActive),
        });
      }

      return () => cleanups.forEach((fn) => fn());
    });

    return () => mm.revert();
  }, [reduced, len, first, enter, irisAt]);

  if (reduced) {
    return (
      <section id={id} ref={sectionRef} aria-label={label} className="relative min-h-svh overflow-hidden bg-ink">
        {still && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={still} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-[0.45]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/70" />
        <div className="reduced-copy relative z-10 mx-auto flex min-h-svh max-w-3xl flex-col justify-center gap-5 px-6 py-28">
          {sr}
        </div>
      </section>
    );
  }

  return (
    <section
      id={id}
      ref={sectionRef}
      aria-label={label}
      data-chapter
      data-lead={first ? 0 : lead}
      className="relative"
      style={{
        height: `calc(${len + 1} * 100svh)`,
        marginTop: first ? undefined : `calc(-${overlap} * 100svh)`,
      }}
    >
      {!interactive && <div className="sr-script sr-only">{sr}</div>}
      <div
        ref={stageRef}
        aria-hidden={interactive || controls ? undefined : true}
        className={`stage sticky top-0 h-svh w-full overflow-hidden ${stageClassName}`}
        style={{ ...(first ? {} : { visibility: "hidden" }), ...(enter === "iris" ? { background: "transparent" } : {}) }}
      >
        {enter === "iris" ? (
          // Clip an isolated, non-sticky surface so transformed image layers
          // cannot leave rectangular compositor edges outside the iris.
          <div className="chapter-iris absolute inset-0 isolate overflow-hidden bg-ink" style={{ clipPath: `circle(0% at ${irisAt})` }}>
            {controls && !interactive ? <div className="contents" aria-hidden="true">{children}</div> : children}
            {controls}
          </div>
        ) : (
          <>
            {controls && !interactive ? <div className="contents" aria-hidden="true">{children}</div> : children}
            {controls}
          </>
        )}
        {enter === "fade" && <div className="chapter-shade pointer-events-none absolute inset-0 z-40 bg-black md:hidden" aria-hidden="true" />}
      </div>
    </section>
  );
}
