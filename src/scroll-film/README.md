# Scroll-film homepage

Edit `components/Experience.tsx` to reorder chapters, `components/chapters/` for scenes, and `lib/data.ts` for copy and timing. Styles are in `src/app/(film)/film.css`.

All screen sizes use one scroll-owned video playhead, with short-GOP, original-resolution delivery videos. Nearby clips prepare locally when quick, fall back to streaming after 1.5 seconds, and release distant buffers. Chapter gestures never block ordinary scrolling. Touch scrolling stays native. The opening logo loader waits for fonts, logo decoding and the first Journey frame, with a 700 ms minimum and eight-second fallback; reduced motion skips it. The globe renders only while visible and releases resources on unmount.

Case studies remain at `/work/[slug]` and use scoped styles and native scrolling.
