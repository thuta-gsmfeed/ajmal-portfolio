# Mobile scroll rendering

## Two-tier films (31 December 2026)

This section supersedes the statements below about progressive range loading on touch clients and limited connections.

**Quality.** Phones get the `phone-v1` films, with the original 1080px height and frame rate: Founder, Truck and Yachts are the same files as before, and Journey is re-encoded without B-frames at SSIM 0.9940 against its master (the earlier `journey-portrait.mp4` scored 0.9938). The `lite-v1` copies (576px high, SSIM about 0.966) are only a stand-in while those download; they remain only when the browser asks to save data. The short-lived `phone-v2` encodes were lower quality and are unused. Masters are unchanged.

**Cause.** Scroll-driven films seek constantly. Phones streamed 34 MB of film through range requests, so every seek outside the buffer waited for the network while the picture stood still. The opening film was the largest at 14.5 MB. The last chapter's globe also downloaded during the opening.

**Change.** Small films are downloaded whole into memory ahead of their chapter; full-quality ones replace them as soon as they have downloaded. See `film-tiers.ts` and `ScrubVideo.tsx`.

**Follow-up.** Founder, Truck and Yachts could still stand still for two reasons. iOS may load no frames until a video has been played once, while the scrubber waited for a frame before its first seek; `prime` now plays and stops each film as soon as it has a source, and seeks need metadata only. Films were also fetched only within eight viewports, too late for flings and jumps; all four small films now queue when the page opens, and a chapter the visitor jumps to goes first. All small films are attached from page opening and stay attached, so scrolling back behaves like scrolling forward. The full-quality film replaces the small one as soon as it has downloaded and painted its frame, moving or resting. `ensurePainted` repeats the play/stop until the current frame is really on screen, because iOS can leave `play()` waiting while a chapter is hidden. The truck chapter is three screens longer, which brings it from 5.3 to 3.0 seconds of film per screen; Journey averages 2.7. The iOS case was reproduced by simulating that loading rule in Chrome, not on an iPhone.

Emulated phone (390×844, DPR 3, 2× CPU slowdown, desktop Chrome engine), continuous scroll at 1.3 screens per second. Frozen means time spent in gaps over 250 ms between painted video frames.

| Connection | Film | Frames/s before | after | Time frozen before | after |
| --- | --- | ---: | ---: | ---: | ---: |
| 1.6 Mbps, 150 ms | journey | 1.7 | 18.7 | 92% | 28% |
| 1.6 Mbps, 150 ms | founder | 1.6 | 26.8 | 97% | 0% |
| 1.6 Mbps, 150 ms | logistics | 2.5 | 24 | 85% | 0% |
| 1.6 Mbps, 150 ms | yachts | 0.7 | 29.4 | 99% | 0% |
| 9 Mbps, 80 ms | journey | 9.1 | 24.6 | 49% | 0% |
| 9 Mbps, 80 ms | founder | 23.5 | 24.3 | 0% | 0% |
| 9 Mbps, 80 ms | logistics | 14.8 | 25.8 | 35% | 0% |
| 9 Mbps, 80 ms | yachts | 10.4 | 25.3 | 42% | 0% |
| 40 Mbps, 20 ms | journey | 17.4 | 24.9 | 0% | 0% |
| 40 Mbps, 20 ms | founder | 23.7 | 24.9 | 0% | 0% |
| 40 Mbps, 20 ms | logistics | 23.3 | 24 | 0% | 0% |
| 40 Mbps, 20 ms | yachts | 22.7 | 25.3 | 0% | 0% |

The table predates the return to full-quality films. Repeated with them: no freeze over 250 ms at 9 or 40 Mbps, 21 to 25 frames per second. Share of frames in full quality at 9 Mbps and 1.3 screens per second: Journey 0%, Founder 0%, Truck 100%, Yachts 74%; at 0.8 screens per second Founder reaches 86%, Truck and Yachts 100%. At 40 Mbps Journey reaches 79% and the others 100%. At 1.6 Mbps the quick scroll finished before any full film arrived.

Not covered: a physical iPhone or Android phone.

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

