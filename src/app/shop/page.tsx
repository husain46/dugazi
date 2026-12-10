import Shop from "@/components/shop/Shop";
import { shopItems } from "@/lib/rail";

export const metadata = {
  title: "Shop",
  description: "Every DUGAZI piece: tees, polos and joggers in 100% combed cotton, 180–280 GSM. Made in India, prices in ₹.",
};

export default async function ShopPage() {
  return <Shop items={await shopItems()} />;
}
