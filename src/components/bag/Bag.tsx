import { catalogItems } from "@/lib/rail";
import BagDrawer from "./BagDrawer";
import Checkout from "./Checkout";
import Search from "./Search";

/** Bag drawer, checkout and search overlays: on every page, fed every colourway of products.ts. */
export default async function Bag() {
  const catalog = await catalogItems();
  return (
    <>
      <BagDrawer catalog={catalog} />
      <Checkout catalog={catalog} />
      <Search catalog={catalog} />
    </>
  );
}