Desktop, tablets and phones use a single scroll-derived seek loop with a `video.seeking` guard. Video targets now come from the chapter timeline's `onUpdate`, so text and media share its easing and final settle. The decoder seeks directly to the newest source frame, rather than easing each individual seek again, with a maximum of 30 seeks per second even on 120 Hz displays. Hybrid native playback/seek switches were removed. The legacy chapter hook handles only explicit rail-button playback, which immediately yields to new input and never locks scrolling, even while media loads.

Within two viewport heights, touch clients and connections marked as limited immediately assign the progressive video URL. They no longer attempt a full-file fetch that is thrown away after 1.5 seconds: the 23.43 MB truck alone would need about 125 Mbps to meet that deadline. Other desktop clients retain complete Blob preparation with a 1.5-second progressive fallback. Beyond four viewports, buffers and object URLs are released. Production headers checked at `www.gholzad.com` returned `206 Partial Content`, `Content-Type: video/mp4`, and valid byte ranges for Truck and portrait Journey.

Full landscape delivery files use original dimensions/frame rates, H.264 CRF 18, a six-frame GOP and faststart. Originals are untouched. Desktop Journey already uses an eight-frame GOP and remains unchanged. Portrait Journey remains portrait. Founder converts 10-bit HEVC to 8-bit H.264 for broader hardware decoding. These are delivery transcodes, not lossless copies.

| Delivery | Resolution | FPS | Size (decimal MB) | Full-clip SSIM against source |
| --- | --- | ---: | ---: | ---: |
| Truck | 1920×1080 | 24 | 23.43 | 0.994802 |
| Founder | 1920×1080 | 24 | 11.77 | 0.996343 |
| Portrait Journey | 832×1080 | 24 | 14.55 | 0.993751 |
| Yachts | 1920×1080 | 30 | 18.80 | 0.996660 |

SSIM is structural similarity, not a guarantee of indistinguishable perception. Validate on physical displays, especially gradients in Founder's bit-depth conversion. `scripts/generate-scrub-videos.mjs` regenerates absent delivery outputs without scaling or FPS conversion. The prior 720px WebP and 55 MiB all-keyframe approaches are inactive.

Tall phones (`max-width: 767px` and aspect ratio at most 2/3) now use cropped copies under `phone-v1/`. Their crops preserve the existing object-cover framing at 80% horizontal position for Founder and 50% for Truck/Yachts. They retain the original 1080px height and FPS, use H.264 CRF 22, six-frame GOP, no B-frames, one reference frame and faststart. Viewports wider than 2/3 retain full landscape footage; source selection updates on orientation/layout changes. Generate missing copies with `scripts/generate-phone-videos.mjs`.

| Phone delivery | Resolution | FPS | Size (decimal MB) | Full-clip SSIM against matching source crop |
| --- | --- | ---: | ---: | ---: |
| Founder | 1296×1080 | 24 | 4.79 | 0.993783 |
| Truck | 810×1080 | 24 | 6.63 | 0.992105 |
| Yachts | 810×1080 | 30 | 8.26 | 0.990389 |

The three phone files total 19.68 MB instead of 54.00 MB (63.6% less transfer), with 32.5% fewer decoded pixels per Founder frame and 57.8% fewer for Truck/Yachts. This does not eliminate bandwidth limits during rapid cold-cache seeking.

Lenis is now skipped entirely on touch devices, including its ticker; touch scrolling remains native. ScrollTrigger retains `ignoreMobileResize: true`. Permanent `will-change` hints were removed from every animated word, character and line. On touch/mobile the grain is static, viewport-sized and uses normal blending, rather than an animated overlay covering four viewport areas. Journey's mobile exits use opacity/transforms instead of blur, matching the other mobile chapters. Pinned Borders uses `svh`; the unpinned footer uses `100dvh`. Packing skips unchanged progress and the HUD avoids per-scroll React state updates. Reduced motion remains static.

Projectmix maps caption position to its animation segments, with a short follow, centered caption entrances, and keyword overrides cleared by scrolling. Its opening handoff is directly scrubbed over 1.4 viewport heights. Entry/re-entry no longer starts a timed scroll animation, restarts a GIF or consumes wheel/touch input. Mobile branding has a longer reading hold and compact padding, keeping the complete logo and tagline below the sticky demo. Word spacing is retained when its desktop line break is hidden. The four Vision logos share a width and left edge on phones.

