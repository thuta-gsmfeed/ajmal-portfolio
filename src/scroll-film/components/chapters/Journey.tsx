"use client";

/* eslint-disable @next/next/no-img-element */
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { Chars, Lines, Words } from "@/scroll-film/components/Kinetic";
import ScrubVideo, { type ScrubHandle } from "@/scroll-film/components/ScrubVideo";
import type { StarState } from "@/scroll-film/components/three/Starfield";
import { BEATS, LAST_LINE, ROUTE, TITLE, TODAY } from "@/scroll-film/lib/data";
import { gsap, lerp, norm } from "@/scroll-film/lib/gsap";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";
import { scrollToY } from "@/scroll-film/lib/scroll";

const Starfield = dynamic(() => import("@/scroll-film/components/three/Starfield"), { ssr: false });

const LEN = 15;
/* The story beats share viewports 1.25 → 12.3, each given room in proportion
   to how long it takes to read. */
const B0 = 1.25;
const B1 = 12.3;
// Each caption gets its own gesture, including the two Turkmenistan scenes.
const PLAYBACK_STOPS = BEATS.map(beat => ({ t: beat.a, end: beat.b }));
const weights = BEATS.map((b) => 0.6 + b.text.split(" ").length / 20);
const weightSum = weights.reduce((a, b) => a + b, 0);
const WINDOWS = weights.reduce<Array<[number, number]>>((acc, w, i) => {
  const from = i === 0 ? B0 : acc[i - 1][1];
  acc.push([from, from + (w / weightSum) * (B1 - B0)]);
  return acc;
}, []);

function filmTime(s: number) {
  if (s <= B0) return 0;
  for (let i = 0; i < BEATS.length; i++) {
    const [a, b] = WINDOWS[i];
    if (s <= b) return lerp(BEATS[i].a, BEATS[i].b - 0.04, norm(s, a, b));
  }
  return 29.95;
}

function screenForTime(time: number) {
  const index = BEATS.findIndex((beat) => time < beat.b);
  if (index < 0) return B1;
  const beat = BEATS[index];
  return lerp(WINDOWS[index][0], WINDOWS[index][1], norm(time, beat.a, beat.b - 0.04));
}

const script = (
  <>
    <h1>{TITLE}</h1>
    <p>A true story. Afghanistan to the Netherlands, 1998 – 1999.</p>
    {BEATS.map((b, i) => (
      <p key={i}>
        <strong>
          {b.place}
          {b.when ? `, ${b.when}` : ""}
        </strong>{" "}
        {b.text}
      </p>
    ))}
    <p>
      <strong>Today, Dubai</strong> {TODAY} {LAST_LINE}
    </p>
  </>
);

