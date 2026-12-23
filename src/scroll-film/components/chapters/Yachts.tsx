"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef } from "react";
import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { Lines, Words } from "@/scroll-film/components/Kinetic";
import ScrubVideo, { type ScrubHandle } from "@/scroll-film/components/ScrubVideo";
import { YACHTS } from "@/scroll-film/lib/data";
import { norm } from "@/scroll-film/lib/gsap";

const LEN = 7;
const VIDEO_DURATION = 13.1;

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

  const build = ({ tl, q }: BuildCtx) => {
    tl.fromTo(q(".y-media"), { scale: 1.24 }, { scale: 1.04, duration: LEN }, 0)
      .fromTo(q(".y-intro > *"), { opacity: 0, y: 34, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.4, stagger: 0.12, ease: "power3.out" }, 0.9)
      .to(q(".y-intro"), { opacity: 0, y: -30, filter: "blur(8px)", duration: 0.3, ease: "power1.in" }, 2.25)
      .fromTo(q(".y-head .ln"), { yPercent: 118 }, { yPercent: 0, duration: 0.5, stagger: 0.1, ease: "power4.out" }, 2.6)
      .fromTo(q(".y-lead"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, 2.85)
      .fromTo(q(".y-body .w"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.16, stagger: 0.022, ease: "power2.out" }, 3.0)
      .fromTo(q(".y-url"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 3.7)
      .to(q(".y-first"), { autoAlpha: 0, y: -14, duration: 0.25 }, 4.0)
      .fromTo(q(".y-next"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 4.25)
      .fromTo(q(".y-next-lead"), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "power2.out" }, 4.25)
      .fromTo(q(".y-next-body .w"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.16, stagger: 0.025 }, 4.4)
      .to(q(".y-copy"), { opacity: 0, duration: 0.35 }, 5.7)
      .fromTo(q(".y-cloud-a"), { opacity: 0, scale: 1 }, { opacity: 1, scale: 1.25, duration: 0.7, ease: "power1.inOut" }, 6.05)
      .fromTo(q(".y-cloud-b"), { opacity: 0, scale: 1.5 }, { opacity: 0.9, scale: 1.9, duration: 0.65 }, 6.25)
      .fromTo(q(".y-cloud-white"), { opacity: 0 }, { opacity: 0.85, duration: 0.4 }, 6.6);
  };

  return (
    <Chapter
      id="yachts"
      overlap={1}
      enter="fade"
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
        <ScrubVideo ref={film} name="yacht-company" className="absolute inset-0 h-full w-full" position="50% 50%" mobilePosition="45% 50%" />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,14,38,.62)_0%,rgba(2,14,38,0)_34%,rgba(2,14,38,0)_48%,rgba(2,14,38,.86)_78%)] md:hidden" />

      <div className="y-intro absolute right-[9vw] top-1/2 w-[min(30vw,480px)] -translate-y-1/2 text-right max-md:inset-x-5 max-md:bottom-[11svh] max-md:top-auto max-md:w-auto max-md:translate-y-0 max-md:text-center">
        <img src="/brand/dubai-marina-yachts-supplied.svg" alt="Dubai Marina Yachts" loading="lazy" className="ml-auto h-[clamp(34px,3.3vw,60px)] w-auto max-md:mx-auto" />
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
          <p className="y-lead font-display text-[clamp(22px,2vw,36px)] leading-[1.15]">{YACHTS.lead}</p>
          <p className="y-body mt-[1em] text-[clamp(15px,1.12vw,19px)] leading-[1.6] text-white/90">
            <Words text={YACHTS.body} />
          </p>
          <p className="y-url eyebrow mt-[2em] flex items-center gap-3 text-white">
            <span className="h-px w-6 bg-white/60" />
            {YACHTS.urlLabel}
          </p>
        </div>
      </div>
      <div className="y-copy y-next invisible absolute right-[7vw] top-1/2 w-[min(27vw,430px)] -translate-y-1/2 [text-shadow:0_1px_18px_rgba(0,20,60,.6)] max-md:inset-x-6 max-md:bottom-[9svh] max-md:top-auto max-md:w-auto max-md:translate-y-0">
        <h3 className="y-next-lead font-display text-[clamp(22px,2vw,36px)] leading-[1.15]">{YACHTS.nextLead}</h3>
        <p className="y-next-body mt-[1em] text-[clamp(15px,1.12vw,19px)] leading-[1.6] text-white/90"><Words text={YACHTS.nextBody} /></p>
      </div>
      <img src="/media/clouds.webp" alt="" loading="lazy" decoding="async" aria-hidden="true" className="y-cloud-a pointer-events-none absolute inset-[-6%] z-10 h-[112%] w-[112%] max-w-none object-cover opacity-0" />
      <img src="/media/clouds.webp" alt="" loading="lazy" decoding="async" aria-hidden="true" className="y-cloud-b pointer-events-none absolute inset-[-6%] z-10 h-[112%] w-[112%] max-w-none rotate-180 object-cover opacity-0" />
      <div className="y-cloud-white pointer-events-none absolute inset-0 z-10 bg-[#dfe6ee] opacity-0" />
    </Chapter>
  );
}
