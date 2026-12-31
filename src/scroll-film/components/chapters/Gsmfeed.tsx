"use client";

import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { GSM } from "@/scroll-film/lib/data";
import { gsap, norm } from "@/scroll-film/lib/gsap";
import { LOGO_PATHS, LOGO_WIDTH } from "@/scroll-film/lib/gsmfeed/logo-paths";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";

const LEN = 3.5;
// White closes over the pinned yacht, then the logo pulls back out of it.
const WHITE_START = 0.3;
const ZOOM_START = 0.75;
const ZOOM_END = 1.75;
const INTRO_START = -0.45;
const INTRO_END = 2.3;
const INTRO_STOPS = [{ t: INTRO_START, end: INTRO_END + 0.045 }];
// The solid stem of the central f, in logo units: its middle, and how far
// white reaches from there sideways and downwards.
const STEM = { x: 1908.8, y: 600, halfWidth: 60, reach: 78 };
const easeWhite = gsap.parseEase("sine.inOut");
const easeZoom = gsap.parseEase("sine.out");
const identity = (value: number) => value;
const introDuration = () => 2.4;
const script = <><h2>gsmfeed</h2><p>{GSM.tagline}</p></>;

/** Everything visible here follows one playhead, so no layer can lead another. */
function drawIntro(screen: number, stage: HTMLElement) {
  const part = (name: string) => stage.querySelector<HTMLElement | SVGElement>(name);
  const logo = part(".g-logo"), art = part(".g-zoom"), group = part(".g-zoom g");
  const white = part(".g-white"), sky = part(".g-pan-sky");
  if (!logo || !art || !group || !white || !sky) return;
  const zooming = screen >= ZOOM_START;
  const landed = screen >= ZOOM_END;
  white.style.opacity = zooming ? "0" : String(easeWhite(norm(screen, WHITE_START, ZOOM_START)));
  sky.style.visibility = zooming ? "inherit" : "hidden";
  art.style.visibility = zooming && !landed ? "inherit" : "hidden";
  logo.style.opacity = landed ? "1" : "0";
  if (!zooming || landed) return;

  const frame = stage.getBoundingClientRect(), box = logo.getBoundingClientRect();
  const end = box.width / LOGO_WIDTH;
  const x = box.left - frame.left + STEM.x * end, y = box.top - frame.top + STEM.y * end;
  // Start just large enough for the stem to fill this screen.
  const start = 1.08 * Math.max(Math.max(x, frame.width - x) / STEM.halfWidth, Math.max(y, frame.height - y) / STEM.reach);
  // Equal scroll changes the size by an equal ratio, which reads as steady travel.
  const scale = end * (start / end) ** (1 - easeZoom(norm(screen, ZOOM_START, ZOOM_END)));
  group.setAttribute("transform", `translate(${x} ${y}) scale(${scale}) translate(${-STEM.x} ${-STEM.y})`);
}

export default function Gsmfeed({ reduced }: { reduced: boolean }) {
  useCountryPlayback(reduced, INTRO_STOPS, identity, identity, INTRO_START, INTRO_END, INTRO_END, introDuration, INTRO_END, "gsmfeed", INTRO_START);
  const build = ({ tl, q }: BuildCtx) => {
    tl.fromTo(q(".g-tagline"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, 1.6);
    // The tour owns the shared camera-pan handoff.
  };
  return (
    <Chapter id="gsmfeed" label="gsmfeed — Connect. Trade. Grow." len={LEN} lead={INTRO_END} overlap={2} enter="none" build={build}
      onProgress={(screen, { stage }) => drawIntro(screen, stage)}
      reduced={reduced} sr={script}
      stageClassName="!bg-transparent">
      <div className="g-intro-background absolute inset-0 z-10">
        <div className="gsmfeed-background g-pan-sky invisible absolute inset-y-0 left-0" />
        <div className="g-white absolute inset-0 bg-white opacity-0" />
        <svg className="g-zoom invisible absolute inset-0 h-full w-full" aria-hidden="true">
          <g fill="#fff" stroke="#fff" strokeWidth={12} strokeLinejoin="round">
            {LOGO_PATHS.map((d) => <path key={d.slice(0, 24)} d={d} />)}
          </g>
        </svg>
        <div className="g-content absolute inset-0 flex flex-col items-center justify-center gap-6 px-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/gsmfeed-supplied-white.svg" alt="gsmfeed" className="g-logo h-auto w-[min(36vw,480px)] opacity-0 brightness-0 invert max-md:w-[64vw]" />
          <p className="g-tagline font-mono text-[clamp(14px,1.3vw,24px)] uppercase tracking-[0.2em] text-white opacity-0">{GSM.tagline}</p>
        </div>
      </div>
    </Chapter>
  );
}
