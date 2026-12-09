import { gsap } from "gsap";
import { reducedMotion } from "@/lib/motion";

/**
 * Flies a copy of `src` from `from` into the header bag ([data-bag]) on a curve, then bounces the bag.
 * Resolves when it lands (at once for reduced motion or without a bag icon).
 */
export function flyToBag(src: string, from: DOMRect, delay = 0): Promise<void> {
  const bag = document.querySelector<HTMLElement>("[data-bag]");
  if (!bag || reducedMotion()) return Promise.resolve();
  const to = bag.getBoundingClientRect();
  const size = Math.max(48, Math.min(from.width, from.height, 150));
  const x0 = from.left + from.width / 2 - size / 2;
  const y0 = from.top + from.height / 2 - size / 2;
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  Object.assign(img.style, {
    position: "fixed",
    left: `${x0}px`,
    top: `${y0}px`,
    width: `${size}px`,
    height: `${size}px`,
    objectFit: "contain",
    zIndex: "70",
    pointerEvents: "none",
    filter: "drop-shadow(0 12px 18px rgb(20 0 6 / 0.5))",
  });
  document.body.appendChild(img);
  const dx = to.left + to.width / 2 - (x0 + size / 2);
  const dy = to.top + to.height / 2 - (y0 + size / 2);

  return new Promise((resolve) => {
    gsap
      .timeline({
        delay,
        onComplete: () => {
          img.remove();
          gsap.fromTo(bag, { scale: 1 }, { scale: 1.22, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out", clearProps: "scale" });
          resolve();
        },
      })
      // x leads, y dips first then rises into the bag: a tossed curve
      .to(img, { x: dx, duration: 0.85, ease: "power2.out" }, 0)
      .to(img, { y: dy, duration: 0.85, ease: "back.in(1.3)" }, 0)
      .to(img, { scale: 22 / size, rotation: 16, duration: 0.85, ease: "power2.in" }, 0)
      .to(img, { autoAlpha: 0, duration: 0.12 }, 0.75);
  });
}
