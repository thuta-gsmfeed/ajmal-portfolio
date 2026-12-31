"use client";

import { useEffect, useRef, useState } from "react";
import { mountNearViewport } from "@/scroll-film/lib/mountNearViewport";

export function CoolmixShippingGlobe() {
  const root = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    // Closing chapter: do not compete with the opening film for the connection.
    // Observe the section, because the stage itself is fixed on phones.
    return mountNearViewport(element.closest("section") ?? element, async () => {
      try {
        const { mountShippingGlobe } = await import("./shipping-globe");
        return () => mountShippingGlobe(element);
      } catch (error) {
        setFailed(true);
        throw error;
      }
    }, "500% 0px");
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
