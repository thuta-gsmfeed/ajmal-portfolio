"use client";

import { useRef } from "react";
import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { Chars, Words } from "@/scroll-film/components/Kinetic";
import ScrubVideo, { type ScrubHandle } from "@/scroll-film/components/ScrubVideo";
import { FOUNDER } from "@/scroll-film/lib/data";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";
import { norm } from "@/scroll-film/lib/gsap";

const LEN = 7;
const STOPS = [{ t: 0 }, { t: 8.5, end: 22 }];
const founderTime = (screen: number) => 22 * norm(screen, 0.3, 6.3);
const founderScreen = (time: number) => 0.3 + (time / 22) * 6;

const script = (
  <>
    <h2>
      {FOUNDER.first} {FOUNDER.last}
    </h2>
    <p>
      <strong>{FOUNDER.roles}</strong>
    </p>
    <p>“{FOUNDER.quote}”</p>
  </>
);

export default function Founder({ reduced }: { reduced: boolean }) {
  useCountryPlayback(reduced, STOPS, founderTime, founderScreen, 0.3, 6.3, 6.3, undefined, 6.3, "founder");
  const film = useRef<ScrubHandle>(null);

  const build = ({ tl, q, stage }: BuildCtx) => {
    tl.fromTo(stage, { opacity: 0 }, { opacity: 1, duration: 0.65, ease: "power1.inOut" }, 0)
      .fromTo(q(".f-media"), { scale: 1.12 }, { scale: 1.035, duration: LEN }, 0)
      // the car door opens — the name arrives with him
      .fromTo(q(".f-name .ch"), { yPercent: 140 }, { yPercent: 0, duration: 0.55, stagger: 0.04, ease: "power4.out" }, 1.1)
      .fromTo(q(".f-roles"), { opacity: 0, letterSpacing: "0.5em" }, { opacity: 1, letterSpacing: "0.22em", duration: 0.45, ease: "power2.out" }, 2.1)
      // he sits — the name gives way to what he says
      .to(q(".f-name .ch"), { yPercent: -150, duration: 0.4, stagger: 0.02, ease: "power3.in" }, 4.2)
      .to(q(".f-roles"), { opacity: 0, duration: 0.25 }, 4.3)
      .fromTo(q(".f-credit"), { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.3, ease: "power2.out" }, 4.75)
      .fromTo(q(".f-quote .w"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.22, stagger: 0.035, ease: "power2.out" }, 4.85);
  };

  return (
    <Chapter
      id="founder"
      label={`${FOUNDER.first} ${FOUNDER.last}, founder`}
      len={LEN}
      overlap={1.75}
      enter="custom"
      reduced={reduced}
      still="/media/founder-last.jpg"
      sr={script}
      build={build}
      onProgress={(s) => film.current?.seek(founderTime(s))}
    >
      <div data-depth="24" className="f-media absolute inset-0 will-change-transform max-md:bottom-auto max-md:h-[56svh]">
        <ScrubVideo ref={film} name="founder" className="absolute inset-0 h-full w-full" mobilePosition="80% 50%" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(6,6,6,.5)_0%,rgba(6,6,6,0)_55%)] max-md:bg-[linear-gradient(0deg,#060606_2%,rgba(6,6,6,0)_40%)]" />
      </div>

      <div data-depth="-12" className="absolute left-[calc(var(--pad)+1.6vw)] top-[13vh] max-md:left-5 max-md:top-[55svh]">
        <p className="f-name font-display text-[clamp(64px,10.4vw,210px)] uppercase leading-[0.84] tracking-[-0.025em] max-md:text-[19.5vw]">
          <span className="ln-mask">
            <Chars text={FOUNDER.first} />
          </span>
          <span className="ln-mask">
            <Chars text={FOUNDER.last} />
          </span>
        </p>
        <p className="f-roles eyebrow mt-[clamp(14px,2.4vh,26px)] text-bone/75 max-md:text-[9.5px]">{FOUNDER.roles}</p>
      </div>

      <div className="absolute left-[calc(var(--pad)+1.6vw)] top-[30vh] w-[min(37vw,600px)] max-md:inset-x-5 max-md:top-[58svh] max-md:w-auto">
        <p className="f-credit eyebrow mb-[1.6em] flex items-center gap-3 text-ember">
          <span>
            {FOUNDER.first} {FOUNDER.last}
          </span>
          <span className="h-px w-6 bg-ember/60" />
          <span className="text-bone/60">Founder</span>
        </p>
        <p className="f-quote font-display text-[clamp(22px,2.5vw,44px)] leading-[1.14] max-md:text-[clamp(20px,5.8vw,26px)]">
          <Words text={`“${FOUNDER.quote}”`} />
        </p>
      </div>
    </Chapter>
  );
}
