# Scroll-film homepage

Edit `components/Experience.tsx` to reorder chapters, `components/chapters/` for scenes, and `lib/data.ts` for copy and timing. Styles are in `src/app/(film)/film.css`.

Desktop videos load near their chapter through standard browser media requests. Mobile uses lazy WebP sequences in a canvas, with a bounded decoded-frame cache; touch scrolling remains native. The opening has a short logo preloader. The globe mounts a fresh scene per visit, renders only while visible and releases its resources on unmount.

Case studies remain at `/work/[slug]` and use scoped styles and native scrolling.
