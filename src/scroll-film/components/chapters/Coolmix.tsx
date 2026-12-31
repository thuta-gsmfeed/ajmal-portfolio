"use client";

import { useRef } from "react";
import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { Lines } from "@/scroll-film/components/Kinetic";
import PackingScene from "@/scroll-film/components/PackingScene";
import { PHONE_QUERY, PORTRAIT_SCRUB_QUERY } from "@/scroll-film/lib/media-loader";
import { PACK, PACK_INTRO } from "@/scroll-film/lib/data";
import { norm } from "@/scroll-film/lib/gsap";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";

const LEN = 9.5;
const DUR = 14.3;
const F0 = 0.7;
const F1 = 6.3;
// Carry the finished pallet into Logistics' fully visible first frame.
const PALLET_LANDING = 9;
const HANDOFF_STOPS = [{ t: F1, end: PALLET_LANDING + 0.045 }];
const identity = (value: number) => value;
const handoffDuration = () => 4;
const CAPTION_LINES: Record<string, string[]> = {
  "Apple at scale.": [
    "From brand-new to premium pre-owned devices,",
    "we supply Apple products to businesses worldwide.",
  ],
  "Built on trust.": [
    "Since 2014, Coolmix has built long-term relationships",
    "with trading partners around the world.",
  ],
};
/** film seconds → viewports */
const at = (t: number) => F0 + (Math.min(t, DUR) / DUR) * (F1 - F0);

const script = (
  <>
    <h2>Coolmix — Apple wholesale, packed and ready</h2>
    <p>{PACK_INTRO}</p>
    {PACK.map((s) => (
      <div key={s.h.join(" ")}>
        <h3>{s.h.join(" ")}</h3>
        <p>{s.p}</p>
      </div>
    ))}
  </>
);

export default function Coolmix({ reduced }: { reduced: boolean }) {
  useCountryPlayback(reduced, HANDOFF_STOPS, identity, identity, F1, PALLET_LANDING, PALLET_LANDING, handoffDuration, PALLET_LANDING, "coolmix", F1 - 0.15);
  const packingProgress = useRef(0);
  const handoff = useRef(0);

  const build = ({ tl, q, stage, mobile }: BuildCtx) => {
    // The preceding chapter carries its original logo here before this stage appears.
    tl.fromTo(stage, { opacity: 0 }, { opacity: 1, duration: 0.01 }, 0.95);
    tl.fromTo(q(".p-scene"), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.95);
    tl.fromTo(q(".p-tagline"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.2, ease: "power3.out" }, 1.0)
      .to(q(".p-intro"), { opacity: 0, y: -20, ...(mobile ? {} : { filter: "blur(8px)" }), duration: 0.25, ease: "power1.in" }, at(PACK[0].a) - 0.3);

    q(".p-cap").forEach((el, i) => {
      const s = PACK[i];
      const a = at(s.a);
      tl.fromTo(el.querySelectorAll(".ln"), { yPercent: 118 }, { yPercent: 0, duration: 0.4, stagger: 0.08, ease: "power4.out" }, a)
        .fromTo(el.querySelectorAll(".p-fade"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.08, ease: "power2.out" }, a + 0.14);
      if (s.b < DUR) tl.to(el, { opacity: 0, y: -22, ...(mobile ? {} : { filter: "blur(8px)" }), duration: 0.16, ease: "power1.in" }, at(s.b) - 0.14);
    });
    // Finish packing, pause on the pallet, then zoom into the truck's first frame.
    tl.to(q(".p-cap"), { opacity: 0, duration: 0.3 }, 6.6)
      .fromTo(q(".p-handoff"), { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power1.inOut" }, 7.9)
      // The first logistics frame covers the scene before it is removed.
      .set(q(".p-scene"), { opacity: 0 }, 8.36);
  };

  const onProgress = (s: number, { stage }: BuildCtx) => {
    stage.style.pointerEvents = s >= 0.95 ? "auto" : "none";
    packingProgress.current = norm(s, F0, F1);
    handoff.current = norm(s, 6.7, 7.85);
  };

  return (
    <Chapter
      id="coolmix"
      enter="none"
      overlap={2}
      label="Coolmix — In stock. In bulk."
      len={LEN}
      lead={1.25}
      reduced={reduced}
      still="/media/pack-last.jpg"
      sr={script}
      build={build}
      onProgress={onProgress}
      stageClassName="!bg-black"
    >
      <div className="p-scene absolute inset-0">
        <PackingScene progress={packingProgress} handoff={handoff} />
      </div>
      <picture>
        <source media={PHONE_QUERY} srcSet="/media/scrub/poster-v2/truck.webp" />
        <source media={PORTRAIT_SCRUB_QUERY} srcSet="/media/scrub/poster-v1/truck.webp" />
        <img src="/media/truck-v4-poster.jpg" alt="" loading="lazy" decoding="async" aria-hidden="true" className="p-handoff pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 max-md:h-[65svh]" />
      </picture>

      <div className="p-intro absolute w-[clamp(220px,23vw,390px)] left-[calc(var(--pad)+1.6vw)] top-1/2 -translate-y-1/2 max-md:inset-x-6 max-md:top-[72svh] max-md:w-auto max-md:translate-y-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/coolmix-supplied-white.svg" alt="coolmix" className="p-logo block h-auto w-full origin-center" />
        <p className="p-tagline mt-[clamp(18px,3vh,34px)] w-max max-w-[calc(100vw-48px)] whitespace-nowrap text-[clamp(15px,1.15vw,19px)] leading-[1.55] text-ash max-md:whitespace-normal">{PACK_INTRO.replace("since ", "since\u00a0")}</p>
      </div>

      <div className="p-captions absolute left-[calc(var(--pad)+1.6vw)] top-1/2 w-[min(40vw,640px)] -translate-y-1/2 max-md:inset-x-6 max-md:top-[72svh] max-md:w-auto max-md:translate-y-0">
        {PACK.map((s, i) => (
          <div key={i} className="p-cap absolute left-0 top-0 w-full -translate-y-1/2 will-change-transform max-md:translate-y-0">
            <h3 className="font-display text-[clamp(44px,6.2vw,124px)] leading-[0.94] max-md:text-[clamp(32px,8vw,48px)]">
              <Lines lines={s.h} />
            </h3>
            <p className={`p-fade mt-[clamp(14px,2.6vh,30px)] ${CAPTION_LINES[s.h.join(" ")] ? "max-w-full" : "max-w-[34ch] text-pretty"} text-[clamp(15px,1.15vw,19px)] leading-[1.55] text-ash`}>
              {CAPTION_LINES[s.h.join(" ")]?.map((line, index) => (
                <span key={line} className="md:block">
                  {index > 0 && <span className="md:hidden"> </span>}
                  {line.replace(/long-term/g, "long\u2011term").replace(/ (\S+)$/, "\u00a0$1")}
                </span>
              )) ?? s.p.replace(/ (\S+)$/, "\u00a0$1")}
            </p>
            {s.link && (
              <a href="https://coolmix.eu" target="_blank" rel="noopener noreferrer" className="p-fade eyebrow mt-[clamp(14px,2.4vh,26px)] flex w-fit items-center gap-3 text-coolmix hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coolmix">
                {s.link} <span aria-hidden="true">→</span>
              </a>
            )}
          </div>
        ))}
      </div>

    </Chapter>
  );
}
