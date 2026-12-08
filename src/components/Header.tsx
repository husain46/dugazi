"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import Logo from "@/components/ui/Logo";
import { lenis } from "@/components/SmoothScroll";
import { reducedMotion } from "@/lib/motion";
import { useBagCount } from "@/store/bag";

const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/drop", label: "Drop" },
  { href: "/about", label: "About" },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const count = useBagCount();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // close the menu on navigation
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-5 md:pt-4">
        <div
          className={`mx-auto flex h-14 max-w-[1400px] items-center justify-between rounded-[18px] border px-4 transition-[background-color,border-color,backdrop-filter,box-shadow] duration-500 md:h-16 md:px-6 ${
            scrolled && !open
              ? "border-cream/16 bg-wine/45 shadow-[0_20px_50px_-30px_rgb(0_0_0/0.7)] backdrop-blur-[14px]"
              : "border-transparent bg-transparent"
          }`}
        >
          <Link href="/" aria-label="DUGAZI home" className="flex items-center gap-3 text-cream">
            <Logo className="size-9 md:size-10" />
            <span className="hidden font-display text-xl uppercase tracking-[0.06em] sm:block">Dugazi</span>
          </Link>

          <nav aria-label="Main" className="absolute left-1/2 hidden -translate-x-1/2 gap-10 md:flex">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={pathname.startsWith(n.href) ? "page" : undefined}
                className="group relative py-2 text-[12px] font-semibold uppercase tracking-[0.2em] text-cream"
              >
                {n.label}
                <span className="absolute inset-x-0 bottom-0.5 h-px origin-right scale-x-0 bg-cream transition-transform duration-500 ease-[cubic-bezier(.7,0,.2,1)] group-hover:origin-left group-hover:scale-x-100 group-aria-[current=page]:scale-x-100" />
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1 text-cream">
            <button type="button" aria-label="Search" className="hidden size-11 place-items-center rounded-full transition-colors hover:bg-cream/10 md:grid">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m15.5 15.5 5 5" />
              </svg>
            </button>
            <button type="button" aria-label={`Bag, ${count} items`} className="relative grid size-11 place-items-center rounded-full transition-colors hover:bg-cream/10">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M5 8h14l-1 12H6z" />
                <path d="M9 8V6.5a3 3 0 0 1 6 0V8" strokeLinecap="round" />
              </svg>
              <span
                key={count}
                className={`bag-pop absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-cream px-1 font-mono text-[10px] font-semibold text-burgundy ${count ? "" : "hidden"}`}
              >
                {count}
              </span>
            </button>
            <button
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className="grid size-11 place-items-center rounded-full md:hidden"
            >
              <span className="relative block h-3 w-6">
                <span className={`absolute left-0 h-px w-full bg-cream transition-[top,rotate] duration-500 ${open ? "top-1.5 rotate-45" : "top-0"}`} />
                <span className={`absolute left-0 h-px w-full bg-cream transition-[top,rotate] duration-500 ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
              </span>
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={open} />
    </>
  );
}

function MobileMenu({ open }: { open: boolean }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (open) lenis?.stop();
    else lenis?.start();
    document.documentElement.style.overflow = open ? "hidden" : "";

    if (reducedMotion()) {
      gsap.set(el, { autoAlpha: open ? 1 : 0, clipPath: "inset(0 0 0% 0)" });
      return;
    }
    const tl = gsap.timeline();
    if (open) {
      tl.set(el, { autoAlpha: 1 })
        .fromTo(el, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.8, ease: "expo.inOut" })
        .fromTo(el.querySelectorAll("[data-link]"), { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.07, ease: "expo.out" }, "-=0.35")
        .fromTo(el.querySelectorAll("[data-fade]"), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.05 }, "-=0.6");
    } else {
      tl.to(el, { clipPath: "inset(0 0 100% 0)", duration: 0.6, ease: "expo.inOut" }).set(el, { autoAlpha: 0 });
    }
    return () => {
      tl.kill();
    };
  }, [open]);

  return (
    <div
      ref={root}
      inert={!open}
      className="invisible fixed inset-0 z-40 flex flex-col justify-between bg-[radial-gradient(120%_80%_at_80%_10%,#8a1428_0%,var(--color-burgundy)_45%,var(--color-wine)_100%)] px-6 pb-10 pt-28 text-cream md:hidden"
    >
      <nav aria-label="Mobile">
        {[{ href: "/", label: "Home" }, ...NAV].map((n, i) => (
          <div key={n.href} className="overflow-hidden">
            <Link href={n.href} data-link className="flex items-baseline gap-4 py-1 font-display text-[19vw] uppercase leading-[0.95]">
              <span className="font-mono text-xs tracking-[0.2em] text-tan">0{i + 1}</span>
              {n.label}
            </Link>
          </div>
        ))}
      </nav>
      <div className="flex items-end justify-between">
        <p data-fade className="font-serif text-2xl italic leading-tight">
          Only cotton
          <br />
          allowed.
        </p>
        <a data-fade href="https://instagram.com/dugazi_" target="_blank" rel="noreferrer" className="font-mono text-xs uppercase tracking-[0.2em] text-cream-2">
          @dugazi_
        </a>
      </div>
    </div>
  );
}
