export type PreparedVideo = { src: string; release: () => void };

/** Prepare nearby footage locally, without holding a slow connection hostage. */
export async function prepareVideo(source: string, signal: AbortSignal): Promise<PreparedVideo> {
  const request = new AbortController();
  const abort = () => request.abort();
  signal.addEventListener("abort", abort, { once: true });
  if (signal.aborted) request.abort();
  const timeout = window.setTimeout(abort, 1500);
  try {
    const response = await fetch(source, { signal: request.signal });
    if (!response.ok) throw new Error("Video unavailable");
    const blob = await response.blob();
    if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
    const src = URL.createObjectURL(blob);
    return { src, release: () => URL.revokeObjectURL(src) };
  } catch {
    if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
    // Progressive/range loading remains available on slow networks.
    return { src: source, release: () => {} };
  } finally {
    window.clearTimeout(timeout);
    signal.removeEventListener("abort", abort);
  }
}
