/** True when the user asked for less motion. Client-only. */
export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True on a mouse / trackpad (hover effects like magnetic buttons only run here). */
export const finePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/** Rough low-end check (few cores / little memory): skip decorative WebGL, keep stills. */
export const lowEnd = () => {
  if (typeof navigator === "undefined") return false;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return (navigator.hardwareConcurrency ?? 8) < 4 || mem <= 2;
};
