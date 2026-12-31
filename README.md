# Ajmal Gholzad portfolio

Next.js 15 and React 19, with a scroll-film homepage and two product case studies (Projectmix and Coolmix).

## Local development

```sh
npm install
npm run dev
```

```sh
npm run test
npm run typecheck
npm run lint
npm run build
```

## Structure

- `src/scroll-film/components/Experience.tsx` orders the homepage chapters.
- `src/scroll-film/lib/data.ts` contains the film copy and timing.
- `src/data/content.ts` contains case-study content.
- `src/components/case-study/` contains the case-study page and scoped styles.
- `src/components/three/shipping-globe.js` mounts and disposes the globe, using the same Three.js dependency as the other scenes.
- `public/media/` and `public/brand/` contain film assets.

The film uses GSAP, Lenis and Three.js. Case studies use native scrolling, Next.js links and Framer Motion. The homepage has a readable reduced-motion edition. Case-study CSS stays scoped to those pages.

## Loading and caching

The opening logo loader waits for fonts, the logo artwork and the first decoded Journey frame before its handoff. It displays for at least 700 ms, opens on the poster after three seconds if the film is still downloading, and releases on an eight-second timeout if media fails; reduced motion skips the animated loader. All screen sizes use one scroll-driven video playhead. Chapter content follows actual scrolling. Projectmix’s opening logo-to-dashboard handoff follows scrolling in both directions and holds at rest. Optional rail-button playback in video chapters yields immediately to wheel, touch, pointer or keyboard input.

Phones, touch tablets and limited connections scrub a small copy of each film (0.6 to 2.7 MB, `public/media/scrub/lite-v1/`) that is downloaded whole, one after another from page opening and with the current chapter first, so seeking never waits for the network. The download also measures the connection; at 5 Mbps or more a sharper film (`scrub/phone-v2/` in portrait) loads in the background and covers it whenever the scroll rests. Other desktop clients retain the fast Blob preparation with a 1.5-second fallback. Films are detached beyond four viewports. Video and text share the chapter's eased timeline; seeks are coalesced to source frames and capped at 30 per second. Touch devices use native scrolling without a Lenis ticker. Reduced motion remains static and readable. See [scroll performance notes](docs/mobile-scroll-performance.md).

`public/media-cache-sw.js` is a small retirement worker for previous visitors. Keep its URL available: it clears only the old `gholzad-film-` caches, unregisters itself and does not intercept network requests. New visitors do not register a service worker. `lite-v1` and `phone-v2` are cached for a year, so publish replacements under a new directory version. Other stable asset URLs revalidate with the server so replacements do not remain stale.

Source mappings are in `src/scroll-film/lib/media-loader.ts`. Original masters remain untouched. New delivery copies under `public/media/scrub/` preserve source dimensions and frame rates with a keyframe every six frames. Desktop Journey already has an eight-frame GOP and keeps its original file. Generate absent delivery files with `FFMPEG=/path/to/ffmpeg node scripts/generate-scrub-videos.mjs`. Generate the phone and slow-connection films with `node scripts/generate-phone-videos.mjs`. The older WebP sequences and `scrub/phone-v1` are inactive. No new runtime library is required.

## Contact

The footer keeps the existing social links only, as requested. No contact form, email provider credentials or contact API is required. Edit the social destinations in `src/scroll-film/lib/data.ts`.

## Deployment

For a normal Next.js host, run `npm run build` and `npm run start`.

For Cloudflare Workers:

```sh
npm run check:assets
npm run build:worker
npm run preview:worker
```

Each public file must be at most 25 MiB. `check:assets` identifies oversized files and runs automatically before the Worker build. Some existing source files exceed this limit; they need an authorized media host or another deployment arrangement before Cloudflare deployment.

Regenerate globe dots with `node scripts/generate-globe-points.mjs` after changing the sampling algorithm or local map.
