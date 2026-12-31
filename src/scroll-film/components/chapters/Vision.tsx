"use client";

/* eslint-disable @next/next/no-img-element */
import Chapter, { type BuildCtx } from "@/scroll-film/components/Chapter";
import { Lines, Words } from "@/scroll-film/components/Kinetic";
import { VISION } from "@/scroll-film/lib/data";
import { useCountryPlayback } from "@/scroll-film/lib/useCountryPlayback";

const LEN = 5;
// A fresh gesture after Climb plays only the entrance and title, then holds.
const TITLE_START = -0.2;
const TITLE_END = 1.5;
const TITLE_STOPS = [{ t: TITLE_START, end: TITLE_END + 0.045 }];
const titleDuration = () => 2.4;
// The fourth logo finishes its 3D entrance at 3.97. Hold after it lands,
// before the exit starts at 4.0, so every logo can receive pointer input.
const BRAND_END = 3.98;
const STOPS = [{ t: 2.75, end: BRAND_END + 0.045 }];
const brandDuration = () => 1.5;
const identity = (value: number) => value;

const script = (
  <>
    <h2>{VISION.title.join(" ")}</h2>
    {VISION.body.map((p) => (
      <p key={p}>{p}</p>
    ))}
    <p>coolmix · projectmix · gsmfeed · Dubai Marina Yachts</p>
  </>
);

