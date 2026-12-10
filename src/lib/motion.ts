/** True when the user asked for less motion. Client-only. */
export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True on a mouse / trackpad (hover effects like magnetic buttons only run here). */
export const finePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/**
 * Low-end check: posters instead of frame sequences, fewer particles, no heavy shaders, no grain blend.
 * Phones/tablets: ≤4 GB memory, ≤4 cores, or Save-Data. Desktops (fine pointer): <4 threads or ≤2 GB, because
 * 4-thread laptops (tested: Intel HD 620) hold 60fps on the full walk-up.
 * Inlined as a <head> script too (liteScript), which sets html.lite before first paint for the CSS side.
 */
export const lowEnd = () => {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("lite");
};

export const liteScript = `try{var n=navigator,m=n.deviceMemory||8,c=n.hardwareConcurrency||8,s=n.connection&&n.connection.saveData,d=matchMedia("(hover: hover) and (pointer: fine)").matches;if(s||(d?c<4||m<=2:c<=4||m<=4))document.documentElement.classList.add("lite")}catch(e){}`;

/** Real desktops (mouse, ≥1025px): the scroll walk-up runs. Phones + tablets get the queue. Same as the `desk:` variant. */
export const DESK = "(hover: hover) and (pointer: fine) and (min-width: 1025px)";
