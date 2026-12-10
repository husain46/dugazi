export type Category = "tee" | "polo" | "jogger" | "pants";
export type Fit = "regular" | "boxy" | "oversized" | "relaxed";

export type Product = {
  name: string;
  slug: string;
  price: number; // ₹
  gsm: number;
  colours: string[];
  category: Category;
  fit: Fit;
  drop: string;
};

export const products: Product[] = [
  { name: "Chest Stamp Tee", slug: "chest-stamp-tee", price: 795, gsm: 180, colours: ["Cinnamon", "Grey Melange"], category: "tee", fit: "regular", drop: "SS '26" },
  { name: "Side Note Tee", slug: "side-note-tee", price: 795, gsm: 180, colours: ["Moon White"], category: "tee", fit: "regular", drop: "SS '26" },
  { name: "Gravitational Tee", slug: "gravitational-tee", price: 895, gsm: 180, colours: ["Off White"], category: "tee", fit: "regular", drop: "SS '26" },
  { name: "Loud Front Tee", slug: "loud-front-tee", price: 955, gsm: 220, colours: ["Off White"], category: "tee", fit: "boxy", drop: "SS '26" },
  { name: "Osseous Tee", slug: "osseous-tee", price: 1095, gsm: 240, colours: ["Beige"], category: "tee", fit: "oversized", drop: "RECORD 03" },
  { name: "Robotic Angel Tee", slug: "robotic-angel-tee", price: 1195, gsm: 240, colours: ["Black"], category: "tee", fit: "oversized", drop: "RECORD 03" },
  { name: "Crest Polo", slug: "crest-polo", price: 955, gsm: 230, colours: ["Black", "Royal Navy"], category: "polo", fit: "regular", drop: "RECORD 03" },
  { name: "Linen Club Polo", slug: "linen-club-polo", price: 1085, gsm: 180, colours: ["Fawn", "Sea Green"], category: "polo", fit: "regular", drop: "RECORD 03" },
  { name: "Heritage Rugby Polo", slug: "heritage-rugby-polo", price: 1395, gsm: 240, colours: ["Green-Blue stripe"], category: "polo", fit: "regular", drop: "RECORD 03" },
  { name: "Authentic Jogger", slug: "authentic-jogger", price: 1195, gsm: 280, colours: ["Black"], category: "jogger", fit: "relaxed", drop: "RECORD 03" },
  { name: "Revolutionary Jogger", slug: "revolutionary-jogger", price: 1195, gsm: 280, colours: ["Sand Beige"], category: "jogger", fit: "relaxed", drop: "RECORD 03" },
  { name: "Heavy Jogger", slug: "heavy-jogger", price: 1195, gsm: 270, colours: ["Grey Melange"], category: "jogger", fit: "relaxed", drop: "RECORD 03" },
  { name: "DZ Leisure Pants", slug: "dz-leisure-pants", price: 1195, gsm: 240, colours: ["Navy"], category: "pants", fit: "relaxed", drop: "RECORD 03" },
];

export const getProduct = (slug: string) => products.find((p) => p.slug === slug);

export type LookItem = { slug: string; colour: string };
export type Look = { model: number; top: LookItem; bottom: LookItem };

// Walk-up lineup: model N wears these (asset: public/assets/walkup/model-N.mp4)
export const looks: Look[] = [
  { model: 1, top: { slug: "heritage-rugby-polo", colour: "Green-Blue stripe" }, bottom: { slug: "authentic-jogger", colour: "Black" } },
  { model: 2, top: { slug: "osseous-tee", colour: "Beige" }, bottom: { slug: "revolutionary-jogger", colour: "Sand Beige" } },
  { model: 3, top: { slug: "linen-club-polo", colour: "Sea Green" }, bottom: { slug: "authentic-jogger", colour: "Black" } },
  { model: 4, top: { slug: "crest-polo", colour: "Royal Navy" }, bottom: { slug: "revolutionary-jogger", colour: "Sand Beige" } },
  { model: 5, top: { slug: "linen-club-polo", colour: "Fawn" }, bottom: { slug: "heavy-jogger", colour: "Grey Melange" } },
];

/** Real product photo path for a colourway (may not exist yet; check with asset()). Fawn Linen Club Polo is linen-club-polo-2. */
export const photoPath = ({ slug, colour }: LookItem) =>
  `/assets/products/${slug}${slug === "linen-club-polo" && colour === "Fawn" ? "-2" : ""}.jpg`;

// one cached formatter: toLocaleString("en-IN") builds a new ICU formatter on every call (slow on phones)
const INR = new Intl.NumberFormat("en-IN");
export const formatPrice = (n: number) => `₹${INR.format(n)}`;

/** Cut-out (transparent webp) of a product photo, made by `python scripts/prep.py outfit`. */
export const cutoutPath = (item: LookItem) => photoPath(item).replace("/products/", "/outfit/").replace(/\.jpg$/, ".webp");

export type Piece = LookItem & { kind: "top" | "bottom" };

/** The pieces worn in the 5 looks: the only ones with real photos (5 tops, 3 bottoms). */
export const lookPieces: Piece[] = (["top", "bottom"] as const).flatMap((kind) =>
  looks
    .map((l) => ({ ...l[kind], kind }))
    .filter((p, i, all) => all.findIndex((q) => q.slug === p.slug && q.colour === p.colour) === i),
);

export const pieceKey = (p: LookItem) => `${p.slug}:${p.colour}`;

/** A top + bottom pairing photographed on a model (one of the 5 looks, or a composite from scripts/outfits.py). */
export type Shot = { id: string; model: number; top: string; bottom: string; src: string; look: boolean };
