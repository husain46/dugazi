import { formatPrice } from "@/data/products";

/**
 * Cream swing tag: clipped top corners, punched eyelet, mono price.
 * `string` hangs it from a tan thread (length in px) and lets it sway.
 */
export default function PriceTag({
  price,
  name,
  meta,
  string = 0,
  className = "",
}: {
  price: number;
  name?: string;
  meta?: string;
  string?: number;
  className?: string;
}) {
  return (
    <div className={`inline-flex flex-col items-center ${string ? "tag-sway" : ""} ${className}`}>
      {string > 0 && <span aria-hidden className="w-px bg-tan" style={{ height: string }} />}
      <div className="relative drop-shadow-[0_14px_18px_rgb(0_0_0/0.35)]">
        <div className="price-tag flex w-36 flex-col items-center bg-cream px-4 pb-5 pt-10 text-center text-nero">
          {name && <p className="font-sans text-[11px] font-semibold uppercase leading-tight tracking-[0.14em]">{name}</p>}
          <p className="mt-2 font-mono text-xl font-medium tracking-tight text-burgundy">{formatPrice(price)}</p>
          {meta && <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-nero/60">{meta}</p>}
        </div>
        {/* eyelet ring around the punched hole */}
        <span aria-hidden className="absolute left-1/2 top-[13px] size-[17px] -translate-x-1/2 rounded-full border-2 border-tan" />
      </div>
    </div>
  );
}
