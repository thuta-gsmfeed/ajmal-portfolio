# Comparison with gholzad-home

Compared the active homepage in `/Users/coolmix/Desktop/MixGlobalProject/gholzad-home` with this application's current working tree. This comparison records the state before the subsequent all-device delivery update; its original-file measurements remain valid. Current fixes are documented in `mobile-scroll-performance.md`.

## Measured video differences

Inspected actual video streams with FFmpeg, including dimensions, codecs, frame rates and timestamps of up to the first ten decoded keyframes. Sizes below use decimal MB. Intervals describe observed keyframe gaps, not browser seek latency.

| Scene | Reference phone file | Current mobile file | Reference keyframe gap | Current observed gap |
| --- | --- | --- | --- | --- |
| Truck | 960×540, H.264, 30 fps, 3.58 MB | 1920×1080, H.264, 24 fps, 20.53 MB | 0.20 s | 10.42 s |
| Founder | 960×540, H.264, 30 fps, 1.89 MB | 1920×1080, 10-bit HEVC, 24 fps, 4.18 MB | about 0.20 s | 10.25 s |
| Journey | 960×540, H.264, 30 fps, 5.04 MB | 832×1080 portrait, H.264, 24 fps, 54.29 MB | 0.20 s | up to 2.00 s |
| Yachts | 960×540, H.264, 30 fps, 4.73 MB | 1920×1080, H.264, 30 fps, 13.79 MB | 0.20 s | up to 8.33 s |

The reference desktop truck is also 1920×1080 and uses keyframes about every 0.27 seconds. Frequent keyframes are therefore important independently of its mobile downscaling.

Our truck keyframes are at 0, 10.4167 and 20.8333 seconds. At 24 fps, that is about 250 source frames between independent entry points. A nonsequential seek may require decoding forward from the preceding keyframe. The reference phone clip has an entry point every six frames. A 20 MB size does not imply inexpensive random access.

These are not all identical clips. Truck duration is 15.03 seconds in the reference and 20.92 seconds here; Founder is 22.03 vs 19.04 seconds; Yachts is 12.00 vs 13.10 seconds. Copying reference assets into this project would change footage/timing. Our portrait Journey also differs in framing.

## Loading

Reference `components/ScrubVideo.tsx` fetches complete video blobs, assigns object URLs, queues loads after film startup, and starts nearby loads within two viewport heights. Its opening waits for the Journey media signal, with an eight-second bailout. Once a blob is complete, seeking does not depend on further server byte-range requests.

Our component attaches a normal URL within one viewport height, starts with metadata buffering until nearer, and lets the browser buffer/request ranges. The opening preloader waits briefly for fonts, not the opening video. This reduces upfront downloads but can expose network/buffering stalls, especially when rapidly entering an unloaded scene. Fully buffering an original does not remove its long-GOP decoding cost. A full-file queue also has download/memory costs; it should not be copied indiscriminately for our larger sources.

## Scroll ownership

The reference uses one GSAP chapter timeline, scroll-derived video targets and an eased seek loop. There is no `useCountryPlayback` gesture interception layer.

Our project still uses `useCountryPlayback` in Journey, Founder, Climb, Vision, Coolmix handoff, Logistics, Yachts, gsmfeed and Network. On desktop it captures wheel/keyboard input, stops Lenis and performs timed scroll writes, sometimes intentionally swallowing repeat gestures. This is a concrete source of perceived scroll locking, separate from video decoding stalls. The hook is disabled on touch/coarse-pointer devices and small screens, so it is not the explanation for current phone video stalls.

Projectmix's own timed gesture/intro takeovers have now been removed. Other chapters retain theirs. Mobile video rendering also switches between native forward playback and direct reverse/jump seeking; the reference has a single seek-follow mechanism. That adds different forward/reverse behavior here.

## Runtime workload

The reference's Coolmix packing and Network interface are prerecorded videos. Ours has live Three.js/photo-layer packing, a live canvas gsmfeed globe, DOM/SVG product tours and the additional Projectmix tour. These are functional additions with rendering/layout work that the reference does not perform. Their contribution needs runtime profiling; source complexity alone does not establish a measured bottleneck.

Both projects already use GSAP, Lenis, sticky `svh` scenes and `ignoreMobileResize`. The version differences do not explain away the directly measured media and control-flow differences.

## Quality and next steps

The previous 720px/quality-45 WebP conversion reduced visual detail. It is no longer used. Current mobile selection points to the supplied footage without recompression. Remaining apparent softness can also involve source-specific framing, `object-fit: cover`, scene scale or a poster while loading; it should be checked at the exact affected pose.

The appropriate direction is a consistent scroll-owned playhead; deliberate readiness/loading of nearby media; and short-GOP delivery encodes tested at source resolution/frame rate. The reference uses six/eight-frame GOPs, not all-keyframe video. Validate one truck encode against the original for visual detail, size and real-device forward/reverse seek behavior before changing the rest. Neither lower resolution nor the rejected 55 MiB all-keyframe truck is required as the default choice.

Keeping the exact original bytes also keeps their keyframe spacing. Encoding changes cannot preserve byte identity, and size/quality targets need measurement rather than a guarantee. Originals should remain untouched. This comparison establishes source/encoding differences, not an end-to-end iPhone/Android performance benchmark.
