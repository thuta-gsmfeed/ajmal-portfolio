"use client";

import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { Words } from "@/scroll-film/components/Kinetic";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";
import { CLIMB } from "@/scroll-film/lib/data";

const LEN = 6;
// Hold the completed chart just before the exit flare.
const CHART_STOP = 4.8;
const CLIMB_STOPS = [
  { t: 0, end: 2.245 },
  { t: 2.2, end: 4.245 },
  { t: 4.2, end: CHART_STOP + 0.045 },
];
const identity = (value: number) => value;
const revealDuration = (from: number, to: number) => Math.max(0.3, Math.abs(to - from) * 1.6);

/* An elevation profile, not a revenue chart: it only says "not a straight line". */
const TRACE =
  "M0,262 L62,240 L125,222 L180,246 L250,196 L312,150 L346,178 L375,160 L440,118 L470,150 L500,128 L560,84 L590,112 L625,70 L690,92 L750,58";
const AHEAD = "M750,58 L812,66 L875,36 L940,44 L1000,14";

/* The only dates the story itself gives us. */
const NOTES = [
  { x: 0, y: 262, year: "1999", label: "The Netherlands", at: 0, labelPosition: "bottom-[72px] left-[-4px] max-md:bottom-auto max-md:top-[10px] max-md:left-0" },
  { x: 346, y: 178, year: "2014", label: "Coolmix", at: 0.46, labelPosition: "top-[24px] left-[-4px] max-md:top-[16px] max-md:left-[8px]" },
  { x: 750, y: 58, year: "Today", label: "Dubai", at: 1, labelPosition: "bottom-[32px] right-[-6px] text-right max-md:bottom-[18px] max-md:right-0" },
];

const script = (
  <>
    <h2>The climb was never linear.</h2>
    <p>More than fifteen years of building. None of it in a straight line.</p>
    <p>
      1999, arrival in the Netherlands. 2014, Coolmix. Today, Dubai. {CLIMB.years[0]} – {CLIMB.years[CLIMB.years.length - 1]}.
    </p>
  </>
);

