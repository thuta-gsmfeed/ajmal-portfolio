"use client";

import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";
import { EV_NAVIGATE, EV_PLAY_CHAPTER, scroller } from "@/scroll-film/lib/scroll";
import { useTouchDevice } from "@/scroll-film/lib/hooks";

let climbPlaybackActive = false;
let climbAwaitingGesture = false;
let climbGestureTime = 0;

type Stop = { t: number; end?: number };

/** One wheel/swipe gesture plays a complete country, then waits for a new gesture. */
export function useCountryPlayback(reduced: boolean, stops: Stop[], timeAt: (screen: number) => number, screenAt: (time: number) => number, start: number, end: number, closingScreen = end, durationFor?: (from: number, to: number) => number, finalScreen = closingScreen, sectionId = "journey", activationScreen = 0, autoplayEndTime?: number) {
  const touch = useTouchDevice();
  useEffect(() => {
    // Touch scroll remains native: no gesture interception or animated scroll writes.
    if (reduced || touch) return;
    let animation: gsap.core.Timeline | undefined;
    let pendingPlayback: AbortController | undefined;
    let stopAutomaticPlayback: (() => void) | undefined;
    const cancelPlayback = () => {
      if (sectionId === "climb" && climbPlaybackActive) {
        climbPlaybackActive = false;
        climbAwaitingGesture = true;
        climbGestureTime = performance.now();
      }
      animation?.kill();
      pendingPlayback?.abort();
      pendingPlayback = undefined;
      stopAutomaticPlayback?.();
      stopAutomaticPlayback = undefined;
    };
    let busy = false;
    let playbackDirection = 1;
    let manualUntil = 0;
    let lastInput = 0;
    let finished = -1;
    let lastDirection = 1;
    let closingDone = false;
    let finalDone = false;
    let touchY = 0;
    const write = (screen: number) => {
      const section = document.getElementById(sectionId);
      if (!section) return;
      const y = section.getBoundingClientRect().top + window.scrollY + screen * window.innerHeight;
      if (scroller.lenis) scroller.lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
      ScrollTrigger.update();
    };
    const advance = (direction: number, event: Event) => {
      if (scroller.navigating) return;
      const section = document.getElementById(sectionId);
      if (!section) return;
      const screen = -section.getBoundingClientRect().top / window.innerHeight;
      if (screen < activationScreen - 0.05 || screen > finalScreen + 0.05) return;
      if (event.target instanceof Element && event.target.closest("a,button,input,textarea,select")) return;
      const now = performance.now();
      if (sectionId === "vision" && direction > 0 && (climbPlaybackActive || climbAwaitingGesture)) {
        const freshGesture = !climbPlaybackActive && now - climbGestureTime > 400;
        climbGestureTime = now;
        if (!freshGesture) {
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
        climbAwaitingGesture = false;
      }

      const quiet = now - lastInput > 220;
      lastInput = now;
      const captionTour = sectionId === "projectmix" || sectionId === "network";
      if ((captionTour || sectionId === "climb") && busy && direction === playbackDirection) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      // A new gesture takes control immediately; momentum from the initiating
      // gesture is ignored so a single wheel action still starts playback.
      if (busy && (quiet || direction !== playbackDirection)) {
        cancelPlayback();
        busy = false;
        finished = -1;
        closingDone = false;
        finalDone = false;
        manualUntil = now + 500;
        scroller.lenis?.start();
        return;
      }
      if (now < manualUntil) {
        manualUntil = now + 500;
        return;
      }
      if (direction < 0 && (screen < start || (!busy && finished === 0 && lastDirection === -1))) return;
      if ((sectionId === "climb" || sectionId === "logistics") && !busy && finished === stops.length - 1 && lastDirection === 1 && direction > 0 && !quiet) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (!busy && direction > 0 && finalScreen === end && screen >= end - 0.02) return;
      if (direction > 0 && !busy && finished === stops.length - 1 && lastDirection === 1 && closingScreen === end) return;
      if (direction > 0 && (finalDone || (closingDone && finalScreen === closingScreen))) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (busy || !quiet) return;
      playbackDirection = direction;
      const playFinal = direction > 0 && finalScreen > closingScreen && (closingDone || screen >= closingScreen - 0.02);
      const reverseFinal = direction < 0 && screen > closingScreen + 0.05;
      if (playFinal || reverseFinal) {
        busy = true;
        scroller.lenis?.stop();
        const driver = { screen };
        animation = gsap.timeline({ onComplete: () => {
          busy = false;
          closingDone = true;
          finalDone = playFinal;
          lastInput = performance.now();
          scroller.lenis?.start();
        } });
        animation.to(driver, { screen: playFinal ? finalScreen : closingScreen, duration: 3.5, ease: "none", onUpdate: () => write(driver.screen) });
        return;
      }
      if (direction > 0 && closingScreen > end && ((finished === stops.length - 1 && lastDirection === 1) || screen >= end - 0.08)) {
        busy = true;
        scroller.lenis?.stop();
        const driver = { screen };
        animation = gsap.timeline({ onComplete: () => {
          busy = false;
          closingDone = true;
          lastInput = performance.now();
          scroller.lenis?.start();
        } });
        animation.to(driver, { screen: closingScreen, duration: 4.5, ease: "none", onUpdate: () => write(driver.screen) });
        return;
      }
      if (direction < 0 && screen > end + 0.05) {
        busy = true;
        scroller.lenis?.stop();
        const driver = { screen };
        animation = gsap.timeline({ onComplete: () => {
          busy = false;
          closingDone = false;
          finished = stops.length - 1;
          lastDirection = 1;
          lastInput = performance.now();
          scroller.lenis?.start();
        } });
        animation.to(driver, { screen: end - 0.01, duration: 4.5, ease: "none", onUpdate: () => write(driver.screen) });
        return;
      }
      closingDone = false;
      finalDone = false;
      const time = timeAt(screen);
      let current = 0;
      for (let i = 0; i < stops.length; i++) if (time >= stops[i].t) current = i;
      const nextCaption = direction > 0
        ? stops.findIndex(stop => stop.t > time + 0.05)
        : stops.reduce((found, stop, i) => stop.t < time - 0.05 ? i : found, -1);
      const index = captionTour
        ? nextCaption
        : finished >= 0 ? finished + (direction === lastDirection ? direction : 0) : current;
      if (index < 0 || index >= stops.length) return;
      busy = true;
      scroller.lenis?.stop();
      const from = stops[index].t;
      const to = (stops[index].end ?? stops[index + 1]?.t ?? 30) - 0.045;
      const initialTime = finished < 0 && time >= from && time <= to ? time : direction > 0 ? from : to;
      const finalTime = direction > 0 ? to : from;
      const driver = { time: initialTime, screen };
      if (sectionId === "climb") climbPlaybackActive = true;
      animation = gsap.timeline({ onComplete: () => {
        busy = false;
        finished = index;
        if (sectionId === "climb") {
          climbPlaybackActive = false;
          climbAwaitingGesture = direction > 0;
          climbGestureTime = performance.now();
        }
        lastDirection = direction;
        lastInput = performance.now();
        if (sectionId === "climb") write(screenAt(finalTime));
        scroller.lenis?.start();
      } });
      if (sectionId === "projectmix" || sectionId === "network") {
        animation.to(driver, { screen: screenAt(direction > 0 ? to : from), duration: durationFor?.(from, to) ?? 3.5,
          ease: "sine.inOut", onUpdate: () => write(driver.screen) });
        return;
      }
      animation.to(driver, { screen: screenAt(initialTime), duration: screen < start ? (sectionId === "journey" ? 2.2 : 0.7) : 0.3, ease: "power2.inOut", onUpdate: () => write(driver.screen) })
        .to(driver, { time: finalTime, duration: durationFor?.(from, to) ?? Math.max(0.15, Math.abs(finalTime - initialTime)), ease: sectionId === "network" ? "sine.inOut" : "none", onUpdate: () => write(screenAt(driver.time)) });
    };
    const wheel = (event: WheelEvent) => {
      const distance = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
      if (!event.ctrlKey && distance > 2) advance(Math.sign(event.deltaY), event);
    };
    const touchStart = (event: TouchEvent) => { touchY = event.touches[0]?.clientY ?? 0; };
    const touchMove = (event: TouchEvent) => {
      // Leave multi-finger gestures to the browser's pinch zoom.
      if (event.touches.length !== 1) return;
      const delta = touchY - (event.touches[0]?.clientY ?? touchY);
      if (Math.abs(delta) > 25) { advance(Math.sign(delta), event); touchY = event.touches[0]?.clientY ?? touchY; }
    };
    const key = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (["ArrowDown", "PageDown", " "].includes(event.key)) advance(1, event);
      if (["ArrowUp", "PageUp"].includes(event.key)) advance(-1, event);
      if (event.key === "Escape") { cancelPlayback(); busy = false; scroller.lenis?.start(); }
    };
    const navigate = () => {
      cancelPlayback();
      if (busy) scroller.lenis?.start();
      busy = false;
      finished = -1;
      closingDone = false;
      finalDone = false;
      manualUntil = 0;
      lastInput = 0;
    };
    const playChapter = (event: Event) => {
      if ((event as CustomEvent<{ id: string }>).detail?.id !== sectionId) return;
      const section = document.getElementById(sectionId);
      if (!section) return;
      const video = section.querySelector("video");
      if (!video) return;
      navigate();
      busy = true;
      playbackDirection = 1;
      lastInput = performance.now();
      scroller.lenis?.stop();
      write(start);
      const play = () => {
        pendingPlayback?.abort();
        pendingPlayback = undefined;
        const from = timeAt(start);
        const to = autoplayEndTime ?? timeAt(end);
        video.currentTime = from;
        video.playbackRate = 1;
        video.dataset.chapterPlayback = "auto";
        const tick = () => {
          write(screenAt(Math.min(video.currentTime, to)));
          if (video.ended || video.currentTime >= to - 0.05) {
            cancelPlayback();
            video.currentTime = to;
            write(screenAt(to));
            busy = false;
            finished = stops.findIndex((stop, index) => to <= (stop.end ?? stops[index + 1]?.t ?? timeAt(end)));
            lastDirection = 1;
            lastInput = performance.now();
            scroller.lenis?.start();
          }
        };
        const stop = () => {
          gsap.ticker.remove(tick);
          video.removeEventListener("error", navigate);
          video.pause();
          delete video.dataset.chapterPlayback;
        };
        stopAutomaticPlayback = stop;
        video.addEventListener("error", navigate, { once: true });
        gsap.ticker.add(tick);
        void video.play().catch(() => { if (stopAutomaticPlayback === stop) navigate(); });
      };
      if (video.readyState < 2) {
        pendingPlayback = new AbortController();
        video.addEventListener("loadeddata", play, { once: true, signal: pendingPlayback.signal });
        video.addEventListener("error", navigate, { once: true, signal: pendingPlayback.signal });
      } else play();
    };
    window.addEventListener(EV_NAVIGATE, navigate);
    window.addEventListener(EV_PLAY_CHAPTER, playChapter);
    window.addEventListener("wheel", wheel, { passive: false, capture: true });
    window.addEventListener("touchstart", touchStart, { passive: true });
    window.addEventListener("touchmove", touchMove, { passive: false, capture: true });
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener(EV_NAVIGATE, navigate);
      window.removeEventListener(EV_PLAY_CHAPTER, playChapter);
      cancelPlayback();
      if (busy) scroller.lenis?.start();
      window.removeEventListener("wheel", wheel, true);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", touchMove, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [reduced, touch, stops, timeAt, screenAt, start, end, closingScreen, durationFor, finalScreen, sectionId, activationScreen, autoplayEndTime]);
}
