/** Load an interactive chapter shortly before it can enter the viewport. */
export function mountNearViewport(element: HTMLElement, load: () => Promise<() => () => void>, rootMargin = "300% 0px") {
  let disposed = false;
  let cleanup: (() => void) | undefined;
  const start = async () => {
    try {
      const mount = await load();
      if (!disposed) cleanup = mount();
    } catch (error) {
      if (!disposed) console.error("Could not initialize the interactive chapter.", error);
    }
  };
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    void start();
  }, { rootMargin });
  observer.observe(element);
  return () => {
    disposed = true;
    observer.disconnect();
    cleanup?.();
  };
}