export default function Climb({ reduced }: { reduced: boolean }) {
  useCountryPlayback(reduced, CLIMB_STOPS, identity, identity, 0, CHART_STOP, CHART_STOP, revealDuration, CHART_STOP, "climb");
  const build = ({ tl, q, mobile }: BuildCtx) => {
    const cam = q(".c-cam");
    // crane up from the rocks to the ridge
    tl.fromTo(
      cam,
      { "--pan": 0, "--zoom": mobile ? 1.75 : 1.16 },
      { "--pan": 1, "--zoom": 1, duration: 2.7, ease: "power1.inOut" },
      0.35,
    )
      .fromTo(q(".c-sub .w"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.22, stagger: 0.04, ease: "power2.out" }, 1.0)
      .to(q(".c-sub"), { opacity: 0, y: -20, ...(mobile ? {} : { filter: "blur(8px)" }), duration: 0.3, ease: "power1.in" }, 2.35)
      .fromTo(q(".c-shade"), { opacity: 0 }, { opacity: 1, duration: 0.6 }, 2.3)
      .fromTo(q(".c-title-line"), { opacity: 0, yPercent: 24 }, { opacity: 1, yPercent: 0, duration: 0.5, stagger: 0.1, ease: "power4.out" }, 2.6)
      // the trace
      .fromTo(q(".c-axis"), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "power2.out" }, 3.5)
      .fromTo(q(".c-trace-wrap"), { clipPath: "inset(-30px 100% -30px -30px)" }, { clipPath: "inset(-30px 25% -30px -30px)", duration: 1 }, 3.6)
      .fromTo(q(".c-year"), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.18, stagger: 0.12, ease: "power2.out" }, 3.55)
      .fromTo(q(".c-ahead"), { opacity: 0 }, { opacity: 1, duration: 0.15 }, 4.65);

    q(".c-note").forEach((el, i) => {
      tl.fromTo(el, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.22, ease: "back.out(2.4)" }, 3.6 + NOTES[i].at * 0.8);
    });

    // into the light
    tl.fromTo(q(".c-flare"), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 2.8, duration: 1, ease: "power1.in" }, 4.98)
      .to(q(".c-title, .c-chart"), { opacity: 0, duration: 0.5 }, 5.2);
  };

  return (
    <Chapter
      id="climb"
      label="The climb was never linear"
      len={LEN}
      lead={3.2}
      overlap={1.7}
      enter="iris"
      irisAt="50% 46%"
      reduced={reduced}
      still="/media/mountain.jpg"
      sr={script}
      build={build}
    >
      <div
        className="c-cam absolute inset-0 will-change-transform"
        style={
          {
            "--pan": 0,
            "--zoom": 1,
            "--H": "max(100svh, 105.8vw)",
            "--y0": "calc(100svh - var(--H))",
            "--y1": "min(0px, calc(100svh - 0.69 * var(--H)))",
            transform: "translate3d(0, calc(var(--y0) + (var(--y1) - var(--y0)) * var(--pan)), 0) scale(var(--zoom))",
            transformOrigin: "50% 78%",
          } as React.CSSProperties
        }
      >
        <picture>
          <source media="(max-width: 767px)" srcSet="/media/mountain-m.jpg" />
          <img
            src="/media/mountain.jpg"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute left-0 top-0 h-[max(100svh,105.8vw)] w-full object-cover"
          />
        </picture>
      </div>
      <div aria-hidden="true" className="c-shade pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,6,6,.55)_0%,rgba(6,6,6,0)_38%,rgba(6,6,6,0)_52%,rgba(6,6,6,.62)_100%)]" />

      <p className="c-sub font-display absolute bottom-[14vh] left-[calc(var(--pad)+1.6vw)] max-w-[20ch] text-[clamp(24px,3.2vw,56px)] leading-[1.1] max-md:inset-x-5 max-md:bottom-[16svh] max-md:left-5">
        <Words text="More than fifteen years of building. None of it in a straight line." />
      </p>

      <h2 data-depth="-14" className="c-title font-display absolute inset-x-0 top-[13vh] text-center text-[clamp(44px,7vw,140px)] leading-[0.95] [text-shadow:0_2px_40px_rgba(0,0,0,.45)] max-md:top-[14svh]">
        <span className="c-title-line block">{CLIMB.title[0]}</span>{" "}
        <em className="c-title-line block">{CLIMB.title[1]}</em>
      </h2>

      <div className="c-chart absolute inset-x-[9vw] bottom-[14vh] h-[30vh] max-md:inset-x-7 max-md:bottom-[13svh] max-md:h-[30svh]">
        <div className="c-trace-wrap absolute inset-0">
          <svg viewBox="0 0 1000 300" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
            <path d={TRACE} stroke="#ece7dd" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <svg viewBox="0 0 1000 300" preserveAspectRatio="none" className="c-ahead absolute inset-0 h-full w-full overflow-visible" fill="none">
          <path d={AHEAD} stroke="#e8a25c" strokeWidth="1.6" strokeDasharray="5 6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {NOTES.map((n) => (
          <div key={n.year} className="c-note absolute" style={{ left: `${n.x / 10}%`, top: `${n.y / 3}%` }}>
            <span className="absolute left-0 top-0 block h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ember shadow-[0_0_0_5px_rgba(232,162,92,.22)]" />
            <span className={`eyebrow absolute whitespace-nowrap text-bone [text-shadow:0_1px_10px_rgba(0,0,0,.8)] max-md:text-[9px] max-md:leading-[1.6] max-md:tracking-[0.12em] ${n.labelPosition}`}>
              <span className={`text-ember ${n.year === "Today" ? "max-md:block" : ""}`}>{n.year}</span><span className="max-md:hidden"> · </span>{n.year !== "Today" && <span className="md:hidden"> - </span>}<span className={n.year === "Today" ? "max-md:block" : ""}>{n.label}</span>
            </span>
          </div>
        ))}
        <span className="c-axis absolute inset-x-0 bottom-[-14px] block h-px origin-left bg-bone/[0.35]" />
        {CLIMB.years.map((y, i) => (
          <span
            key={y}
            className={`c-year eyebrow absolute bottom-[-40px] -translate-x-1/2 text-bone/75 ${i % 2 && i < 6 ? "max-md:hidden" : ""} ${i > 5 ? "!text-ember" : ""}`}
            style={{ left: `${(i / (CLIMB.years.length - 1)) * 100}%` }}
          >
            {y}
          </span>
        ))}
      </div>

      <div className="c-flare pointer-events-none absolute left-1/2 top-[34%] h-[90vmax] w-[90vmax] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,236,206,.95)_0%,rgba(244,186,120,.5)_34%,rgba(232,162,92,0)_70%)] opacity-0 mix-blend-screen" />
    </Chapter>
  );
}
