"use client";

import { useEffect, useRef, useState } from "react";

export function CoolmixShippingGlobe() {
  const root = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    void import("./shipping-globe").then(({ mountShippingGlobe }) => {
      if (!disposed) cleanup = mountShippingGlobe(element);
    }).catch(() => { if (!disposed) setFailed(true); });
    return () => { disposed = true; cleanup?.(); };
  }, []);

  return (
    <div ref={root} className="network-globe" data-events-globe>
      <div className="network-globe__shadow network-globe__shadow--orange" aria-hidden="true" />
      <div className="network-globe__shadow network-globe__shadow--blue" aria-hidden="true" />
      <div className="network-globe__shadow network-globe__shadow--blue-plus" aria-hidden="true" />
      <div className="network-globe__shadow network-globe__shadow--orange-plus" aria-hidden="true" />
      <canvas
        className="network-globe__canvas"
        data-events-globe-canvas
        aria-label="Interactive globe showing worldwide business connections"
      />
      <div className="network-globe__labels" data-events-globe-labels aria-hidden="true" />
      <div className="network-globe__loading" data-events-globe-loading>{failed ? "Worldwide business connections" : "Loading worldwide routes…"}</div>
    </div>
  );
}
