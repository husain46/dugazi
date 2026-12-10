"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SectionHeading from "@/components/ui/SectionHeading";
import { CARDS, Card, ICON } from "@/components/home/why/WhyDugazi";
import { reducedMotion } from "@/lib/motion";
import { near } from "@/lib/near";

gsap.registerPlugin(ScrollTrigger);

const why = (title: string) => CARDS.find((c) => c.title === title)!;
const VALUES = [
  why("100% Combed Cotton"),
  why("Made in India"),
  why("Preshrunk"),
  why("Water-based Inks"),
  {
    title: "No fast fashion",
    line: "Drops, not dumps. Made to last.",
    icon: (
      // an hourglass: made slowly
      <svg viewBox="0 0 48 48" className={ICON}>
        <path d="M14 6h20M14 42h20M16 6c0 10 16 12 16 18S16 32 16 42M32 6c0 10-16 12-16 18s16 8 16 18" />
        <path d="M20 37.5c2.5-2 5.5-2 8 0" opacity=".55" />
      </svg>
    ),
  },
];

/** About 6: what we stand for. Cream page, light header; five tilting glass cards on a burgundy panel (Why DZ's cards). */
export default function Values() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => near(root.current, () => {
    if (reducedMotion()) return;
    const mm = gsap.matchMedia(root);
    // desktop: cards rise in. Phone/tablet: fade only, so nothing slides under the panel's rounded bottom edge
    mm.add({ lg: "(min-width: 1024px)", sm: "(max-width: 1023px)" }, (c) => {
      gsap.from("[data-card]", {
        y: c.conditions!.lg ? 50 : 0,
        autoAlpha: 0,
        duration: c.conditions!.lg ? 1.1 : 0.8,
        stagger: 0.07,
        ease: "expo.out",
        scrollTrigger: { trigger: "[data-cards]", start: "top 85%", once: true },
      });
    });
    return () => mm.revert();
  }), []);

  return (
    <section ref={root} data-theme="light" aria-labelledby="values-title" className="relative bg-cream-2 pb-14 pt-[clamp(72px,10vw,140px)] text-wine md:pb-20 lg:pb-32">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <SectionHeading eyebrow="06 — What we stand for" className="text-burgundy">
          <span id="values-title">Only cotton allowed</span>
        </SectionHeading>
        <div
          data-cards
          className="relative mt-10 rounded-[22px] bg-wine px-3 py-8 md:mt-14 md:rounded-[28px] md:p-8 lg:overflow-hidden"
          style={{
            backgroundImage:
              "radial-gradient(60% 80% at 12% 20%, #800020 0%, transparent 60%), radial-gradient(40% 60% at 70% 90%, rgb(189 164 119 / 0.45) 0%, transparent 70%), radial-gradient(45% 70% at 92% 10%, rgb(255 243 214 / 0.22) 0%, transparent 65%), radial-gradient(50% 60% at 40% 60%, #800020 0%, transparent 70%)",
          }}
        >
          <div className="relative grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-5 [&>*:last-child]:max-md:col-span-2">
            {VALUES.map((c, i) => (
              <Card key={c.title} i={i} {...c} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
