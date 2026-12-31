"use client";

import { useRef } from "react";
import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { Chars, Words } from "@/scroll-film/components/Kinetic";
import ScrubVideo, { type ScrubHandle } from "@/scroll-film/components/ScrubVideo";
import { FOUNDER } from "@/scroll-film/lib/data";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";
import { norm } from "@/scroll-film/lib/gsap";

const LEN = 7;
const VIDEO_DURATION = 19.042;
// First gesture stops at the standing pose; the next resumes the walk.
const STANDING_TIME = 10;
const STANDING_SCREEN = 3.2;
const STOPS = [{ t: 0, end: STANDING_TIME + 0.045 }, { t: STANDING_TIME, end: VIDEO_DURATION }];
const founderTime = (screen: number) => screen <= STANDING_SCREEN
  ? STANDING_TIME * norm(screen, 0.3, STANDING_SCREEN)
  : STANDING_TIME + (VIDEO_DURATION - STANDING_TIME) * norm(screen, STANDING_SCREEN, 6.3);
const founderScreen = (time: number) => time <= STANDING_TIME
  ? 0.3 + time / STANDING_TIME * (STANDING_SCREEN - 0.3)
  : STANDING_SCREEN + (time - STANDING_TIME) / (VIDEO_DURATION - STANDING_TIME) * (6.3 - STANDING_SCREEN);
const NAME_START = founderScreen(7);
const NAME_DURATION = founderScreen(10) - NAME_START;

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
  useCountryPlayback(reduced, STOPS, founderTime, founderScreen, 0.3, 6.3, 6.3, undefined, 6.3, "founder", 0, STANDING_TIME);
  const film = useRef<ScrubHandle>(null);

  const build = ({ tl, q, stage, mobile }: BuildCtx) => {
    tl.fromTo(stage, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power1.inOut" }, 0)
      .fromTo(q(".f-media"), { scale: mobile ? 1 : 1.12 }, { scale: mobile ? 1 : 1.035, duration: LEN }, 0)
      // Reveal from video 00:07 to 00:10, then hold until the next gesture.
      .fromTo(q(".f-name .ch"), { yPercent: 140 }, { yPercent: 0, duration: NAME_DURATION * 0.55, stagger: { amount: NAME_DURATION * 0.45 }, ease: "power4.out" }, NAME_START)
      .fromTo(q(".f-roles"), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: NAME_DURATION * 0.45, ease: "power2.out" }, NAME_START + NAME_DURATION * 0.55)
      .to(q(".f-name .ch"), { yPercent: -150, duration: 0.4, stagger: 0.02, ease: "power3.in" }, STANDING_SCREEN + 0.02)
      .to(q(".f-roles"), { opacity: 0, duration: 0.25 }, STANDING_SCREEN + 0.1)
      .fromTo(q(".f-quote-shadow"), { opacity: 0 }, { opacity: 1, duration: 0.7, ease: "sine.inOut" }, STANDING_SCREEN + 0.02)
      .fromTo(q(".f-credit"), { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.3, ease: "power2.out" }, STANDING_SCREEN + 0.7)
      .fromTo(q(".f-quote .w"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.22, stagger: 0.035, ease: "power2.out" }, STANDING_SCREEN + 0.8);
  };

  return (
    <Chapter
      id="founder"
      label={`${FOUNDER.first} ${FOUNDER.last}, founder`}
      len={LEN}
      lead={0.3}
      overlap={1.75}
      enter="custom"
      reduced={reduced}
      still="/media/founder-last.jpg"
      sr={script}
      build={build}
      onProgress={(s) => film.current?.seek(founderTime(s))}
    >
      <div data-depth="24" className="f-media absolute inset-0 will-change-transform max-md:bottom-auto max-md:h-[65svh]">
        <ScrubVideo ref={film} name="founder" className="absolute inset-0 h-full w-full" mobilePosition="80% 50%" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(6,6,6,.5)_0%,rgba(6,6,6,0)_55%)] max-md:bg-[linear-gradient(0deg,#060606_0%,rgba(6,6,6,0)_16%)]" />
      </div>

      <div aria-hidden="true" className="f-quote-shadow pointer-events-none absolute inset-0 opacity-0 bg-[linear-gradient(90deg,rgba(0,0,0,.78)_0%,rgba(0,0,0,.58)_30%,rgba(0,0,0,.15)_52%,transparent_70%)] max-md:bg-[linear-gradient(0deg,rgba(0,0,0,.9)_0%,rgba(0,0,0,.75)_38%,transparent_70%)]" />

      <div data-depth="-12" className="absolute left-[calc(var(--pad)+1.6vw)] top-[22vh] grid w-max max-w-[calc(100vw-48px)] text-white max-md:left-5 max-md:top-[67svh]">
        <p className="f-name font-display whitespace-nowrap text-[clamp(46px,7.2vw,146px)] uppercase leading-[1.12] max-md:text-[18vw] max-md:leading-[1.04]">
          <span className="ln-mask f-name-line"><Chars text={FOUNDER.first} /></span>{" "}
          <span className="ln-mask f-name-line"><Chars text={FOUNDER.last} /></span>
        </p>
        <p className="f-roles mt-[clamp(10px,1.5vh,16px)] flex w-max items-center gap-[0.8em] whitespace-nowrap font-mono text-[clamp(12px,0.98vw,20px)] uppercase leading-normal tracking-[0.04em] max-md:gap-[0.5em] max-md:text-[2.5vw]" aria-label={FOUNDER.roles}>
          <span>Entrepreneur</span><span aria-hidden="true">·</span>
          <span>Business Builder</span><span aria-hidden="true">·</span>
          <span>Founder</span>
        </p>
      </div>

      <div className="absolute left-[calc(var(--pad)+1.6vw)] top-1/2 -translate-y-1/2 w-[min(37vw,600px)] max-md:inset-x-5 max-md:top-[67svh] max-md:w-auto max-md:translate-y-0">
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