Founder's mobile media wrapper stays at scale 1, and Yachts also skips its mobile scale animation. Video edges extend two CSS pixels beyond isolated clips, with an opaque bottom guard on Founder. Packing uses an opaque 2D background, matches the 2D and WebGL backing-buffer sizes exactly at fractional DPR, and draws the phone photo once on all screen sizes. The former wider-layout corner deformation split it into clipped triangles and could expose the vertical seam shown in the tablet screenshot.

## Coolmix events globe reference

Inspected the local Coolmix events Blade page, `public/store/js/events-globe.js` and `public/store/css/events-globe.css`. Its events mode uses 36,000 land sampling candidates, 1.05-degree coastline sampling, mobile camera Z 355, FOV 38 degrees, radius 100, and dot scale 1. Its renderer permits DPR 2 with an 8-million-pixel area limit. Its smallest-screen frame is 440 CSS pixels high and its labels are 10px.

The portfolio previously used shipping-mode sampling (22,000 / 1.35 degrees), mobile camera Z 410 and dot scale 1.9. Mobile now uses a separate precomputed events-detail point asset, camera Z 355, dot scale 1 and 10px labels. The existing portfolio section geometry is retained. DPR remains capped at 1.5 as requested, rather than copying the reference's DPR 2. Desktop keeps its original shipping point asset and camera.

Both globes stop work when offscreen/hidden and preserve vertical touch scrolling. The Three.js globe also checks the film stage's visibility and opacity: a fixed hidden stage may still geometrically intersect the viewport. Its existing mobile 30 fps limit remains.

Mobile globe shadows and labels can overflow the globe square, eliminating the hard rectangular cut around the glow. Labels are clamped within the viewport and positioned with transforms. The outer scene continues to contain the artwork within the screen.

## Verification

The December 31 update passes the production build, lint, TypeScript, and 34 automated tests. New tests verify immediate progressive loading without a discarded fetch, native touch scrolling without a Lenis instance, source-frame coalescing, a 30-seek/s ceiling under 120 Hz input, decoder backpressure, reverse targets and explicit-playback ownership. Earlier browser checks covered desktop 1440×900, touch tablet 1024×768 and phone 390×844 at 4× CPU throttling.

Latest browser assertions pass at 393×667, 402×780 and 440×800 (DPR 3): equal logo widths/left edges, an unclipped complete Projectmix brand/link that holds at rest, non-blocking wheel input, matching packing buffers and a full-landscape video fallback after rotation. Forward/reverse seeking and native touch scrolling pass for all four video chapters on desktop and phone emulation. At 820×1040, 1024×768 and 1440×900 (DPR 2), packing draws the phone photo once per render through several forward/reverse positions; no triangle patch draws remain. These checks report no page errors.

The initial synthetic 390×844, DPR 3, 4× CPU, 5 Mbps audit confirmed that touch no longer issues full-file Blob fetches before native media requests. Permanent text-layer hints dropped from 594 to zero. The grain changed from 780×1688 with overlay blending to a static 390×844 surface with normal blending. The landscape footage still showed long seek stalls during rapid scrolling, prompting the separate phone delivery files above. Original masters and desktop delivery are unchanged. Browser emulation does **not** establish smooth playback on a physical iPhone: real iPhone/Safari, Android/Chrome and physical desktop hardware remain necessary for sustained GPU/thermal, codec, cellular and perception checks.

Repeating rapid cold-cache scrolling at 5 Mbps with the phone files still produced range-loading stalls, particularly on Truck. Reduced transfer/decode work is verified; consistently smooth scrubbing on every connection is not. Native media-request cancellations during seeking are distinct from the removed disposable full-file fetches.

Earlier zero-seeking counts described the superseded WebP implementation and do not apply to video scrubbing. Current behavior intentionally seeks short-GOP files. The original masters still include files above Cloudflare's 25 MiB per-asset limit; the new delivery copies are below it, but deployment of the full public directory still needs a separate asset arrangement for those masters.
