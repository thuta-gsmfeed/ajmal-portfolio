/* eslint-disable @next/next/no-img-element */

export function GholzadLockup({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  return (
    <div className={`flex flex-col items-center ${className}`}>
      <img src={`/brand/gholzad-05${dark ? "" : "-white"}.svg`} alt="Gholzad Management Group" className="w-full" draggable={false} />
    </div>
  );
}
