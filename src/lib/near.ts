/**
 * Runs a below-the-fold section's setup (GSAP timelines, SplitText, ScrollTriggers, listeners) only once the
 * section is within about a screen of the viewport, each setup in its own task. Hydration then stays short and
 * the main thread is free while the page first paints. Returns the cleanup, so it drops straight into an effect:
 *
 *   useEffect(() => near(root.current, () => { ...setup; return cleanup }), []);
 */
export function near(el: Element | null, setup: () => void | (() => void), margin = "100% 0px 100% 0px") {
  if (!el) return () => {};
  let cleanup: void | (() => void);
  let state: "wait" | "queued" | "done" | "dead" = "wait";
  let timer = 0;
  const run = () => {
    if (state !== "queued") return;
    state = "done";
    cleanup = setup();
  };
  const io = new IntersectionObserver(
    (entries) => {
      if (state !== "wait" || !entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      state = "queued";
      // sections that come into range in the same frame each get their own task
      timer = window.setTimeout(run, 0);
    },
    { rootMargin: margin },
  );
  io.observe(el);
  return () => {
    io.disconnect();
    clearTimeout(timer);
    if (state === "done") cleanup?.();
    state = "dead";
  };
}
