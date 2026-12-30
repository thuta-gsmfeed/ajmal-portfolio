# Mobile scroll rendering

## Inventory inspected before edits

| Scene | Scroll-driven rendering |
| --- | --- |
| Journey | GSAP timeline and text reveals; video time mapped to narrative beats; React Three Fiber starfield shader uniforms |
| Founder | GSAP text and media transforms; video time mapped to standing/walking poses |
| Climb | GSAP camera transform variables, chart clipping, text and year reveals |
| Vision | GSAP text, brand transitions and shared-logo handoff |
| Coolmix | GSAP copy; Three.js and photo-layer canvas packing scene driven by progress refs |
| Logistics | GSAP text; truck video mapped to 0–20.864 seconds |
| Yachts | GSAP media scale and text; video mapped to 0–13.1 seconds |
| gsmfeed | GSAP logo zoom and tagline |
| Network | GSAP handoff; DOM product tour and draggable 2D canvas globe |
| Projectmix | GSAP logo handoff; DOM/SVG product tour and caption navigation |
| Borders | GSAP text and globe entrance; draggable Three.js shipping globe |
| Footer / HUD | GSAP footer reveal; native scroll measurements and progress transforms |
| Case studies | Framer Motion scroll progress, hero scale/translation; videos use ordinary playback, not seeking |

Previously all four scrubbed videos used `currentTime` updates on the GSAP ticker. The truck alternated native forward playback with seeks. Long-GOP reverse seeking repeatedly decodes interdependent frames; gesture-driven scroll writes, blur/brightness paints and concurrent canvas work compound the cost. Desktop retains its media path, including the existing `video.seeking` guard.

## Mobile implementation

`ScrubVideo` chooses `ScrollSequence` on small screens or coarse-pointer devices. The existing chapter time mappings, sticky geometry, copy and section order remain intact. Each manifest indexes concatenated independent WebPs in `frames.bin`, avoiding hundreds of HTTP requests. No extra application library is used.

Loading begins within one viewport. The poster stays beneath the canvas until the first decoded frame. A 12-entry LRU bounds decoded bitmap memory; compressed frame blobs remain available while approaching or within the scene. Fast flings paint the closest available frame while decoding catches up, rather than waiting for an exact moving target. Forward and reverse scrolling use the same time-to-frame mapping.

The rAF loop runs only within 25% of the viewport, pauses when the document is hidden, and draws only when the displayed index changes or the canvas resizes. Cover cropping matches each scene's object position; the canvas pixel ratio is capped at 1.5. Leaving the approach region aborts loading and releases compressed and decoded resources. Unmount disconnects observers, aborts fetches and cancels rAF.

Lenis, gesture interception and Projectmix's automatic scroll writes are disabled on touch devices. ScrollTrigger's existing `ignoreMobileResize: true` is retained. Mobile blur exits use opacity/transforms, and brightness fades use a black opacity overlay. Pinned mobile Borders geometry uses `svh`; the unpinned footer uses `100dvh` so Safari's expanded viewport is completely covered at the end of the page. Packing redraws skip unchanged progress. HUD React state updates occur only at chapter or logo-color transitions. Reduced motion renders static chapter images and readable copy.

## Sequence assets

All frames are 720 pixels wide, WebP quality 45, with original aspect ratios. Pack sizes exclude small JSON manifests.

| Source | Frames | FPS | Pack size |
| --- | ---: | ---: | ---: |
| Truck original | 314 | 15 | 4.10 MiB |
| Founder | 286 | 15 | 1.72 MiB |
| Yacht company | 197 | 15 | 1.94 MiB |
| Vertical Journey original | 301 | 10 | 4.45 MiB |

Journey's initial 15 fps export exceeded 5 MiB, so its frame count was reduced. `scripts/generate-mobile-sequences.mjs` enforces a 5 MiB budget and uses 10 fps for future Journey exports. It requires FFmpeg and empty output directories, and changes no original video. Generated packs are silent image data.

## Coolmix events globe reference

Inspected the local Coolmix events Blade page, `public/store/js/events-globe.js` and `public/store/css/events-globe.css`. Its events mode uses 36,000 land sampling candidates, 1.05-degree coastline sampling, mobile camera Z 355, FOV 38 degrees, radius 100, and dot scale 1. Its renderer permits DPR 2 with an 8-million-pixel area limit. Its smallest-screen frame is 440 CSS pixels high and its labels are 10px.

The portfolio previously used shipping-mode sampling (22,000 / 1.35 degrees), mobile camera Z 410 and dot scale 1.9. Mobile now uses a separate precomputed events-detail point asset, camera Z 355, dot scale 1 and 10px labels. The existing portfolio section geometry is retained. DPR remains capped at 1.5 as requested, rather than copying the reference's DPR 2. Desktop keeps its original shipping point asset and camera.

Both globes stop work when offscreen/hidden and preserve vertical touch scrolling. The Three.js globe also checks the film stage's visibility and opacity: a fixed hidden stage may still geometrically intersect the viewport. Its existing mobile 30 fps limit remains.

Mobile globe shadows and labels can overflow the globe square, eliminating the hard rectangular cut around the glow. Labels are clamped within the viewport and positioned with transforms. The outer scene continues to contain the artwork within the screen.

## Verification

Build, lint and Node tests pass. Automated Chromium checks use a 390×844 mobile viewport, DPR 3 and 4× CPU throttling, with forward and reverse scroll sweeps. These are synthetic local measurements, not real-phone FPS guarantees.

The final comparison ran sequentially without a concurrent build, against the unchanged source snapshot and the updated source. Each scene used a 2.5-second forward sweep and a 2.5-second reverse sweep across up to six viewport heights, after loading near the scene.

| Scene | Seeking events before → after | Page rAF p95 before → after |
| --- | ---: | ---: |
| Truck | 75 → 0 | 16.8 → 16.7 ms |
| Founder | 118 → 0 | 16.8 → 16.8 ms |
| Yachts | 103 → 0 | 16.7 → 16.7 ms |
| Journey | 144 → 0 | 16.8 → 16.7 ms |

Seeking counts include nearby page media during the sweep. Page rAF timings measure scheduling, not video-decoder presentation; the fast local machine stayed near 60 Hz in both versions. The verified change is elimination of mobile video seeking, with 227–297 changed canvas-frame draws per sweep and no runtime errors. This does not establish a real-device FPS improvement. Journey retained one rAF gap above 50 ms in each version.

Functional checks cover native touch swipes, canvas resize to 430px, static reduced-motion output, desktop retaining four original video elements, globe DPR, vertical swipes over the globe and zero globe draws while its fixed stage is hidden. Browser runs reported no runtime errors.

Real iPhone Safari and Android Chrome still need checks for cold-cache cellular loading, fast flings/reversals, orientation changes, browser toolbar expansion, memory pressure during repeated chapter visits, globe sharpness/dragging and sustained thermal performance. Cloudflare deployment remains blocked by the pre-existing oversized original Journey and truck assets; the new packs are each below 5 MiB.
