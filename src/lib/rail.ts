// Server only: builds what the hanging rails show (home "The rail" + /shop).
import { cacheLife } from "next/cache";
import { cutoutPath, lookPieces, products, type Product } from "@/data/products";
import { publicJson, webpSize } from "@/lib/assets";

/** Hanger fit for a top, measured from its cut-out's alpha by scripts/fit.py (fractions of the image; slope = dy/dx):
 *  nx/jy = the hanger's neck junction inside the collar, hs = arm half-span (90% of the shoulders), sr = right seam. */
export type Hang = { nx: number; jy: number; hs: number; slope: number; sr: [number, number] };

/** One piece on a rail. `img` = garment cut-out (backdrop removed); null → "Coming to the rail" card. */
export type RailItem = {
  id: string;
  slug: string;
  name: string;
  colour: string;
  price: number;
  gsm: number;
  category: Product["category"];
  fit: Product["fit"];
  drop: string;
  kind: "top" | "bottom";
  img: string | null;
  w: number;
  h: number;
  hang: Hang | null;
};

const kindOf = (p: Product) => (p.category === "jogger" || p.category === "pants" ? "bottom" : "top");

function item(p: Product, colour: string, fits: Record<string, Hang>): RailItem {
  const img = cutoutPath({ slug: p.slug, colour });
  const size = webpSize(img);
  const { name, slug, price, gsm, category, fit, drop } = p;
  const kind = kindOf(p);
  const f = kind === "top" && size ? (fits[img.split("/").pop()!.replace(".webp", "")] ?? null) : null;
  return { id: `${slug}:${colour}`, slug, name, colour, price, gsm, category, fit, drop, kind, img: size ? img : null, w: size?.w ?? 1, h: size?.h ?? 1, hang: f };
}

const fitData = () => publicJson<Record<string, Hang>>("/assets/outfit/fit.json", {});

/** Home rail: every colourway with a real cut-out, tops and bottoms alternating. */
export async function railItems(): Promise<RailItem[]> {
  "use cache"; // file reads (image sizes) at build time, not during prerender
  cacheLife("max"); // only changes on deploy
  const fits = fitData();
  const all = lookPieces.map((l) => item(products.find((p) => p.slug === l.slug)!, l.colour, fits)).filter((i) => i.img);
  const tops = all.filter((i) => i.kind === "top");
  const bottoms = all.filter((i) => i.kind === "bottom");
  return tops.flatMap((t, n) => (bottoms[n] ? [t, bottoms[n]] : [t])).concat(bottoms.slice(tops.length));
}

/** Shop: one card per product; the first colourway with a cut-out, else the card version. */
export async function shopItems(): Promise<RailItem[]> {
  "use cache";
  cacheLife("max");
  const fits = fitData();
  return products.map((p) => p.colours.map((c) => item(p, c, fits)).find((i) => i.img) ?? item(p, p.colours[0], fits));
}

/** Every colourway of every product (bag drawer, checkout, search). */
export async function catalogItems(): Promise<RailItem[]> {
  "use cache";
  cacheLife("max");
  const fits = fitData();
  return products.flatMap((p) => p.colours.map((c) => item(p, c, fits)));
}
