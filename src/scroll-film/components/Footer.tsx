"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { GholzadLockup } from "@/scroll-film/components/Brand";
import { Lines } from "@/scroll-film/components/Kinetic";
import { FOOTER } from "@/scroll-film/lib/data";
import { gsap } from "@/scroll-film/lib/gsap";
import { scrollToY } from "@/scroll-film/lib/scroll";

const ICONS: Record<string, ReactNode> = {
  Email: (
    <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  ),
  LinkedIn: (
    <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="5.4" r="2.3" />
      <rect x="3" y="9.5" width="4" height="11.5" />
      <path d="M10 9.5h3.8v1.6c.6-1.1 1.9-1.9 3.7-1.9 3.3 0 4.5 2 4.5 5.3V21h-4v-5.6c0-1.6-.6-2.6-1.9-2.6-1.4 0-2.1 1-2.1 2.6V21h-4z" />
    </svg>
  ),
  Instagram: (
    <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5.2" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1.15" fill="currentColor" stroke="none" />
    </svg>
  ),
};

export default function Footer({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reduced || !root.current) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ scrollTrigger: { trigger: root.current, start: "top 62%" }, defaults: { ease: "power4.out" } })
        .from(".ft-logo", { opacity: 0, y: 30, duration: 1 })
        .from(".ft-head .ln", { yPercent: 118, duration: 1.2, stagger: 0.12 }, 0.15)
        .from(".ft-fade", { opacity: 0, y: 20, duration: 0.9, stagger: 0.1 }, 0.6);
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <footer
      id="contact"
      ref={root}
      style={reduced ? undefined : { marginTop: "-100svh" }}
      className="relative z-10 flex min-h-svh flex-col items-center justify-between bg-[#f1ede4] px-[var(--pad)] pb-[clamp(28px,4.5vh,52px)] pt-[clamp(72px,13vh,150px)] text-center text-ink"
    >
      <div className="ft-logo" style={{ width: "clamp(150px, 13vw, 230px)", fontSize: "clamp(150px, 13vw, 230px)" }}>
        <GholzadLockup dark />
      </div>

      <div>
        <h2 className="ft-head font-display text-[clamp(48px,9.2vw,190px)] leading-[0.92] tracking-[-0.02em]">
          <Lines lines={[FOOTER.head[0], <em key="f">{FOOTER.head[1]}</em>]} />
        </h2>
        <p className="ft-fade mx-auto mt-[clamp(22px,4vh,44px)] max-w-[44ch] text-[clamp(16px,1.3vw,21px)] leading-[1.55] text-ink/70">{FOOTER.body}<br />{FOOTER.closing}</p>
        <ul className="ft-fade mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-5 font-mono text-[11px] leading-none uppercase tracking-[0.2em] text-ink/60">
          {FOOTER.social.map((s) => (
            <li key={s.label} className="flex shrink-0 items-center">
              <a
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={s.label === "Email" ? "Email Ajmal at ajmal@gholzad.com" : `Gholzad on ${s.label}`}
                className="inline-flex flex-nowrap items-center gap-[10px] whitespace-nowrap [&>svg]:block [&>svg]:shrink-0 transition-colors hover:text-ink"
              >
                {ICONS[s.label]}
                <span className="block">{s.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className="ft-fade flex w-full max-w-[var(--film-content-max)] flex-wrap items-center justify-between gap-x-[var(--film-gap)] gap-y-4 border-t border-ink/[0.15] pt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-ink/60 max-lg:justify-center">
        <p>© {new Date().getFullYear()} All rights reserved Gholzad</p>

        <button type="button" onClick={() => scrollToY(0)} className="cursor-pointer uppercase tracking-[0.2em] transition-colors hover:text-ink">
          Back to the first step ↑
        </button>
      </div>
    </footer>
  );
}
