import { Fragment, type ReactNode } from "react";

/** Split copy into word spans (`.w`) for scrubbed reveals. Server-renderable. */
export function Words({ text, className = "" }: { text: string; className?: string }) {
  // Keep the closing pair together so animated copy cannot end on one word.
  const words = text.replace(/ (\S+)\s*$/, "\u00a0$1").split(" ");
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className={`w ${className}`}>{w}</span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

/** Split copy into character spans (`.ch`), keeping words unbreakable. */
export function Chars({ text, className = "" }: { text: string; className?: string }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="wd">
            {Array.from(w).map((c, j) => (
              <span key={j} className={`ch ${className}`}>
                {c}
              </span>
            ))}
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

/** Lines that rise out of a mask. Animate `.ln` from yPercent 110. */
export function Lines({ lines, className = "" }: { lines: ReactNode[]; className?: string }) {
  return (
    <>
      {lines.map((l, i) => (
        <span key={i} className="ln-mask">
          <span className={`ln ${className}`}>{l}</span>
        </span>
      ))}
    </>
  );
}
