import Link from "next/link";
import ChromeWord from "@/components/footer/ChromeWord";
import Logo from "@/components/ui/Logo";

const PHONE = "+91 8169991725";
const EMAIL = "dugazi.care@gmail.com";

// Shipping + Exchange go to DUGAZI's Shopify policy pages (standard Shopify paths; confirm with the client).
const LINKS: [string, string][] = [
  ["Shop", "/shop"],
  ["Drop", "/drop"],
  ["About", "/about"],
  ["Size guide", "/product/heritage-rugby-polo#size-guide"],
  ["Shipping", "https://dugazi.com/policies/shipping-policy"],
  ["Exchange", "https://dugazi.com/policies/refund-policy"],
  ["Contact", `mailto:${EMAIL}`],
];

const label = "font-mono text-[11px] uppercase tracking-[0.22em] text-tan";
const link = "text-[15px] text-cream-2 transition-colors duration-200 hover:text-cream";

/** Footer on every page: brand line, links, contact, then the giant DUGAZI (particles → chrome). */
export default function Footer() {
  return (
    <footer className="cv-flow relative overflow-hidden bg-[linear-gradient(180deg,#2a0610_0%,#141211_55%)] text-cream">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-6 pb-6 pt-20 md:grid-cols-[1.5fr_1fr_1fr_1.2fr] md:px-10 md:pt-28">
        <div>
          <Logo className="size-12" />
          <p className="mt-6 max-w-[20ch] font-serif text-3xl italic leading-tight">India&apos;s answer to a polyester world.</p>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.22em] text-tan">100% combed cotton · Mumbai</p>
        </div>
        <nav aria-label="Footer" className="md:col-span-2">
          <p className={label}>Explore</p>
          <ul className="mt-5 flex flex-col gap-2.5 md:grid md:grid-flow-col md:grid-rows-4 md:gap-x-10">
            {LINKS.map(([name, href]) => (
              <li key={name}>
                {href.startsWith("/") ? (
                  <Link href={href} className={link}>
                    {name}
                  </Link>
                ) : (
                  <a href={href} className={link} {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
                    {name}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className={label}>Contact</p>
          <ul className="mt-5 space-y-2.5">
            <li>
              <a href="https://instagram.com/dugazi_" target="_blank" rel="noreferrer" className={link}>
                Instagram @dugazi_
              </a>
            </li>
            <li>
              <a href={`tel:${PHONE.replace(/\s/g, "")}`} className={`${link} font-mono text-[14px]`}>
                {PHONE}
              </a>
            </li>
            <li>
              <a href={`mailto:${EMAIL}`} className={link}>
                {EMAIL}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <ChromeWord />

      <div className="mx-auto flex max-w-[1400px] flex-col gap-2 border-t border-cream/10 px-6 py-6 font-mono text-[10px] uppercase tracking-[0.2em] text-cream/50 md:flex-row md:justify-between md:px-10">
        <span>© 2026 DUGAZI</span>
        <span>Made in India. Only cotton allowed.</span>
        <span>
          Site by <span className="text-cream/75">DOPEORCA</span>
        </span>
      </div>
    </footer>
  );
}
