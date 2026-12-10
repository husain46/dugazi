/** sessionStorage key: the preloader has played this session. */
export const SEEN = "dz-intro";

/**
 * Inline <head> script: skip the preloader (via html.intro-seen) on repeat visits, for reduced motion and when the
 * visit doesn't start on the home page (a product / shop deep link goes straight to the piece), before first paint. Lives here, not in Preloader.tsx: a "use client" export is only a client reference on the server.
 */
export const preloaderScript = `try{if(location.pathname!=="/"||sessionStorage.getItem("${SEEN}")||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("intro-seen")}catch(e){}`;

/** Fires once the preloader has opened (or was skipped). Hero animations wait for this. */
let done = false;
const subs = new Set<() => void>();

export const introDone = () => done;

export function onIntroDone(cb: () => void) {
  if (done) {
    cb();
    return () => {};
  }
  subs.add(cb);
  return () => void subs.delete(cb);
}

export function finishIntro() {
  if (done) return;
  done = true;
  subs.forEach((cb) => cb());
  subs.clear();
}
