# Scroll-film homepage

Edit `components/Experience.tsx` to reorder chapters, `components/chapters/` for scenes, and `lib/data.ts` for copy and timing. Styles are in `src/app/(film)/film.css`.

Videos load near their chapter through standard browser media requests. There is no loading overlay or background download queue. The globe mounts a fresh scene per visit and releases its resources on unmount.

Case studies remain at `/work/[slug]` and use scoped styles and native scrolling.
