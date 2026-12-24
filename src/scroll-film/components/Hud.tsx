"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/scroll-film/lib/gsap";
import { CHAPTERS } from "@/scroll-film/lib/data";
import { scrollToY } from "@/scroll-film/lib/scroll";

/** Where a chapter "starts" for navigation: after its transition has landed. */
function chapterTop(id: string) {
  const el = document.getElementById(id);
  if (!el) return 0;
  const lead = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : Number(el.dataset.lead ?? 0);
  return el.getBoundingClientRect().top + window.scrollY + lead * window.innerHeight;
}

const pad2 = (n: number) => String(Math.floor(n)).padStart(2, "0");

/**
 * Film navigation: mark, one call to action, and the vertical chapter rail.
 */
export default function Hud({ reduced }: { reduced: boolean }) {
  const [active, setActive] = useState(0);
  const fills = useRef<Array<HTMLSpanElement | null>>([]);
  const talk = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    let tops: number[] = [];
    let current = -1;
    const measure = () => {
      tops = CHAPTERS.map((c) => chapterTop(c.id));
    };
    const update = () => {
      const y = window.scrollY + 2;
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

  // Magnetic call to action for fine pointers.
  useEffect(() => {
    const el = talk.current;
    if (!el || reduced || !window.matchMedia("(pointer: fine)").matches) return;
    const x = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1,0.45)" });
    const y = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1,0.45)" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const inside = Math.hypot(dx, dy) < Math.max(r.width, r.height) * 1.1;
      x(inside ? dx * 0.3 : 0);
      y(inside ? dy * 0.3 : 0);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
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
          className="fixed left-[var(--pad)] top-[clamp(14px,2.6vh,28px)] z-50 block mix-blend-difference"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/gholzad-mark-white.svg" alt="" className="h-[clamp(34px,2.6vw,48px)] w-auto" />
        </a>
      <header className="pointer-events-none fixed right-[var(--pad)] top-[clamp(14px,2.6vh,28px)] z-50">
        <a
          ref={talk}
          href="#contact"
          onClick={(e) => {
            e.preventDefault();
            scrollToY(document.documentElement.scrollHeight);
          }}
          className="pointer-events-auto block rounded-full border border-white/20 bg-black/[0.45] px-[clamp(16px,1.4vw,26px)] py-[clamp(8px,0.6vw,11px)] text-[clamp(13px,0.86vw,15px)] text-white backdrop-blur-md transition-colors duration-300 hover:bg-white hover:text-black"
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
                onClick={() => scrollToY(chapterTop(c.id) + 2)}
                aria-label={`Chapter ${i + 1}: ${c.label}`}
                aria-current={i === active ? "step" : undefined}
                className={`rail-btn ${i < active ? "is-past" : ""} ${i === active ? "is-active" : ""}`}
              >
                <span ref={(el) => void (fills.current[i] = el)} className="rail-fill" />
                <span className="rail-tip eyebrow text-white">
                  <span className="mr-2 text-white/50">{pad2(i + 1)}</span>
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
