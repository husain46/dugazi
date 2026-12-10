import Image from "next/image";
import Link from "next/link";
import SlashLabel from "@/components/ui/SlashLabel";
import { formatPrice } from "@/data/products";
import type { ProductView } from "@/lib/product";

const CARE = [
  { t: "100% combed cotton", d: "Only cotton allowed. No polyester, no blends." },
  { t: "Preshrunk", d: "Shrunk before it is cut, so the fit you buy is the fit you keep." },
  { t: "Wash cold, inside out", d: "Keeps the colour deep and the water-based print sharp." },
  { t: "No tumble dry", d: "Dry flat in the shade. It gets softer every wash." },
];

/** Under the buy view: complete the look, fabric & care, reviews (Shopify, none faked). */
export default function Details({ p }: { p: ProductView }) {
  return (
    <>
      {p.related.length > 0 && (
        <section aria-labelledby="ctl" className="cv-flow relative bg-wine px-4 py-20 text-cream md:px-[5vw] md:py-28">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="ctl" className="font-display text-[clamp(44px,6vw,96px)] uppercase leading-[0.86]">
              Complete
              <br />
              the look
            </h2>
            <p className="font-serif text-[clamp(18px,1.8vw,24px)] italic text-cream/75">Pieces that wear with the {p.name}.</p>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-3 md:mt-14 md:grid-cols-4 md:gap-5">
            {p.related.map((x) => (
              <Link
                key={x.slug}
                href={`/product/${x.slug}`}
                data-cursor="View"
                className="group relative block overflow-hidden rounded-[18px] bg-[radial-gradient(80%_70%_at_50%_30%,#8a1428,var(--color-burgundy)_60%,#5a0a1a)] p-3 ring-1 ring-cream/10 transition-[box-shadow] hover:ring-cream/40 md:p-5"
              >
                <span className="relative block aspect-[4/5]">
                  <Image src={x.img!} alt={`${x.name}, ${x.colour}`} fill sizes="(max-width: 768px) 45vw, 22vw" className="object-contain drop-shadow-[0_18px_22px_rgb(0_0_0/0.45)] transition-transform duration-700 ease-out group-hover:-translate-y-1 group-hover:scale-[1.03]" />
                </span>
                <span className="mt-3 block text-[12px] font-semibold uppercase tracking-[0.1em] md:text-[13px]">{x.name}</span>
                <span className="mt-1 flex justify-between font-mono text-[11px] text-cream/70 md:text-[12px]">
                  <span>{x.colour}</span>
                  <span className="text-cream">{formatPrice(x.price)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section data-theme="light" aria-labelledby="care" className="cv-flow relative bg-cream px-4 py-20 text-nero md:px-[5vw] md:py-28">
        <div className="grid gap-10 md:grid-cols-[0.9fr_1.1fr] md:gap-16">
          <div>
            <SlashLabel parts={["Fabric & care", `${p.gsm} GSM`]} className="text-burgundy" />
            <h2 id="care" className="mt-5 font-display text-[clamp(44px,6vw,96px)] uppercase leading-[0.86] text-burgundy">
              Gets softer
              <br />
              every wash.
            </h2>
            <p className="mt-5 max-w-md font-serif text-[clamp(19px,1.7vw,24px)] italic text-wine/85">Honestly made things are worth owning. Made in India.</p>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-[18px] bg-nero/10 sm:grid-cols-2">
            {CARE.map((c, i) => (
              <li key={c.t} className="bg-cream-2/60 p-6 md:p-8">
                <span className="font-mono text-[11px] tracking-[0.2em] text-burgundy">{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-3 text-[15px] font-semibold uppercase tracking-[0.08em]">{c.t}</p>
                <p className="mt-2 text-[14px] leading-relaxed text-nero/70">{c.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="reviews" className="cv-flow relative bg-nero px-4 py-20 text-cream md:px-[5vw] md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="reviews" className="font-display text-[clamp(44px,6vw,96px)] uppercase leading-[0.86]">
            Reviews
          </h2>
          <SlashLabel parts={["Reviews connect", "from Shopify"]} className="text-tan" />
        </div>
        <div className="mt-8 rounded-[18px] bg-[rgb(255_243_214/0.05)] p-8 ring-1 ring-cream/12 md:p-12">
          <p className="font-serif text-[clamp(20px,2vw,28px)] italic text-cream/80">Reviews connect from Shopify.</p>
          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-cream/60">
            Real reviews from DUGAZI customers will show here once the store is connected. Nothing on this page is made up.
          </p>
        </div>
      </section>
    </>
  );
}
