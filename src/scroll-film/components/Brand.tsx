/* eslint-disable @next/next/no-img-element */

export function CoolmixLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[0.32em] ${className}`} style={{ height: "1em" }}>
      <img src="/brand/coolmix-icon.svg" alt="" className="h-[0.94em] w-auto" draggable={false} />
      <img src="/brand/coolmix-word.svg" alt="coolmix" className="h-[0.5em] w-auto" draggable={false} />
    </span>
  );
}

export function GholzadLockup({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  return (
    <div className={`flex flex-col items-center ${className}`}>
      <img src={`/brand/gholzad-05${dark ? "" : "-white"}.svg`} alt="Gholzad Management Group" className="w-full" draggable={false} />
    </div>
  );
}
