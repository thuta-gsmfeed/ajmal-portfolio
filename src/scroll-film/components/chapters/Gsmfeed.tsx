"use client";

import { useRef } from "react";
import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import ScrubVideo, { type ScrubHandle } from "@/scroll-film/components/ScrubVideo";
import { GSM } from "@/scroll-film/lib/data";
import { norm } from "@/scroll-film/lib/gsap";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";

const LEN = 3.5;
const START = 0.1;
const END = LEN - 0.3;
const VIDEO_END = 7.95;
const INTRO_STOPS = [{ t: 0, end: VIDEO_END }];
const timeAt = (screen: number) => VIDEO_END * norm(screen, START, END);
const screenAt = (time: number) => START + (time / VIDEO_END) * (END - START);
const script = <><h2>gsmfeed</h2><p>{GSM.tagline}</p></>;

export default function Gsmfeed({ reduced }: { reduced: boolean }) {
  const film = useRef<ScrubHandle>(null);
  // One gesture completes the intro and holds the logo before the tour handoff.
  useCountryPlayback(reduced, INTRO_STOPS, timeAt, screenAt, START, END, END, undefined, END, "gsmfeed");
  const build = ({ tl, q }: BuildCtx) => {
    tl.fromTo(q(".g-intro-video"), { opacity: 0 }, { opacity: 1, duration: 0.65, ease: "power2.inOut" }, 0.1);
    tl.fromTo(q(".g-cloud-a"), { opacity: 1, scale: 1.25 }, { opacity: 0, scale: 4.2, duration: 0.95, ease: "power2.in" }, 0)
      .fromTo(q(".g-cloud-b"), { opacity: 0.9, scale: 1.9 }, { opacity: 0, scale: 5.5, duration: 0.95, ease: "power2.in" }, 0.1)
      .fromTo(q(".g-white"), { opacity: 0.85 }, { opacity: 0, duration: 0.75 }, 0.15);
    // Finish fading while the sticky stage is still held in place.
    tl.to(q(".g-intro-video"), { opacity: 0, duration: LEN - END, ease: "sine.inOut" }, END);

  };
  return (
    <Chapter id="gsmfeed" label="gsmfeed — Connect. Trade. Grow." len={LEN} enter="none" build={build}
      reduced={reduced} still="/media/gsmfeed-intro-last.jpg" sr={script}
      onProgress={(screens) => film.current?.seek(timeAt(screens))}
      stageClassName="!bg-black">
      <div className="g-intro-video absolute inset-0 z-10 bg-black opacity-0">
        <ScrubVideo ref={film} name="gsmfeed-intro" className="absolute inset-0 h-full w-full" />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/media/clouds.webp" alt="" loading="lazy" decoding="async" aria-hidden="true" className="g-cloud-a pointer-events-none absolute inset-[-6%] h-[112%] w-[112%] max-w-none object-cover" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/media/clouds.webp" alt="" loading="lazy" decoding="async" aria-hidden="true" className="g-cloud-b pointer-events-none absolute inset-[-6%] h-[112%] w-[112%] max-w-none rotate-180 object-cover" />
      <div className="g-white pointer-events-none absolute inset-0 bg-[#dfe6ee]" />
    </Chapter>
  );
}
