import DzCircle from "@/components/home/DzCircle";
import DropFilm from "@/components/home/film/DropFilm";
import DropHero from "@/components/drop/DropHero";
import DropLineup from "@/components/drop/DropLineup";
import DropRail from "@/components/drop/DropRail";
import { looks, photoPath } from "@/data/products";
import { asset } from "@/lib/assets";
import { shopItems } from "@/lib/rail";

export const metadata = {
  title: "Record 03 — DUGAZI",
  description: "RECORD 03: five looks in 100% combed cotton. Dropping soon.",
};

/** /drop: RECORD 03. Hero + countdown → the real lineup (hover cards) → the drop film → the pieces → DZ Circle. */
export default async function Drop() {
  const items = (await shopItems()).filter((i) => i.drop === "RECORD 03");
  return (
    <main>
      <DropHero count={items.length} />
      <DropLineup photos={looks.map((l) => ({ top: asset(photoPath(l.top)), bottom: asset(photoPath(l.bottom)) }))} />
      <DropFilm />
      <DropRail items={items} />
      <DzCircle title="Get the drop first" sub="10% off your first order. RECORD 03 before anyone else." />
    </main>
  );
}