export default function Vision({ reduced }: { reduced: boolean }) {
  useCountryPlayback(reduced, TITLE_STOPS, identity, identity,
    TITLE_START, TITLE_END, TITLE_END, titleDuration, TITLE_END, "vision", TITLE_START);
  useCountryPlayback(reduced, STOPS, identity, identity, 2.75, BRAND_END, BRAND_END, brandDuration, BRAND_END, "vision", 2.75);
  const build = ({ tl, q, stage, mobile }: BuildCtx) => {
    const logo = q(".is-lead img")[0] as HTMLImageElement;
    let destination: { x: number; y: number; scale: number } | undefined;
    const landing = () => {
      if (destination) return destination;
      const target = document.querySelector<HTMLImageElement>("#coolmix .p-logo");
      const targetStage = target?.closest<HTMLElement>(".stage");
      if (!target || !targetStage) return { x: 0, y: 0, scale: 1 };
      const from = logo.getBoundingClientRect();
      const fromStage = stage.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      const toStage = targetStage.getBoundingClientRect();
      // object-contain leaves empty space inside the full-width image box.
      // Match the visible artwork, rather than scaling from that box's width.
      const aspect = logo.naturalWidth / logo.naturalHeight;
      const artworkWidth = Number.isFinite(aspect) && aspect > 0
        ? Math.min(logo.offsetWidth, logo.offsetHeight * aspect)
        : logo.offsetWidth;
      destination = {
        x: to.left + to.width / 2 - toStage.left - (from.left + from.width / 2 - fromStage.left),
        y: to.top + to.height / 2 - toStage.top - (from.top + from.height / 2 - fromStage.top),
        scale: to.width / Math.max(1, artworkWidth),
      };
      return destination;
    };
    if (mobile) tl.to(q(".v-card-bg"), { opacity: 0, duration: 0.35 }, 4.0);
    tl.fromTo(stage, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: "power1.inOut" }, 0.05)
      .fromTo(q(".v-glow"), { opacity: 1 }, { opacity: 0.35, duration: 2 }, 0.4)
      .fromTo(q(".v-title .ln"), { yPercent: 118 }, { yPercent: 0, duration: 0.5, stagger: 0.12, ease: "power4.out" }, 0.85)
      .to(q(".v-title"), { yPercent: -60, opacity: 0, ...(mobile ? {} : { filter: "blur(10px)" }), duration: 0.4, ease: "power2.in" }, 1.6)
      .fromTo(q(".v-body .w"), { opacity: 0.12 }, { opacity: 1, duration: 0.12, stagger: 0.014 }, 1.85)
      .fromTo(q(".v-body"), { y: 40 }, { y: -40, duration: 1.2 }, 1.75)
      .fromTo(q(".v-body"), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 1.75)
      .to(q(".v-body"), { opacity: 0, ...(mobile ? {} : { filter: "blur(8px)" }), duration: 0.25, ease: "power1.in" }, 2.7)
      // one line, four companies
      .fromTo(q(".v-line"), { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "power3.inOut" }, 2.85)
      .fromTo(q(".v-eyebrow"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 2.9)
      .fromTo(
        q(".v-brand"),
        { opacity: 0, z: -520, yPercent: 60, rotationX: -38 },
        { opacity: 1, z: 0, yPercent: 0, rotationX: 0, duration: 0.6, stagger: 0.14, ease: "power3.out" },
        2.95,
      )
      .fromTo(q(".v-node"), { scale: 0 }, { scale: 1, duration: 0.25, stagger: 0.14, ease: "back.out(3)" }, 3.05)
      // the first of them steps forward
      .to(q(".v-brand:not(.is-lead), .v-line, .v-node, .v-eyebrow"), { opacity: 0, duration: 0.4 }, 4.05)
      // Clear the mobile cards and glow before the shared logo leaves its card.
      .to(q(".v-glow"), { opacity: 0, duration: mobile ? 0.4 : 0.95, ease: "power2.inOut" }, 4.0)
      .to(stage, { backgroundColor: "#000000", duration: mobile ? 0.4 : 0.95, ease: "power2.inOut" }, 4.0)
      .to(logo, {
        x: () => landing().x,
        y: () => landing().y,
        scale: () => landing().scale,
        duration: mobile ? 0.45 : 0.95,
        ease: "power2.inOut",
      }, mobile ? 4.5 : 4.0);
  };

  return (
    <Chapter id="vision" label="One Vision. Multiple Businesses." len={LEN} lead={1.5} overlap={2} enter="custom" reduced={reduced} sr={script} build={build}>
      <div className="v-glow absolute inset-x-0 top-0 h-[70vh] bg-[radial-gradient(60%_70%_at_50%_0%,rgba(232,162,92,.5),rgba(232,162,92,0))]" />

      <h2 className="v-title font-display absolute inset-0 flex flex-col items-center justify-center text-center text-[clamp(44px,7.6vw,156px)] leading-[0.95] max-md:text-[13.5vw]">
        <Lines lines={[VISION.title[0], <em key="m" className="text-ember">{VISION.title[1]}</em>]} />
      </h2>

      <div className="v-body absolute inset-0 flex flex-col items-center justify-center gap-[1.1em] px-6 text-center opacity-0">
        {VISION.body.map((p) => (
          <p key={p} className="font-display max-w-[30ch] text-[clamp(22px,2.7vw,48px)] leading-[1.16] max-md:max-w-[24ch]">
            <Words text={p.replace(/long-term growth/g, "long-term\u00a0growth")} />
          </p>
        ))}
      </div>

      <div className="absolute inset-0 flex flex-col items-center justify-center [perspective:1400px]">
        <p className="v-eyebrow eyebrow mb-[clamp(28px,6vh,64px)] text-bone/60">One vision <span className="mx-2 text-ember">·</span> four companies</p>
        <div className="v-brand-layout relative [transform-style:preserve-3d]">
          <span className="v-line absolute inset-x-0 top-[-22px] block h-px origin-left bg-bone/30 max-lg:hidden" />
          <div className="absolute inset-x-0 top-[-25px] grid h-[7px] grid-cols-4 items-center justify-items-center gap-x-[var(--film-gap)] max-lg:hidden" aria-hidden="true">
            {[0, 1, 2, 3].map((index) => (
              <span key={index} className="v-node block h-[7px] w-[7px] rounded-full bg-ember" />
            ))}
          </div>
          <ul className="v-brand-grid grid items-center justify-items-center [transform-style:preserve-3d]">
            <li className="v-brand is-lead relative flex h-[clamp(37px,4.8vw,82px)] w-full min-w-0 items-center justify-center will-change-transform">
              <span className="v-card-bg" aria-hidden="true" /><div className="v-brand-hover relative flex h-full w-full items-center justify-center"><img src="/brand/coolmix-supplied-white.svg" alt="coolmix" loading="lazy" className="h-[clamp(37px,4.8vw,82px)] w-full scale-[0.8] object-contain" /></div>
            </li>
            <li className="v-brand relative flex h-[clamp(37px,4.8vw,82px)] w-full min-w-0 items-center justify-center will-change-transform">
              <span className="v-card-bg" aria-hidden="true" /><div className="v-brand-hover relative flex h-full w-full items-center justify-center"><img src="/brand/projectmix-supplied-white.svg" alt="projectmix" loading="lazy" className="h-[clamp(32px,3.9vw,68px)] w-full scale-[0.8] object-contain" /></div>
            </li>
            <li className="v-brand relative flex h-[clamp(37px,4.8vw,82px)] w-full min-w-0 items-center justify-center will-change-transform">
              <span className="v-card-bg" aria-hidden="true" /><div className="v-brand-hover relative flex h-full w-full items-center justify-center"><img src="/brand/gsmfeed-supplied-white.svg" alt="gsmfeed" loading="lazy" className="h-[clamp(26px,3.2vw,56px)] w-[85%] scale-[0.8] object-contain" /></div>
            </li>
            <li className="v-brand relative flex h-[clamp(37px,4.8vw,82px)] w-full min-w-0 items-center justify-center will-change-transform">
              <span className="v-card-bg" aria-hidden="true" /><div className="v-brand-hover relative flex h-full w-full items-center justify-center"><img src="/brand/dubai-marina-yachts-supplied.svg" alt="Dubai Marina Yachts" loading="lazy" className="brightness-0 invert h-[clamp(25px,3vw,51px)] w-full scale-[0.8] object-contain" /></div>
            </li>
          </ul>
        </div>
      </div>
    </Chapter>
  );
}
