"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { preloadShippingGlobe } from "@/components/three/shipping-globe-loader";
import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { Lines, Words } from "@/scroll-film/components/Kinetic";
import { BORDERS } from "@/scroll-film/lib/data";

const Globe = dynamic(() => import("@/components/three/CoolmixShippingGlobe").then((module) => module.CoolmixShippingGlobe), { ssr: false });

const LEN = 5.5;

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
  const globeHost = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const host = globeHost.current;
    if (!host || reduced) return;
    if (!("IntersectionObserver" in window)) {
      setLoaded(true);
      return;
    }
    // Fetch during Projectmix, then initialize several screens before the reveal.
    const warm = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      preloadShippingGlobe();
      warm.disconnect();
    }, { rootMargin: "100% 0px" });
    warm.observe(document.getElementById("projectmix") || host);
    const mount = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setLoaded(true);
      mount.disconnect();
    }, { rootMargin: "300% 0px" });
    mount.observe(host);
    return () => { warm.disconnect(); mount.disconnect(); };
  }, [reduced]);
  const build = ({ tl, q, stage }: BuildCtx) => {
    // Sweep the actual globe scene across the product tour with an angled edge.
    tl.fromTo(stage,
      { clipPath: "polygon(110% 0%, 110% 0%, 110% 100%, 100% 100%)" },
      { clipPath: "polygon(0% 0%, 110% 0%, 110% 100%, -10% 100%)", duration: 0.9, ease: "power2.inOut" }, 0);
    tl.fromTo(q(".b-globe"), { scale: 1.12, opacity: 1 }, { scale: 1, opacity: 1, duration: 1.2, ease: "power2.out" }, 0)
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
    <Chapter id="borders" label="Built Across Borders" len={LEN} enter="custom" reduced={reduced} sr={script} build={build}>
      <div
        ref={globeHost}
        className="borders-shipping-globe b-globe absolute right-[-7vw] top-1/2 aspect-square h-[min(108vh,68vw)] -translate-y-1/2 will-change-transform max-md:right-auto max-md:left-1/2 max-md:top-[-7svh] max-md:h-auto max-md:w-[128vw] max-md:-translate-x-1/2 max-md:translate-y-0"
      >
        {loaded && <Globe />}
      </div>

      <div className="pointer-events-none absolute inset-y-0 left-[calc(var(--pad)+1.6vw)] flex w-[min(40vw,620px)] flex-col justify-center max-md:inset-x-5 max-md:bottom-[5svh] max-md:top-auto max-md:h-[44svh] max-md:w-auto max-md:justify-start">
        <h2 className="b-title font-display text-[clamp(46px,6.8vw,136px)] leading-[0.93] max-md:text-[13.5vw]">
          <Lines lines={[BORDERS.title[0], <em key="b" className="text-ember">{BORDERS.title[1]}</em>]} />
        </h2>

        <div className="relative mt-[clamp(22px,4.4vh,48px)] h-[24vh] max-md:mt-5">
          <div className="b-s1 absolute inset-x-0 top-0">
            <p className="font-display text-[clamp(24px,2.3vw,40px)] leading-[1.1]">{BORDERS.head}</p>
            <p className="mt-[0.7em] max-w-[34ch] text-[clamp(15px,1.2vw,20px)] leading-[1.55] text-bone/75">{BORDERS.lead}</p>
          </div>
          {BORDERS.body.map((p, i) => (
            <p key={i} className={`b-s${i + 2} absolute inset-x-0 top-0 max-w-[36ch] text-[clamp(16px,1.36vw,23px)] leading-[1.5] text-bone/90`}>
              <Words text={p} />
            </p>
          ))}
          <p className="b-close font-display absolute inset-x-0 top-0 text-[clamp(30px,3.5vw,62px)] italic leading-[1.02]">
            <Lines lines={BORDERS.close} />
          </p>
        </div>

      </div>

      <p className="eyebrow pointer-events-none absolute bottom-[clamp(16px,2.6vh,28px)] right-[calc(var(--pad)+4vw)] text-bone/[0.45] max-md:hidden">Drag to turn the globe</p>
    </Chapter>
  );
}
