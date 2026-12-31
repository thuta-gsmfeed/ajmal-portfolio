"use client";

import { useRef } from "react";
import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { Chars, Lines } from "@/scroll-film/components/Kinetic";
import ScrubVideo, { type ScrubHandle } from "@/scroll-film/components/ScrubVideo";
import { LOGISTICS } from "@/scroll-film/lib/data";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";
import { norm } from "@/scroll-film/lib/gsap";

// About three seconds of film per screen, close to Journey's average pace.
const LEN = 9;
const VIDEO_END = 20.864;
// Yachts begins one screen before the end; finish the film before that overlap.
const PLAY_END = LEN - 1.1;
const STOPS = [{ t: 0, end: VIDEO_END + 0.045 }];
const timeAt = (screen: number) => VIDEO_END * norm(screen, 1, PLAY_END);
const screenAt = (time: number) => 1 + (time / VIDEO_END) * (PLAY_END - 1);

const script = (
  <>
    <h2>Coolmix logistics — from our warehouse to yours</h2>
    <h3>{LOGISTICS.title}</h3>
    {LOGISTICS.lines.map((l) => (
      <p key={l}>{l}</p>
    ))}
  </>
);

export default function Logistics({ reduced }: { reduced: boolean }) {
  const film = useRef<ScrubHandle>(null);
  useCountryPlayback(reduced, STOPS, timeAt, screenAt, 1, PLAY_END, PLAY_END, undefined, PLAY_END, "logistics");

  const build = ({ tl, q, stage }: BuildCtx) => {
    tl.fromTo(stage, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power1.inOut" }, 0);
    tl.fromTo(q(".l-eyebrow"), { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.3, ease: "power2.out" }, 2.1)
      .fromTo(q(".l-scrim"), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 1.9)
      .fromTo(q(".l-rule"), { scaleY: 0 }, { scaleY: 1, duration: 0.5, ease: "power3.out" }, 2.1)
      .fromTo(q(".l-title .ln"), { yPercent: 118 }, { yPercent: 0, duration: 0.45, ease: "power4.out" }, 2.2)
      // typed, one character at a time, as the trucks pull out
      .fromTo(q(".l-type .ch"), { opacity: 0 }, { opacity: 1, duration: 0.02, stagger: 0.0135 }, 2.6)
      .to(q(".l-eyebrow, .l-rule, .l-title, .l-type"), { opacity: 0, y: -12, duration: 0.35, ease: "power1.inOut" }, LEN - 0.4);
  };

  return (
    <Chapter
      id="logistics"
      enter="none"
      overlap={2}
      label="Coolmix logistics"
      len={LEN}
      reduced={reduced}
      still="/media/truck-v4-last.jpg"
      sr={script}
      build={build}
      onProgress={(s) => film.current?.seek(timeAt(s))}
      stageClassName="!bg-black"
    >
      <div className="l-media absolute inset-0 max-md:bottom-auto max-md:h-[65svh]">
        <ScrubVideo ref={film} name="truck-v4" className="absolute inset-0 h-full w-full" mobilePosition="50% 50%" />
      </div>
      <div className="l-scrim absolute inset-0 bg-[linear-gradient(0deg,rgba(6,6,6,.86)_0%,rgba(6,6,6,.4)_30%,rgba(6,6,6,0)_56%)] max-md:hidden" />

      <div className="absolute bottom-[11vh] left-[calc(var(--pad)+1.6vw)] flex gap-[clamp(16px,1.6vw,30px)] max-md:inset-x-5 max-md:bottom-auto max-md:top-[67svh]">
        <span className="l-rule block w-px shrink-0 origin-top bg-coolmix" />
        <div>
          <p className="l-eyebrow eyebrow mb-[1.4em] text-bone/70">{LOGISTICS.eyebrow}</p>
          <h3 className="l-title font-display text-[clamp(38px,5.4vw,108px)] leading-[0.96] max-md:text-[11.5vw]">
            <Lines lines={[LOGISTICS.title]} />
          </h3>
          <p className="l-type mt-[clamp(14px,2.4vh,28px)] max-w-[46ch] text-[clamp(15px,1.25vw,21px)] leading-[1.6] text-bone/[0.85]">
            <Chars text={LOGISTICS.lines[0]} /> <br className="max-md:hidden" />
            <Chars text={LOGISTICS.lines[1]} />
          </p>
        </div>
      </div>
    </Chapter>
  );
}
