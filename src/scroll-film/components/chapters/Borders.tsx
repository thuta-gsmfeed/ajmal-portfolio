"use client";

import dynamic from "next/dynamic";
import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { Lines, Words } from "@/scroll-film/components/Kinetic";
import { BORDERS } from "@/scroll-film/lib/data";

const Globe = dynamic(() => import("@/components/three/CoolmixShippingGlobe").then((module) => module.CoolmixShippingGlobe), { ssr: false });

const LEN = 5.5;
// Move a constant-width feather upward instead of squeezing it into a hard edge.
const REVEAL_MASK = "linear-gradient(to bottom, transparent var(--b-edge, 0%), rgba(0,0,0,.01) calc(var(--b-edge, 0%) + 7%), rgba(0,0,0,.05) calc(var(--b-edge, 0%) + 14%), rgba(0,0,0,.16) calc(var(--b-edge, 0%) + 22%), rgba(0,0,0,.5) calc(var(--b-edge, 0%) + 34%), rgba(0,0,0,.84) calc(var(--b-edge, 0%) + 46%), rgba(0,0,0,.97) calc(var(--b-edge, 0%) + 54%), #000 calc(var(--b-edge, 0%) + 60%))";

const script = (
  <>
    <h2>{BORDERS.title.join(" ")}</h2>
    <h3>{BORDERS.head}</h3>
    <p>{BORDERS.lead}</p>
    {BORDERS.body.map((p) => (
      <p key={p}>{p}</p>
    ))}
    <p>{BORDERS.close.join(" ")}</p>
  </>
);

export default function Borders({ reduced }: { reduced: boolean }) {
  const build = ({ tl, q, stage }: BuildCtx) => {
    // Lift the scene from below while the globe travels in from the right.
    tl.set(stage, { contain: "layout", overflow: "visible", backgroundColor: "transparent" }, 0);
    tl.fromTo(stage, { yPercent: 100 },
      { yPercent: 0, duration: 1.1, ease: "sine.inOut" }, 0);
    // Only feather the background. The globe and copy remain fully opaque
    // above it, so the outgoing white scene cannot wash out the globe.
    tl.fromTo(q(".b-reveal-background"), { "--b-edge": "0%" },
      { "--b-edge": "-60%", duration: 1.25, ease: "sine.inOut" }, 1.1);
    tl.fromTo(q(".b-globe"), { xPercent: 110, scale: 0.94 },
      { xPercent: 0, scale: 1, duration: 1.3, ease: "power3.out" }, 0)
      .fromTo(q(".b-title .ln"), { yPercent: 118 }, { yPercent: 0, duration: 0.5, stagger: 0.1, ease: "power4.out" }, 0.9)
      .fromTo(q(".b-s1 > *"), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.1, ease: "power2.out" }, 1.25)
      .to(q(".b-s1"), { opacity: 0, y: -16, duration: 0.2, ease: "power1.in" }, 2.3)
      .fromTo(q(".b-s2 .w"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.14, stagger: 0.018, ease: "power2.out" }, 2.5)
      .to(q(".b-s2"), { opacity: 0, y: -16, duration: 0.2, ease: "power1.in" }, 3.3)
      .fromTo(q(".b-s3 .w"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.14, stagger: 0.018, ease: "power2.out" }, 3.45)
      .to(q(".b-s3"), { opacity: 0, y: -16, duration: 0.2, ease: "power1.in" }, 4.25)
      .fromTo(q(".b-close .ln"), { yPercent: 118 }, { yPercent: 0, duration: 0.45, stagger: 0.1, ease: "power4.out" }, 4.4);
  };

  return (
    <Chapter id="borders" label="Built Across Borders" len={LEN} lead={1.75} enter="custom" reduced={reduced} sr={script} build={build} stageClassName="bg-transparent">
      <div className="b-surface absolute inset-0 overflow-hidden bg-white">
      <div aria-hidden="true" className="b-reveal-background pointer-events-none absolute inset-0 bg-ink" style={{
        maskImage: REVEAL_MASK,
        WebkitMaskImage: REVEAL_MASK,
        maskRepeat: "no-repeat",
      }} />
      <div
        className="borders-shipping-globe absolute right-[-7vw] top-1/2 aspect-square h-[min(108vh,68vw)] -translate-y-1/2 max-md:right-auto max-md:left-1/2 max-md:top-[-7svh] max-md:h-auto max-md:w-[128vw] max-md:-translate-x-1/2 max-md:translate-y-0"
      >
        {/* Keep animated transforms separate from the responsive centering transform. */}
        <div className="b-globe absolute inset-0 will-change-transform">
          <Globe />
        </div>
      </div>

      <div className="pointer-events-none absolute inset-y-0 left-[calc(var(--pad)+1.6vw)] flex w-[min(40vw,620px)] flex-col justify-center max-md:inset-x-5 max-md:bottom-[5svh] max-md:top-auto max-md:h-[44svh] max-md:w-auto max-md:justify-start">
        <h2 className="b-title font-display text-[clamp(46px,6.8vw,136px)] leading-[0.93] max-md:text-[13.5vw]">
          <Lines lines={[BORDERS.title[0], <em key="b" className="text-ember">{BORDERS.title[1]}</em>]} />
        </h2>

        <div className="relative grid mt-[clamp(22px,4.4vh,48px)] max-md:mt-5">
          <div className="b-s1 col-start-1 row-start-1 self-start">
            <p className="font-display text-[clamp(24px,2.3vw,40px)] leading-[1.1]">{BORDERS.head}</p>
            <p className="mt-[0.7em] max-w-[34ch] text-[clamp(15px,1.2vw,20px)] leading-[1.55] text-bone/75">{BORDERS.lead}</p>
          </div>
          {BORDERS.body.map((p, i) => (
            <p key={i} className={`b-s${i + 2} col-start-1 row-start-1 self-start max-w-[36ch] text-[clamp(16px,1.36vw,23px)] leading-[1.5] text-bone/90`}>
              <Words text={p.replace(/ (\S+)$/, "\u00a0$1")} />
            </p>
          ))}
          <p className="b-close font-display col-start-1 row-start-1 self-start text-[clamp(30px,3.5vw,62px)] italic leading-[1.02]">
            <Lines lines={BORDERS.close} />
          </p>
        </div>

      </div>
      </div>
    </Chapter>
  );
}
