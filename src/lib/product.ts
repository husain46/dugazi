// Server only: everything the product page shows, from products.ts + the files that exist in /public.
import { cacheLife } from "next/cache";
import type { TurnData } from "@/components/product/turn";
import { cutoutPath, getProduct, lookPieces, looks, photoPath, products, type Product } from "@/data/products";
import { asset, publicJson, webpSize } from "@/lib/assets";
import type { Hang } from "@/lib/rail";

export type Kind = "top" | "bottom";
/** A piece shown in line cards / complete the look. img = cut-out (transparent webp) or null. */
export type PieceRef = { slug: string; name: string; colour: string; price: number; gsm: number; kind: Kind; img: string | null };
export type Colourway = { colour: string; swatch: string; img: string | null; model: Model | null };
export type Model = { n: number; src: string; w: number; h: number; top: PieceRef; bottom: PieceRef };
export type Turn =
  | { mode: "frames"; data: Extract<TurnData, { type: "frames" }> }
  | { mode: "sides"; data: Extract<TurnData, { type: "sides" }> }
  /** front = the look model's cut-out; back = the real studio shot of the garment (on the hanger), if there is one */
  | { mode: "card"; back: { src: string; w: number; h: number; label: string; hang: Hang | null } | null }
  /** no photo yet: a placeholder garment hangs on the stage */
  | { mode: "hang" };

export type ProductView = Product & {
  kind: Kind;
  colour: string; // shown first
  colourways: Colourway[];
  turn: Turn;
  /** the back of this piece has a print (rugby "05", Osseous bones): the back zoom says "Back print" */
  backPrint: boolean;
  related: PieceRef[];
};

// Colour names → swatch fills (CSS background). Only names that exist in products.ts.
const SWATCH: Record<string, string> = {
  "Green-Blue stripe": "repeating-linear-gradient(180deg,#3f9a4f 0 25%,#2f62c4 25% 50%)",
  Beige: "#d8c9ad",
  "Sea Green": "#b9cdc1",
  Fawn: "#cbbb9f",
  "Royal Navy": "#1c2340",
  Black: "#161515",
  "Sand Beige": "#d9b27c",
  "Grey Melange": "radial-gradient(#9a958f 1px,transparent 1.5px) 0 0/4px 4px,#7f7a74",
  Cinnamon: "#9b5a35",
  "Moon White": "#ecebe4",
  "Off White": "#efe9dc",
  Navy: "#1f2a44",
};

// Studio photos in products/ that show the back of the piece (ASSETS.md). Revolutionary shows its side panel.
const STUDIO: Record<string, string> = {
  "heritage-rugby-polo": "Back · studio shot",
  "linen-club-polo": "Back · studio shot",
  "linen-club-polo-2": "Back · studio shot",
  "crest-polo": "Back · studio shot",
  "authentic-jogger": "Back · studio shot",
  "revolutionary-jogger": "Side panel · studio shot",
};
const BACK_PRINT = new Set(["heritage-rugby-polo", "osseous-tee"]);

export const kindOf = (p: Product): Kind => (p.category === "jogger" || p.category === "pants" ? "bottom" : "top");

function piece(slug: string, colour: string): PieceRef {
  const p = getProduct(slug)!;
  const img = cutoutPath({ slug, colour });
  return { slug, name: p.name, colour, price: p.price, gsm: p.gsm, kind: kindOf(p), img: asset(img) };
}

function model(slug: string, colour: string): Model | null {
  const l = looks.find((l) => (l.top.slug === slug && l.top.colour === colour) || (l.bottom.slug === slug && l.bottom.colour === colour));
  const src = l && `/assets/outfit/look-${l.model}.webp`;
  const size = src ? webpSize(src) : null;
  if (!l || !src || !size) return null;
  return { n: l.model, src, ...size, top: piece(l.top.slug, l.top.colour), bottom: piece(l.bottom.slug, l.bottom.colour) };
}

export async function productView(slug: string): Promise<ProductView | null> {
  "use cache"; // file reads (sizes, json) at build time, not during prerender
  cacheLife("max");
  const p = getProduct(slug);
  if (!p) return null;
  const kind = kindOf(p);
  const colourways: Colourway[] = p.colours.map((colour) => ({
    colour,
    swatch: SWATCH[colour] ?? "#888",
    img: asset(cutoutPath({ slug, colour })),
    model: model(slug, colour),
  }));
  const first = colourways.find((c) => c.model) ?? colourways.find((c) => c.img) ?? colourways[0];

  const turns = publicJson<Record<string, TurnData>>("/assets/turntable/turntable.json", {});
  const t = turns[slug];
  const fits = publicJson<Record<string, Hang>>("/assets/outfit/fit.json", {});
  let turn: Turn;
  if (t?.type === "frames") turn = { mode: "frames", data: t };
  else if (t?.type === "sides") turn = { mode: "sides", data: t };
  else if (first.model) {
    const name = photoPath({ slug, colour: first.colour }).split("/").pop()!.replace(".jpg", "");
    const src = `/assets/outfit/${name}.webp`;
    const size = STUDIO[name] ? webpSize(src) : null;
    turn = { mode: "card", back: size ? { src, ...size, label: STUDIO[name], hang: kind === "top" ? (fits[name] ?? null) : null } : null };
  } else turn = { mode: "hang" };

  // complete the look: this model's other piece first, then pieces of the other kind with photos
  const other = first.model ? (kind === "top" ? first.model.bottom : first.model.top) : null;
  const pool = lookPieces.filter((l) => l.slug !== slug).map((l) => piece(l.slug, l.colour));
  const related = [other, ...pool.filter((x) => x.kind !== kind), ...pool.filter((x) => x.kind === kind)]
    .filter((x): x is PieceRef => !!x?.img)
    .filter((x, i, all) => all.findIndex((y) => y.slug === x.slug) === i)
    .slice(0, 4);

  return { ...p, kind, colour: first.colour, colourways, turn, backPrint: BACK_PRINT.has(slug), related };
}

export const productSlugs = () => products.map((p) => p.slug);
