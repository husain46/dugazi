// Server only: builds what the hanging rails show (home "The rail" + /shop).
import { cacheLife } from "next/cache";
import { cutoutPath, lookPieces, products, type Product } from "@/data/products";
import { webpSize } from "@/lib/assets";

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
};

const kindOf = (p: Product) => (p.category === "jogger" || p.category === "pants" ? "bottom" : "top");

function item(p: Product, colour: string): RailItem {
  const img = cutoutPath({ slug: p.slug, colour });
  const size = webpSize(img);
  const { name, slug, price, gsm, category, fit, drop } = p;
  return { id: `${slug}:${colour}`, slug, name, colour, price, gsm, category, fit, drop, kind: kindOf(p), img: size ? img : null, w: size?.w ?? 1, h: size?.h ?? 1 };
}

/** Home rail: every colourway with a real cut-out, tops and bottoms alternating. */
export async function railItems(): Promise<RailItem[]> {
  "use cache"; // file reads (image sizes) at build time, not during prerender
  cacheLife("max"); // only changes on deploy
  const all = lookPieces.map((l) => item(products.find((p) => p.slug === l.slug)!, l.colour)).filter((i) => i.img);
  const tops = all.filter((i) => i.kind === "top");
  const bottoms = all.filter((i) => i.kind === "bottom");
  return tops.flatMap((t, n) => (bottoms[n] ? [t, bottoms[n]] : [t])).concat(bottoms.slice(tops.length));
}

/** Shop: one card per product; the first colourway with a cut-out, else the card version. */
export async function shopItems(): Promise<RailItem[]> {
  "use cache";
  cacheLife("max");
  return products.map((p) => p.colours.map((c) => item(p, c)).find((i) => i.img) ?? item(p, p.colours[0]));
}
