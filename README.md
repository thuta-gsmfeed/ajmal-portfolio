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

The opening has a short font-ready logo preloader. On desktop, videos receive a source shortly before their chapter enters view. Selecting Founder or Logistics plays its video natively and keeps the chapter copy in sync; scrolling or selecting another chapter cancels playback. Other rail buttons land on a fully revealed scene, and Projectmix starts with its animated logo. The browser handles video buffering, HTTP caching and byte-range requests.

Phones and touch-first tablets use native scrolling and WebP sequences for Journey, Founder, Logistics and Yachts. Each sequence loads near its section as a manifest and a compressed frame pack, then decodes a small frame window into its sticky scene's canvas. Posters remain visible until ready. Distant scenes release their decoded frames and stop their animation loop. Reduced motion uses static images and readable text. See [mobile scroll notes](docs/mobile-scroll-performance.md) for the inventory, asset specifications and checks.

`public/media-cache-sw.js` is a small retirement worker for previous visitors. Keep its URL available: it clears only the old `gholzad-film-` caches, unregisters itself and does not intercept network requests. New visitors do not register a service worker. Stable asset URLs revalidate with the server so replacements do not remain stale.

Desktop Founder uses the supplied Ajmal clip. Desktop truck and yacht source mappings remain in `src/scroll-film/lib/media-loader.ts`. Mobile sequences live under `public/media/sequences/`; regenerate with `FFMPEG=/path/to/ffmpeg node scripts/generate-mobile-sequences.mjs` using empty output directories. FFmpeg is an offline asset tool, not an application dependency.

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

Each public file must be at most 25 MiB. `check:assets` identifies oversized files and runs automatically before the Worker build. The existing `public/media/truck-v4-m.mp4` still needs the replacement video before Cloudflare deployment. Preserve the filename, or update the source mapping.

Regenerate globe dots with `node scripts/generate-globe-points.mjs` after changing the sampling algorithm or local map.
