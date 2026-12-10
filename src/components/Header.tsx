"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import Logo from "@/components/ui/Logo";
import { lenis } from "@/components/SmoothScroll";
import { reducedMotion } from "@/lib/motion";
import { play, useSound } from "@/lib/sound";
import { openSearch, useBagCount, usePanel } from "@/store/bag";

const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/drop", label: "Drop" },
  { href: "/about", label: "About" },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [onCream, setOnCream] = useState(false);
  const [away, setAway] = useState(false); // slid up: a [data-hide-header] section (the drop film) is under it
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const count = useBagCount();
  const panel = usePanel((s) => s.panel);
  if (panel && open) setOpen(false); // bag / search open over the mobile menu → close the menu
  const light = onCream && !open;

  // glass pill after 40px; light variant while a data-theme="light" section sits under the header;
  // slides away while a [data-hide-header] section fills its zone and you scroll down, back on any scroll up
  useEffect(() => {
    let raf = 0;
    let lights: Element[] = [];
    let hiders: Element[] = [];
    let lastY = window.scrollY;
    let down = false;
    const find = () => {
      // once per page, not per frame
      lights = [...document.querySelectorAll("[data-theme='light']")];
      hiders = [...document.querySelectorAll("[data-hide-header]")];
    };
    const under = (els: Element[], y: number) =>
      els.some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= y && r.bottom >= y;
      });
    const check = () => {
      raf = 0;
      const sy = window.scrollY;
      if (Math.abs(sy - lastY) > 4) {
        down = sy > lastY;
        lastY = sy;
      }
      setScrolled(sy > 40);
      setOnCream(under(lights, 36));
      setAway(down && under(hiders, 84));
    };
    const schedule = () => (raf ||= requestAnimationFrame(check));
    const resize = () => (find(), schedule());
    find();
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resize);
    };
  }, [pathname]);

  // sound: restore the saved choice (adds play their own sounds, see addToBag)
  useEffect(() => useSound.getState().hydrate(), []);

  // close the menu on navigation
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 px-3 pt-3 transition-transform duration-500 ease-out motion-reduce:transition-none md:px-5 md:pt-4 ${
          away && !open && !panel ? "-translate-y-[130%]" : ""
        }`}
      >
        <div
          className={`mx-auto flex h-14 max-w-[1400px] items-center justify-between rounded-[18px] border px-4 transition-[background-color,border-color,color] duration-500 md:h-16 md:px-6 ${
            light ? "text-wine" : "text-cream"
          } ${
            scrolled && !open
              ? light
                ? "border-wine/12 bg-cream/[0.93] backdrop-blur-[8px]"
                : "border-cream/14 bg-[rgb(52_6_14/0.9)] backdrop-blur-[8px]"
              : "border-transparent bg-transparent"
          }`}
        >
          <Link href="/" aria-label="DUGAZI home" className="tap flex items-center gap-3">
            <Logo className={`size-9 transition-colors duration-500 md:size-10 ${light ? "text-navy" : ""}`} />
            <span className="hidden font-display text-xl uppercase tracking-[0.06em] sm:block">Dugazi</span>
          </Link>

          <nav aria-label="Main" className="absolute left-1/2 hidden -translate-x-1/2 gap-10 md:flex">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={pathname.startsWith(n.href) ? "page" : undefined}
                onMouseEnter={() => play("tick")}
                className="group relative py-2 text-[12px] font-semibold uppercase tracking-[0.2em]"
              >
                {n.label}
                <span className="absolute inset-x-0 bottom-0.5 h-px origin-right scale-x-0 bg-current transition-transform duration-500 ease-in-out group-hover:origin-left group-hover:scale-x-100 group-aria-[current=page]:scale-x-100" />
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            {/* out of the way while the menu, search or bag is open */}
            <SoundToggle hidden={open || !!panel} />
            <button type="button" onClick={openSearch} aria-label="Search (press /)" aria-keyshortcuts="/" className="grid size-11 place-items-center rounded-full transition-colors hover:bg-current/10">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m15.5 15.5 5 5" />
              </svg>
            </button>
            <button type="button" data-bag onClick={() => usePanel.getState().open("bag")} aria-label={`Bag, ${count} items`} aria-haspopup="dialog" className="relative grid size-11 place-items-center rounded-full transition-colors hover:bg-current/10">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M5 8h14l-1 12H6z" />
                <path d="M9 8V6.5a3 3 0 0 1 6 0V8" strokeLinecap="round" />
              </svg>
              <span
                key={count}
                className={`bag-pop absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 font-mono text-[10px] font-semibold ${light ? "bg-burgundy text-cream" : "bg-cream text-burgundy"} ${count ? "" : "hidden"}`}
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
                <span className={`absolute left-0 h-px w-full bg-current transition-[top,rotate] duration-500 ${open ? "top-1.5 rotate-45" : "top-0"}`} />
                <span className={`absolute left-0 h-px w-full bg-current transition-[top,rotate] duration-500 ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
              </span>
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={open} />
    </>
  );
}

function SoundToggle({ hidden }: { hidden: boolean }) {
  const { enabled, toggle } = useSound();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? "Sound on" : "Sound off"}
      tabIndex={hidden ? -1 : undefined}
      aria-hidden={hidden || undefined}
      className={`group flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 transition-[opacity,background-color] duration-300 hover:bg-current/10 ${hidden ? "pointer-events-none opacity-0" : ""}`}
    >
      <span aria-hidden className="flex h-3.5 items-end gap-[2px]">
        {[0.5, 1, 0.7, 0.85].map((h, i) => (
          <span
            key={i}
            className={`w-[2px] origin-bottom rounded-full bg-current ${enabled ? "sound-bar" : ""}`}
            style={{ height: "100%", scale: `1 ${enabled ? h : h * 0.45}`, animationDelay: `${i * -0.23}s` }}
          />
        ))}
      </span>
      <span className="hidden w-7 text-left font-mono text-[10px] uppercase tracking-[0.16em] lg:block">{enabled ? "On" : "Off"}</span>
    </button>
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
