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

## All-device implementation

The branded opening loader now waits for fonts, decoded logo artwork, and the first decoded Journey video frame before handing the logo into the opening. Readiness-stage progress is not presented as a download percentage. It holds for at least 700 ms, times out after eight seconds plus the short exit animation, restores scrolling on exit/unmount, and skips animation for reduced motion. Browser checks cover successful, delayed and failed media plus reduced motion.

Desktop, tablets and phones now use a single scroll-derived seek loop, following the reference's eased playhead with a `video.seeking` guard. Hybrid native playback/seek switches were removed. Ordinary wheel, touch and keyboard gestures never start a timed chapter animation or stop Lenis. The legacy chapter hook handles only explicit rail-button playback, which immediately yields to new input and never locks scrolling, even while media loads.

Within two viewport heights, videos attempt complete local preparation. If it finishes within 1.5 seconds, a Blob URL makes every downloaded frame seekable without further range requests. Slow preparation aborts and returns the progressive video URL instead of holding the page. Beyond four viewports, buffers and object URLs are released; revisiting prepares from HTTP cache. This avoids the reference's unconditional queue of all videos and bounds retained media memory.

New delivery files use original dimensions/frame rates, H.264 CRF 18, a six-frame GOP and faststart. Originals are untouched. Desktop Journey already uses an eight-frame GOP and remains unchanged; re-encoding it would increase size without a useful benefit. Portrait Journey remains portrait. Founder converts 10-bit HEVC to 8-bit H.264 for broader hardware decoding. These are high-quality delivery transcodes, not lossless copies.

| Delivery | Resolution | FPS | Size (decimal MB) | Full-clip SSIM against source |
| --- | --- | ---: | ---: | ---: |
| Truck | 1920×1080 | 24 | 23.43 | 0.994802 |
| Founder | 1920×1080 | 24 | 11.77 | 0.996343 |
| Portrait Journey | 832×1080 | 24 | 14.55 | 0.993751 |
| Yachts | 1920×1080 | 30 | 18.80 | 0.996660 |

SSIM is structural similarity, not a guarantee of indistinguishable perception. Validate on physical displays, especially gradients in Founder's bit-depth conversion. `scripts/generate-scrub-videos.mjs` regenerates absent delivery outputs without scaling or FPS conversion. The prior 720px WebP and 55 MiB all-keyframe approaches are inactive.

Lenis remains desktop-only and touch scrolling remains native. ScrollTrigger retains `ignoreMobileResize: true`. Mobile exits use opacity/transforms where possible. Pinned Borders uses `svh`; the unpinned footer uses `100dvh`. Packing skips unchanged progress and the HUD avoids per-scroll React state updates. Reduced motion remains static.

Projectmix maps caption position to its animation segments, with a short follow, centered caption entrances, and keyword overrides cleared by scrolling. Its opening logo-to-dashboard handoff auto-plays over the initial 1.4 viewport heights, using the prior timing, and stops at the complete Projectmix lockup. Re-entering that same range from below auto-plays it backward to the start. The initiating wheel/trackpad gesture’s continuing momentum is consumed during this short handoff so one gesture completes it. Same-direction wheel events let the short handoff finish; direction reversal, new touch/pointer, keyboard input or chapter navigation cancels it. Lenis is never stopped. Reduced motion skips this autoplay. The subsequent product tour remains scroll-driven.

## Coolmix events globe reference

Inspected the local Coolmix events Blade page, `public/store/js/events-globe.js` and `public/store/css/events-globe.css`. Its events mode uses 36,000 land sampling candidates, 1.05-degree coastline sampling, mobile camera Z 355, FOV 38 degrees, radius 100, and dot scale 1. Its renderer permits DPR 2 with an 8-million-pixel area limit. Its smallest-screen frame is 440 CSS pixels high and its labels are 10px.

The portfolio previously used shipping-mode sampling (22,000 / 1.35 degrees), mobile camera Z 410 and dot scale 1.9. Mobile now uses a separate precomputed events-detail point asset, camera Z 355, dot scale 1 and 10px labels. The existing portfolio section geometry is retained. DPR remains capped at 1.5 as requested, rather than copying the reference's DPR 2. Desktop keeps its original shipping point asset and camera.

Both globes stop work when offscreen/hidden and preserve vertical touch scrolling. The Three.js globe also checks the film stage's visibility and opacity: a fixed hidden stage may still geometrically intersect the viewport. Its existing mobile 30 fps limit remains.

Mobile globe shadows and labels can overflow the globe square, eliminating the hard rectangular cut around the glow. Labels are clamped within the viewport and positioned with transforms. The outer scene continues to contain the artwork within the screen.

## Verification

Build/lint and automated tests cover source selection, prepared-media success, timeout/progressive fallback, URL cleanup, aborts, and non-blocking input during rail playback. Browser checks cover desktop 1440×900, touch tablet 1024×768 and phone 390×844 at 4× CPU throttling, including forward/reverse video seeking and original source dimensions. Real iPhone/Safari, Android/Chrome and physical desktop hardware remain necessary for sustained GPU/thermal, codec, cellular and perception checks.

Earlier zero-seeking counts described the superseded WebP implementation and do not apply to video scrubbing. Current behavior intentionally seeks short-GOP files. The original masters still include files above Cloudflare's 25 MiB per-asset limit; the new delivery copies are below it, but deployment of the full public directory still needs a separate asset arrangement for those masters.