export default function Journey({ reduced }: { reduced: boolean }) {
  const opening = useRef<gsap.core.Timeline | null>(null);
  useEffect(() => {
    const start = () => { opening.current?.play(); };
    window.addEventListener("film:start", start);
    return () => { window.removeEventListener("film:start", start); };
  }, []);
  useCountryPlayback(reduced, PLAYBACK_STOPS, filmTime, screenForTime, B0, B1, B1 + 0.98, undefined, LEN - 0.77);
  const film = useRef<ScrubHandle>(null);
  const stars = useRef<StarState>({ warp: 0, opacity: 1, gain: 0 });
  const [sky, setSky] = useState(true);
  const skyRef = useRef(true);
  const lastStop = useRef(-1);

  const jumpToStop = (index: number) => {
    const section = document.getElementById("journey");
    if (!section) return;
    const stop = ROUTE[index];
    const beat = BEATS.find(beat => stop.t >= beat.a && stop.t < beat.b);
    const end = Math.min(ROUTE[index + 1]?.t ?? 30, beat?.b ?? 30);
    // Land once the caption has revealed, within the selected country's scene.
    const screen = screenForTime(lerp(stop.t, end, 0.5));
    scrollToY(section.getBoundingClientRect().top + window.scrollY + screen * window.innerHeight);
  };

  const routeControls = (
    <nav aria-label="Journey countries" inert className="j-route absolute inset-x-0 bottom-0 z-20 flex h-[var(--journey-bar-height)] items-center justify-center px-[var(--pad)] max-md:bottom-[18px] max-md:h-auto">
      <div className="flex w-full max-w-[780px] items-center gap-5 max-md:gap-3">
        <span className="eyebrow shrink-0 tabular-nums text-bone/60">1998</span>
        <div className="relative flex flex-1 items-center">
          <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-bone/20" />
          <span className="route-fill pointer-events-none absolute inset-x-0 top-1/2 h-px origin-left -translate-y-1/2 scale-x-0 bg-ember" />
          <ol className="relative flex w-full items-center justify-between">
            {ROUTE.map((stop, i) => (
              <li key={stop.code} className="route-stop relative">
                <span className="dot pointer-events-none block h-[5px] w-[5px] rounded-full bg-bone/30" />
                <button type="button" aria-label={`Jump to ${stop.name}`} onClick={() => jumpToStop(i)}
                  className="group absolute left-1/2 top-1/2 flex h-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full"
                  style={{ width: `min(44px, calc((100vw - 160px) / ${ROUTE.length - 1}))` }}>
                  <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-ember opacity-0 shadow-[0_0_0_5px_rgba(232,162,92,.2)] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
                  <span aria-hidden="true" className={`eyebrow pointer-events-none absolute bottom-full mb-1 whitespace-nowrap rounded-md border border-white/15 bg-ink/95 px-3 py-2 text-bone opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 ${i === 0 ? "left-1/2" : i >= ROUTE.length - 2 ? "right-1/2" : "left-1/2 -translate-x-1/2"}`}>
                    {stop.name}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <span className="eyebrow shrink-0 tabular-nums text-bone/60">1999</span>
      </div>
    </nav>
  );

  const build = ({ tl, q, mobile }: BuildCtx) => {
    // Reveal the opening title after the loading mark has landed.
    gsap.set(q(".j-lockup"), { opacity: 0 });
    const intro = gsap.timeline({ paused: !!document.querySelector(".pl-mark") });
    opening.current = intro;
    intro
      .fromTo(stars.current, { gain: 0 }, { gain: 1, duration: 2.2, ease: "power2.out" }, 0)
      .set(q(".j-lockup"), { opacity: 1 }, 0)
      .fromTo(q(".j-titlecard .ln"), { yPercent: 118 }, { yPercent: 0, duration: 1.4, stagger: 0.14, ease: "power4.out" }, 0.55)
      .fromTo(q(".j-eyebrow"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 1, ease: "power2.out" }, 1.2);

    // 0 → 1.2  Transition from the title card into the film.
    tl.fromTo(q(".j-stars"), { opacity: 1 }, { opacity: 0, duration: 0.6 }, 0.45)
      .to(q(".j-titlecard"), { scale: 1.22, opacity: 0, ...(mobile ? {} : { filter: "blur(14px)" }), duration: 0.5, ease: "power2.in" }, 0.1)
      .fromTo(q(".j-film"), { opacity: 0, scale: mobile ? 1 : 1.18 }, { opacity: 1, scale: mobile ? 1 : 1.035, duration: 0.8, ease: "power2.out" }, 0.48)
      .fromTo(q(".j-bar-t"), { yPercent: -101 }, { yPercent: 0, duration: 0.4, ease: "power3.out" }, 0.8)
      .fromTo(q(".j-bar-b"), { yPercent: 101 }, { yPercent: 0, duration: 0.4, ease: "power3.out" }, 0.8)
      .fromTo(q(".j-route"), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.3 }, 1.0)
      .fromTo(q(".j-scrim"), { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.95);

    // 1.25 → 12.3  Twelve beats.
    q(".j-beat").forEach((el, i) => {
      const [a, b] = WINDOWS[i];
      const d = b - a;
      // Keep a caption's reveal within its navigation stop.
      const countryCut = ROUTE.find((stop) => stop.t > BEATS[i].a + 0.05 && stop.t < BEATS[i].b);
      const reveal = countryCut ? Math.min(d, screenForTime(countryCut.t) - a) : d;
      const words = el.querySelectorAll(".w");
      tl.fromTo(el.querySelector(".b-meta"), { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.1 * d, ease: "power2.out" }, a + 0.02 * d)
        .fromTo(
          words,
          { opacity: 0, y: mobile ? 8 : 14 },
          { opacity: 1, y: 0, duration: mobile ? 0.01 : 0.1 * reveal, ease: "power2.out", stagger: mobile ? 0 : (0.3 * reveal) / words.length },
          a + 0.04 * reveal,
        )
        .set(el, { opacity: 0 }, b);
    });

    // 12.3 → 15  The film fades out to the last line.
    const o = B1;
    tl.to(q(".j-route"), { autoAlpha: 0, duration: 0.25 }, o)
      .to(q(".j-scrim"), { opacity: 0, duration: 0.3 }, o)
      .to(q(".j-film"), { opacity: 0.2, scale: 1.08, duration: 0.5, ease: "power1.inOut" }, o + 0.05)
      .to(q(".j-bar-t"), { yPercent: -101, duration: 0.4 }, o + 0.1)
      .to(q(".j-bar-b"), { yPercent: 101, duration: 0.4 }, o + 0.1)
      .fromTo(q(".j-today .b-meta"), { opacity: 0 }, { opacity: 1, duration: 0.15 }, o + 0.2)
      .fromTo(q(".j-today .w"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.14, stagger: { amount: 0.55 }, ease: "power2.out" }, o + 0.25)
      .to(q(".j-today"), { opacity: 0, y: -24, ...(mobile ? {} : { filter: "blur(8px)" }), duration: 0.22, ease: "power1.in" }, o + 1.0)
      .to(q(".j-film"), { opacity: 0, duration: 0.35 }, o + 0.95)
      .fromTo(
        q(".j-last .ch"),
        { opacity: 0, yPercent: 70, rotate: 5 },
        { opacity: 1, yPercent: 0, rotate: 0, duration: 0.28, stagger: { amount: 0.45 }, ease: "power3.out" },
        o + 1.15,
      )
      .to(q(".j-last"), { scale: 1.07, duration: 1.5 }, o + 1.15)
      .to(q(".j-last"), { opacity: 0, ...(mobile ? {} : { filter: "blur(12px)" }), duration: 0.45, ease: "power1.in" }, LEN - 0.75);
  };

  const onProgress = (s: number, { q }: BuildCtx) => {
    const showSky = s < 1.3;
    if (showSky !== skyRef.current) {
      skyRef.current = showSky;
      setSky(showSky);
    }
    const t = filmTime(s);
    film.current?.seek(t);
    const route = q(".j-route")[0] as HTMLElement | undefined;
    if (route) route.inert = s < 1 || s >= B1;

    let idx = 0;
    for (let i = 0; i < ROUTE.length; i++) if (t >= ROUTE[i].t - 0.01) idx = i;
    const along = idx < ROUTE.length - 1 ? idx + norm(t, ROUTE[idx].t, ROUTE[idx + 1].t) : idx;
    const fill = q(".route-fill")[0] as HTMLElement | undefined;
    if (fill) fill.style.transform = `scaleX(${along / (ROUTE.length - 1)})`;
    if (idx !== lastStop.current) {
      lastStop.current = idx;
      q(".route-stop").forEach((el, i) => {
        el.classList.toggle("is-on", i <= idx);
        el.classList.toggle("is-now", i === idx);
        const button = el.querySelector("button");
        if (i === idx) button?.setAttribute("aria-current", "step");
        else button?.removeAttribute("aria-current");
      });

    }
  };

  return (
    <Chapter
      id="journey"
      label={TITLE}
      len={LEN}
      first
      enter="none"
      reduced={reduced}
      still="/media/journey-poster.jpg"
      sr={script}
      build={build}
      onProgress={onProgress}
      controls={routeControls}
    >
      <div className="j-stars pointer-events-none absolute inset-0" style={{ visibility: sky ? "visible" : "hidden" }}>
        <Starfield state={stars} active={sky} />
      </div>
      {/* the film */}
      <div data-depth="22" className="j-film absolute inset-0 opacity-0 will-change-transform max-md:top-0 max-md:bottom-auto max-md:h-[65svh]">
        <ScrubVideo ref={film} name="journey" mobilePosition="50% 0%" className="absolute inset-0 h-full w-full" />
        <div className="j-scrim absolute inset-0 bg-[linear-gradient(90deg,rgba(6,6,6,.78)_0%,rgba(6,6,6,.36)_34%,rgba(6,6,6,0)_60%)] max-md:bg-[linear-gradient(0deg,#060606_0%,rgba(6,6,6,0)_16%)]" />
      </div>

      {/* letterbox */}
      <div className="j-bar-t absolute inset-x-0 top-0 h-[var(--journey-bar-height)] bg-ink max-md:hidden" />
      <div className="j-bar-b absolute inset-x-0 bottom-0 h-[var(--journey-bar-height)] bg-ink max-md:hidden" />

      {/* title card */}
      <div data-depth="-16" className="j-titlecard absolute inset-0 flex flex-col items-center justify-center px-6 text-center will-change-transform">
        <div className="j-lockup mb-[clamp(26px,5vh,58px)] flex w-[var(--w)] flex-col items-center [--w:clamp(170px,13vw,240px)]">
          <img src="/brand/gholzad-05-white.svg" alt="" className="w-full" draggable={false} />
        </div>
        <p className="font-display text-[clamp(46px,8.4vw,170px)] leading-[0.94] max-md:hidden">
          <Lines lines={["Thousands of Kilometers,", <em key="p" className="text-ember">One Promise</em>]} />
        </p>
        <p className="font-display text-[clamp(52px,15.5vw,84px)] leading-[0.94] md:hidden">
          <Lines lines={["Thousands of", "Kilometers,", <em key="p" className="text-ember">One Promise</em>]} />
        </p>
        <p className="j-eyebrow eyebrow mt-[clamp(20px,4vh,46px)] text-bone/60">
          A true story <span className="mx-2 text-ember max-md:hidden">·</span>
          <span className="max-md:block max-md:whitespace-nowrap max-md:text-[clamp(9px,2.4vw,12px)]">Afghanistan → The Netherlands</span>
          <span className="mx-2 text-ember max-md:hidden">·</span>
          <br className="md:hidden" /> 1998 – 1999
        </p>
      </div>

      {/* the beats */}
      <div className="absolute bottom-[23.5vh] left-[calc(var(--pad)+1.6vw)] w-[min(39vw,600px)] max-md:inset-x-5 max-md:bottom-[60px] max-md:w-auto">
        {BEATS.map((b, i) => (
          <div key={i} className="j-beat absolute bottom-0 left-0 w-full will-change-transform">
            <p className="b-meta eyebrow mb-[1.2em] flex items-center gap-3 text-ember">
              <span>
                {b.place}
                {b.when ? ` · ${b.when}` : ""}
              </span>
            </p>
            <p className={`font-display text-[clamp(21px,2.3vw,40px)] leading-[1.17] text-bone ${b.text.length < 200 ? "max-md:text-[clamp(23px,6.5vw,29px)] max-md:leading-[1.3]" : "max-md:text-[clamp(19px,5.4vw,24px)] max-md:leading-[1.25]"}`}>
              <Words text={`“${b.text.endsWith("not be for nothing.")
                ? b.text.replace("not be for nothing.", "not\u00a0be\u00a0for\u00a0nothing.")
                : b.text.replace(/ (\S+)$/, "\u00a0$1")}”`} />
            </p>
          </div>
        ))}
      </div>

      {/* today */}
      <div className="j-today absolute inset-0 flex flex-col items-center justify-center px-6 text-center max-md:justify-start max-md:pt-[63svh]">
        <p className="b-meta eyebrow mb-[1.6em] text-ember opacity-0">Today · Dubai</p>
        <p className="font-display max-w-[21ch] text-[clamp(26px,3.5vw,58px)] leading-[1.12]">
          <Words text={TODAY} />
        </p>
      </div>
      <div className="j-last absolute inset-0 flex items-center justify-center px-5 text-center will-change-transform">
        <p className="font-display text-[clamp(46px,9vw,180px)] italic leading-[0.96]">
          <Chars text={LAST_LINE} />
        </p>
      </div>
    </Chapter>
  );
}
