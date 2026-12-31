"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef } from "react";
import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { Lines, Words } from "@/scroll-film/components/Kinetic";
import ScrubVideo, { type ScrubHandle } from "@/scroll-film/components/ScrubVideo";
import { YACHTS } from "@/scroll-film/lib/data";
import { norm } from "@/scroll-film/lib/gsap";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";

const LEN = 7;
const VIDEO_DURATION = 13.1;
const DESCRIPTION_STOPS = [
  { t: 0, end: 1.845 },
  { t: 2.5, end: 3.945 },
  { t: 4.25, end: 5.595 },
];
const identity = (value: number) => value;
const descriptionDuration = () => 2;

const script = (
  <>
    <h2>Dubai Marina Yachts</h2>
    <p>{YACHTS.intro.join(" ")}</p>
    <h3 className="max-md:hidden">{YACHTS.head.join(" ")}</h3>
    <p>{YACHTS.lead}</p>
    <p>{YACHTS.body}</p>
    <h3>{YACHTS.nextLead}</h3>
    <p>{YACHTS.nextBody}</p>
    <p>
      <a href={YACHTS.url} target="_blank" rel="noreferrer">
        {YACHTS.urlLabel}
      </a>
    </p>
  </>
);

export default function Yachts({ reduced }: { reduced: boolean }) {
  const film = useRef<ScrubHandle>(null);
  useCountryPlayback(reduced, DESCRIPTION_STOPS, identity, identity,
    0, 5.55, 5.55, descriptionDuration, 5.55, "yachts");

  const build = ({ tl, q, stage, mobile }: BuildCtx) => {
    tl.fromTo(stage, { opacity: 0 }, { opacity: 1, duration: 0.65, ease: "power1.inOut" }, 0);
    tl.fromTo(q(".y-intro-shade"), { opacity: 1 }, { opacity: 0, duration: 0.4 }, 2.25);
    tl.fromTo(q(".y-media"), { scale: mobile ? 1 : 1.24 }, { scale: mobile ? 1 : 1.04, duration: LEN }, 0)
      .fromTo(q(".y-intro > *"), { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: 0.12, ease: "sine.inOut" }, 0.2)
      .to(q(".y-intro"), { opacity: 0, y: -30, ...(mobile ? {} : { filter: "blur(8px)" }), duration: 0.3, ease: "power1.in" }, 2.25)
      .fromTo(q(".y-head .ln"), { yPercent: 118 }, { yPercent: 0, duration: 0.5, stagger: 0.1, ease: "power4.out" }, 2.6)
      .fromTo(q(".y-lead"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, 2.85)
      .fromTo(q(".y-body .w"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.16, stagger: 0.022, ease: "power2.out" }, 3.0)
      .to(q(".y-first"), { autoAlpha: 0, y: -14, duration: 0.25 }, 4.0)
      .fromTo(q(".y-next"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 4.25)
      .fromTo(q(".y-next-lead"), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "power2.out" }, 4.25)
      .fromTo(q(".y-next-body .w"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.16, stagger: 0.025 }, 4.4)
      .to(q(".y-copy"), { opacity: 0, duration: 0.35 }, 5.7)
      .to(q(".y-intro-shade"), { opacity: 1, duration: 0.5 }, 5.65)
      .fromTo(q(".y-exit-link"), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, 6.05)
      .to(q(".y-exit-link"), { autoAlpha: 0, duration: 0.35, ease: "sine.inOut" }, 6.45)
      .fromTo(q(".y-white-handoff"), { opacity: 0 }, { opacity: 1, duration: 0.75, ease: "sine.inOut" }, 6.25);
  };

  return (
    <Chapter
      id="yachts"
      overlap={2}
      enter="custom"
      label="Dubai Marina Yachts"
      len={LEN}
      reduced={reduced}
      still="/media/yacht-company-poster.jpg"
      sr={script}
      build={build}
      onProgress={(s) => film.current?.seek(VIDEO_DURATION * norm(s, 0, LEN))}
      stageClassName="!bg-[#021a3d]"
    >
      <div data-depth="26" className="y-media absolute inset-0 will-change-transform">
        <ScrubVideo ref={film} name="yacht-company" className="absolute inset-0 h-full w-full" position="50% 50%" mobilePosition="50% 50%" />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,14,38,.62)_0%,rgba(2,14,38,0)_34%,rgba(2,14,38,0)_48%,rgba(2,14,38,.86)_78%)] md:hidden" />

      <div className="y-intro-shade pointer-events-none absolute inset-0 bg-black/45" />
      <div className="y-intro absolute inset-x-5 top-1/2 mx-auto w-[min(90%,680px)] -translate-y-1/2 text-center">
        <div>
          <img src="/brand/dubai-marina-yachts-2025.svg" alt="Dubai Marina Yachts" loading="lazy" className="brightness-0 invert mx-auto h-auto max-w-full w-[clamp(180px,20vw,300px)]" />
        </div>
        <p className="font-display mt-[0.7em] text-[clamp(28px,3.4vw,62px)] leading-[1.04] [text-shadow:0_2px_24px_rgba(0,18,50,.6)]">
          {YACHTS.intro.map((l) => (
            <span key={l} className="block">
              {l}
            </span>
          ))}
        </p>
      </div>

      <div className="y-copy absolute inset-0 [text-shadow:0_1px_18px_rgba(0,20,60,.6)]">
        <h3 className="y-head max-md:hidden font-display absolute left-[calc(var(--pad)+1.6vw)] top-1/2 -translate-y-1/2 text-[clamp(40px,5.6vw,112px)] leading-[0.95] max-md:inset-x-5 max-md:top-[13svh] max-md:translate-y-0 max-md:text-center max-md:text-[13vw]">
          <Lines lines={[YACHTS.head[0], <em key="w">{YACHTS.head[1]}</em>]} />
        </h3>
        <div className="y-first absolute right-[7vw] top-1/2 w-[min(27vw,430px)] -translate-y-1/2 max-md:inset-x-6 max-md:bottom-[9svh] max-md:top-auto max-md:w-auto max-md:translate-y-0">
          <p className="y-lead font-display text-balance text-[clamp(22px,2vw,36px)] leading-[1.15]">{YACHTS.lead.replace(/ (\S+)$/, "\u00a0$1")}</p>
          <p className="y-body mt-[1em] text-[clamp(15px,1.12vw,19px)] leading-[1.6] text-white/90">
            <Words text={YACHTS.body} />
          </p>
        </div>
      </div>
      <div className="y-copy y-next invisible absolute right-[7vw] top-1/2 w-[min(27vw,430px)] -translate-y-1/2 [text-shadow:0_1px_18px_rgba(0,20,60,.6)] max-md:inset-x-6 max-md:bottom-[9svh] max-md:top-auto max-md:w-auto max-md:translate-y-0">
        <h3 className="y-next-lead font-display text-balance text-[clamp(22px,2vw,36px)] leading-[1.15]">{YACHTS.nextLead.replace(/ (\S+)$/, "\u00a0$1")}</h3>
        <p className="y-next-body mt-[1em] text-[clamp(15px,1.12vw,19px)] leading-[1.6] text-white/90"><Words text={YACHTS.nextBody.replace("on the water.", "on\u00a0the\u00a0water.")} /></p>
        <a href={YACHTS.url} target="_blank" rel="noopener noreferrer" className="relative z-20 mt-6 inline-flex items-center gap-3 text-[clamp(14px,1.12vw,19px)] text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
          Explore Dubai Marina Yachts <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="y-exit-link invisible absolute inset-0 z-20 flex items-center justify-center px-5">
        <a href={YACHTS.url} target="_blank" rel="noopener noreferrer" aria-label="Open Dubai Marina Yachts in a new tab" className="cursor-pointer pointer-events-auto px-3 py-3 text-center text-[clamp(14px,1.35vw,21px)] font-medium tracking-[0.08em] text-white  transition-opacity hover:opacity-75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">{YACHTS.urlLabel}</a>
      </div>
      <div aria-hidden="true" className="y-white-handoff pointer-events-none absolute inset-0 z-30 bg-white opacity-0" />
    </Chapter>
  );
}
