import Link from "next/link";
import Logo from "@/components/ui/Logo";

const COLS = [
  { title: "Shop", links: [["All pieces", "/shop"], ["Record 03", "/drop"], ["Tees", "/shop"], ["Polos", "/shop"], ["Joggers", "/shop"]] },
  { title: "DUGAZI", links: [["Our story", "/about"], ["The drop", "/drop"], ["Size guide", "/shop"], ["Shipping & returns", "/shop"]] },
];

/** Footer shell. Prompt 11 adds the DZ Circle signup and the particles → chrome word. */
export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-wine text-cream">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-6 pb-10 pt-20 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-10 md:pt-28">
        <div>
          <Logo className="size-12" />
          <p className="mt-6 max-w-[22ch] font-serif text-3xl italic leading-tight">India&apos;s answer to a polyester world.</p>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.22em] text-tan">100% combed cotton · Made in Mumbai</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-tan">{c.title}</p>
            <ul className="mt-5 space-y-2.5">
              {c.links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="text-[15px] text-cream-2 transition-colors hover:text-cream">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-tan">Follow</p>
          <a href="https://instagram.com/dugazi_" target="_blank" rel="noreferrer" className="mt-5 block text-[15px] text-cream-2 transition-colors hover:text-cream">
            Instagram — @dugazi_
          </a>
          <p className="mt-2.5 text-[15px] text-cream-2">dugazi.com</p>
        </div>
      </div>

      <p aria-hidden className="select-none text-center font-display text-[26vw] uppercase leading-[0.78] tracking-[-0.02em] text-burgundy">
        Dugazi
      </p>

      <div className="mx-auto flex max-w-[1400px] flex-col gap-2 border-t border-cream/10 px-6 py-6 font-mono text-[10px] uppercase tracking-[0.2em] text-cream/50 md:flex-row md:justify-between md:px-10">
        <span>© 2026 DUGAZI · Mumbai</span>
        <span>Only cotton allowed.</span>
      </div>
    </footer>
  );
}
