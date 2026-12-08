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
