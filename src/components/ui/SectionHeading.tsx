"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { reducedMotion } from "@/lib/motion";
import { near } from "@/lib/near";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * Giant Anton heading whose lines rise out of a mask when scrolled into view.
 * Optional mono eyebrow above and Instrument Serif italic line below.
 */
export default function SectionHeading({
  children,
  eyebrow,
  sub,
  as: Tag = "h2",
  align = "left",
  className = "",
}: {
  children: ReactNode;
  eyebrow?: string;
  sub?: string;
  as?: "h1" | "h2" | "h3";
  align?: "left" | "center";
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => near(root.current, () => {
    if (!root.current || !title.current || reducedMotion()) return;
    const ctx = gsap.context(() => {
      const trigger = { trigger: root.current, start: "top 85%", once: true };
      SplitText.create(title.current, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, { yPercent: 110, duration: 1.1, stagger: 0.09, ease: "expo.out", scrollTrigger: trigger }),
      });
      gsap.from(root.current!.querySelectorAll("[data-fade]"), {
        autoAlpha: 0,
        y: 14,
        duration: 0.9,
        stagger: 0.1,
        delay: 0.25,
        ease: "power3.out",
        scrollTrigger: trigger,
      });
    }, root);
    return () => ctx.revert();
  }), []);

  return (
    <div ref={root} className={`${align === "center" ? "text-center" : ""} ${className}`}>
      {eyebrow && (
        <p data-fade className="mb-5 font-mono text-[11px] uppercase tracking-[0.24em] opacity-70">
          {eyebrow}
        </p>
      )}
      <Tag ref={title} className="font-display text-[clamp(56px,10vw,168px)] uppercase leading-[0.88] tracking-[-0.01em]">
        {children}
      </Tag>
      {sub && (
        <p data-fade className="mt-5 font-serif text-[clamp(20px,2.2vw,30px)] italic leading-snug opacity-85">
          {sub}
        </p>
      )}
    </div>
  );
}
