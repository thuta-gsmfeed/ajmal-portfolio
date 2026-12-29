"use client";

import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { GSM } from "@/scroll-film/lib/data";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";

const LEN = 3.25;
const INTRO_START = -0.45;
const INTRO_END = 2.1;
const INTRO_STOPS = [{ t: INTRO_START, end: INTRO_END + 0.045 }];
const identity = (value: number) => value;
const introDuration = () => 2.4;
const script = <><h2>gsmfeed</h2><p>{GSM.tagline}</p></>;

export default function Gsmfeed({ reduced }: { reduced: boolean }) {
  useCountryPlayback(reduced, INTRO_STOPS, identity, identity, INTRO_START, INTRO_END, INTRO_END, introDuration, INTRO_END, "gsmfeed", INTRO_START);
  const build = ({ tl, q }: BuildCtx) => {
    tl.set(q(".g-intro-background"), { opacity: 1 }, 0);
    // Zoom into the solid vertical stroke of the central f.
    tl.fromTo(q(".g-logo"), { scale: 300, transformOrigin: "48.79% 60.63%" },
      { scale: 1, duration: 1.3, ease: "expo.out" }, 0.2);
    tl.fromTo(q(".g-tagline"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" }, 1.35);
    // The tour owns the shared camera-pan handoff.
    tl.to({}, { duration: LEN - 2.1 }, 2.1);

  };
  return (
    <Chapter id="gsmfeed" label="gsmfeed — Connect. Trade. Grow." len={LEN} lead={2.1} enter="none" build={build}
      reduced={reduced} sr={script}
      stageClassName="!bg-black">
      <div className="g-intro-background absolute inset-0 z-10 bg-black opacity-0">
        <div className="gsmfeed-background g-pan-sky absolute inset-y-0 left-0" />
        <div className="g-content absolute inset-0 flex flex-col items-center justify-center gap-6 px-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/gsmfeed-supplied-white.svg" alt="gsmfeed" className="g-logo h-auto w-[min(36vw,480px)] brightness-0 invert max-md:w-[64vw]" />
          <p className="g-tagline font-mono text-[clamp(14px,1.3vw,24px)] uppercase tracking-[0.2em] text-white">{GSM.tagline}</p>
        </div>
      </div>
    </Chapter>
  );
}
