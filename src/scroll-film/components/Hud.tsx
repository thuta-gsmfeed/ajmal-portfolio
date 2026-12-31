"use client";

import { useEffect, useRef, useState } from "react";
import { CHAPTERS } from "@/scroll-film/lib/data";
import { EV_PLAY_CHAPTER, scrollToY } from "@/scroll-film/lib/scroll";

/** Where a chapter "starts" for navigation: after its transition has landed. */
function chapterTop(id: string) {
  const el = document.getElementById(id);
  if (!el) return 0;
  const lead = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : Number(el.dataset.lead ?? 0);
  return el.getBoundingClientRect().top + window.scrollY + lead * window.innerHeight;
}

/**
 * Film navigation: mark, one call to action, and the vertical chapter rail.
 */
export default function Hud({ reduced }: { reduced: boolean }) {
  const [active, setActive] = useState(0);
  const [darkLogo, setDarkLogo] = useState(false);
  const fills = useRef<Array<HTMLSpanElement | null>>([]);
  const talk = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    let tops: number[] = [];
    let current = -1;
    let logoIsDark: boolean | undefined;
    const measure = () => {
      tops = CHAPTERS.map((c) => chapterTop(c.id));
    };
    const update = () => {
      const y = window.scrollY + 2;
      const contact = document.getElementById("contact");
      const projectmix = document.getElementById("projectmix");
      const borders = document.getElementById("borders");
      // Match the visible surfaces, independently of the rail's later landing points.
      const onProjectmix = !!projectmix && projectmix.getBoundingClientRect().top <= -(reduced ? 0 : window.innerHeight * 0.44);
      const onBorders = !!borders && borders.getBoundingClientRect().top <= -(reduced ? 0 : window.innerHeight * 0.3);
      // gsmfeed opens on a brief white screen before its logo pulls back.
      const intro = document.getElementById("gsmfeed");
      const introTop = intro ? -intro.getBoundingClientRect().top / window.innerHeight : 0;
      const onWhiteIntro = !reduced && introTop > 0.55 && introTop < 0.85;
      const nextDark = onWhiteIntro || (!!contact && contact.getBoundingClientRect().top <= 60) || (onProjectmix && !onBorders);
      if (nextDark !== logoIsDark) { logoIsDark = nextDark; setDarkLogo(nextDark); }
      const max = document.documentElement.scrollHeight - window.innerHeight;
      let idx = 0;
      for (let i = 0; i < tops.length; i++) if (y >= tops[i] - window.innerHeight * 0.5) idx = i;
      const from = tops[idx];
      const to = tops[idx + 1] ?? max;
      const p = Math.min(1, Math.max(0, (y - from) / Math.max(1, to - from)));
      if (idx !== current) {
        current = idx;
        setActive(idx);
      }
      fills.current.forEach((f, i) => {
        if (f) f.style.transform = `scaleY(${i === idx ? p : 0})`;
      });

    };
    measure();
    update();
    const ro = new ResizeObserver(() => {
      measure();
      update();
    });
    ro.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [reduced]);


  return (
    <>
      <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            scrollToY(0);
          }}
          aria-label="Gholzad — back to the start"
          className="fixed left-[var(--pad)] top-[clamp(14px,2.6vh,28px)] z-50 block"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/gholzad-mark-white.svg" alt="" className={`h-[clamp(34px,2.6vw,48px)] w-auto transition-[filter] duration-300 ${darkLogo ? "brightness-0" : "brightness-0 invert"} ${CHAPTERS[active]?.id === "founder" ? "drop-shadow-[0_1px_3px_rgba(0,0,0,.7)]" : ""}`} />
        </a>
      <header className="pointer-events-none fixed right-[var(--pad)] top-[clamp(14px,2.6vh,28px)] z-50">
        <a
          ref={talk}
          href="#contact"
          onClick={(e) => {
            e.preventDefault();
            scrollToY(document.documentElement.scrollHeight);
          }}
          className={`pointer-events-auto block rounded-full border px-[clamp(16px,1.4vw,26px)] py-[clamp(8px,0.6vw,11px)] text-[clamp(13px,0.86vw,15px)] backdrop-blur-md transition-[background-color,color,border-color,transform] duration-200 hover:scale-[1.035] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 ${darkLogo ? "border-black/25 bg-black/5 text-black hover:border-black hover:bg-black hover:text-white focus-visible:outline-black" : "border-white/30 bg-black/45 text-white hover:border-white hover:bg-white hover:text-black focus-visible:outline-white"}`}
        >
          Let’s talk
        </a>
      </header>

      <nav
        aria-label="Chapters"
        className="fixed right-[clamp(2px,1.2vw,24px)] top-1/2 z-50 -translate-y-1/2 mix-blend-difference"
      >
        <ol className="flex flex-col items-end">
          {CHAPTERS.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => scrollToY(chapterTop(c.id) + 2, () => {
                  if (!reduced && "autoplay" in c && c.autoplay) {
                    window.dispatchEvent(new CustomEvent(EV_PLAY_CHAPTER, { detail: { id: c.id } }));
                  }
                })}
                aria-label={`Chapter ${i + 1}: ${c.label}`}
                aria-current={i === active ? "step" : undefined}
                className={`rail-btn ${i < active ? "is-past" : ""} ${i === active ? "is-active" : ""}`}
              >
                <span ref={(el) => void (fills.current[i] = el)} className="rail-fill" />
                <span className="rail-tip eyebrow text-white">
                  {c.label}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
