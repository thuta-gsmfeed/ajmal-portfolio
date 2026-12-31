# Scroll-film homepage

Edit `components/Experience.tsx` to reorder chapters, `components/chapters/` for scenes, and `lib/data.ts` for copy and timing. Styles are in `src/app/(film)/film.css`.

All screen sizes use one scroll-owned video playhead. Tall phones use cropped 1080px-high Founder, Truck and Yachts copies, with the original FPS/focal positions and no B-frames. Wider layouts retain landscape delivery. Touch and limited-bandwidth clients load nearby videos directly through native range requests. Other desktop clients prepare locally when quick, with a 1.5-second progressive fallback. Distant buffers are released. Videos follow the same eased timeline as the copy, with frame-aligned seeks capped at 30 per second. Touch scrolling stays native without Lenis. Projectmix follows scroll in both directions and holds at rest. The opening logo loader waits for fonts, logo decoding and the first Journey frame, with a 700 ms minimum and eight-second fallback; reduced motion skips it. The globe renders only while visible and releases resources on unmount.

Case studies remain at `/work/[slug]` and use scoped styles and native scrolling.
