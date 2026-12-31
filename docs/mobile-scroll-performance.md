# Mobile scroll rendering

## Full-quality films on phones (31 December 2026)

This section supersedes the statements below about progressive range loading on touch clients and limited connections.

**Quality.** The reference masters are `journey.mp4`, `journey-vertical-original.mp4`, `founder.mp4`, `truck-original.mp4` and `yacht-company-m.mp4`. Landscape Journey plays its master directly. The others cannot be used directly for scrolling: `founder.mp4` is HEVC Main 10, which some browsers cannot show (the Chrome used here reported a 0x0 picture), and the truck, yacht and vertical Journey masters have keyframes up to 250 frames apart, so a seek took 90 to 550 ms in Chrome against about 20 to 60 ms for the delivery files. They play as H.264 copies at the same frame rate and pixel size, without scaling. Phones use `scrub/phone-v3`, cropped to the visible part. Portrait screens up to 3:4, such as tablets, show exactly the same part of Truck and Yachts, so they use those two crops as well (`croppedQuery`). Luma PSNR against the matching master crop (higher is closer), previous phone files then current ones:

| Film | Previous | phone-v3 | Size, previous | phone-v3 |
| --- | ---: | ---: | ---: | ---: |
| Journey | 47.90 dB | 47.98 dB | 14.55 MB | 11.99 MB |
| Founder | 48.51 dB | 48.82 dB | 4.79 MB | 3.86 MB |
| Truck | 46.12 dB | 47.37 dB | 6.63 MB | 7.03 MB |
| Yachts | 42.15 dB | 44.20 dB | 8.26 MB | 10.41 MB |

Larger encodes (yachts at 16.1 MB, 46.5 dB) froze at 9 Mbps. No reduced-quality copy is shown at any time. Masters are unchanged. `lite-v1`, `phone-v1`, `phone-v2` and `journey-portrait.mp4` are no longer used by the site.

**Vertical Founder and Truck.** Phones up to 767px wide use vertical masters from `mobile-originals/` (832x1080, 24 fps, 32.3 and 39.3 MB, one keyframe a second). Those files stay untouched and are not downloaded by visitors: at 9 Mbps, playing them directly was frozen for 80 to 99% of a normal scroll. `scrub/phone-v4` holds their scrolling copies at the same pixel size and frame rate: Founder 2.7 MB (50.4 dB luma PSNR against the master), Truck 6.2 MB (47.1 dB). A heavier Truck (8.0 MB, 48.2 dB) made Yachts late at 9 Mbps. Final runs at 9 and 40 Mbps gave 0% frozen for all four films. Portrait tablets keep the `phone-v3` Truck crop.

**Sharing the connection.** A film on screen that has more than 12 seconds in hand lets the next film download beside it.

**Returning to a film.** A film that has downloaded is opened 1.5 screens ahead. When a film is released or reloaded, its last picture stands in until the frame is back, instead of the first frame. The short play that iOS needs runs at quarter speed so it cannot move the picture.

**Loading.** Journey streams from page opening. The other films download whole, one at a time and in page order, once the visitor starts scrolling (`film-tiers.ts`). If a visitor arrives before a film is ready, it streams: `withinBuffer` keeps a moving scroll inside the downloaded part, so the picture follows the download instead of freezing, and goes to the exact frame when the scroll rests. A film streaming on screen holds back other downloads. The truck chapter is three screens longer, which brings it from 5.3 to 3.0 seconds of film per screen; Journey averages 2.7.

**Computers and returning visitors.** Computers use the same loading as phones; their earlier path tried to fetch each file whole within 1.5 seconds, threw it away and then streamed with unbounded seeks. When the page becomes visible again, `ScrubVideo` lets the video be started once more, and `createStallWatch` reloads a film whose unfinished download stays silent for 2 seconds. On screen, a missing frame with nothing arriving for 3 seconds has the same effect, with growing pauses between attempts. `film-tiers.ts` restarts a background download after 6 silent seconds and retries failed ones. `prepare-video.ts` is no longer used by the site.

**iOS.** It may load and paint no frames until a video has been played once, and can leave `play()` waiting while a chapter is hidden. `ensurePainted` asks for a short play/stop until the first frame is really on screen. Once playback has started for a source it is not repeated, and it pauses on the `playing` event, so a video never visibly plays by itself. Reloading the video resets this. This was reproduced by simulating those rules in Chrome, not on an iPhone.

Emulated phone (390×844, DPR 3, 2× CPU slowdown, Chrome), continuous scroll at 1.3 screens per second. Frozen means gaps over 250 ms between painted frames. The table was measured with the previous phone files; with `phone-v3`, two runs at 9 Mbps gave 0% frozen for Journey, Truck and Yachts and 0 to 6% for Founder.

| Connection | Film | Frames/s before | after | Time frozen before | after |
| --- | --- | ---: | ---: | ---: | ---: |
| 1.6 Mbps | journey | 1.7 | 2.1 | 92% | 88% |
| 1.6 Mbps | founder | 1.6 | 3.2 | 97% | 87% |
| 1.6 Mbps | logistics | 2.5 | 2.1 | 85% | 94% |
| 1.6 Mbps | yachts | 0.7 | 1.7 | 99% | 94% |
| 9 Mbps | journey | 9.1 | 11 | 49% | 3% |
| 9 Mbps | founder | 23.5 | 21.9 | 0% | 0% |
| 9 Mbps | logistics | 14.8 | 20.9 | 35% | 0% |
| 9 Mbps | yachts | 10.4 | 22.9 | 42% | 0% |
| 40 Mbps | journey | 17.4 | 15.3 | 0% | 0% |
| 40 Mbps | founder | 23.7 | 22.7 | 0% | 0% |
| 40 Mbps | logistics | 23.3 | 22.2 | 0% | 0% |
| 40 Mbps | yachts | 22.7 | 23.4 | 0% | 0% |

Jumping straight to a chapter as the page opens, the wait for its first correct frame is 1.1 to 2.4 s at 9 Mbps and 2.6 to 5.3 s at 1.6 Mbps; the film's own first frame is shown meanwhile.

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

Tall phones (`max-width: 767px` and aspect ratio at most 2/3) now use cropped copies under `phone-v3/`. Their crops preserve the existing object-cover framing at 80% horizontal position for Founder and 50% for Truck/Yachts. They retain the original 1080px height and FPS, use H.264 with a per-film CRF (18 to 21), twelve-frame GOP, two B-frames, three reference frames and faststart. Viewports wider than 2/3 retain full landscape footage; source selection updates on orientation/layout changes. Generate missing copies with `scripts/generate-phone-videos.mjs`.

| Phone delivery | Resolution | FPS | Size (decimal MB) | Full-clip SSIM against matching source crop |
| --- | --- | ---: | ---: | ---: |
| Journey | 832×1080 | 24 | 11.99 | 0.993698 |
| Founder | 1296×1080 | 24 | 3.86 | 0.994271 |
| Truck | 810×1080 | 24 | 7.03 | 0.993657 |
| Yachts | 810×1080 | 30 | 10.41 | 0.993345 |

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
