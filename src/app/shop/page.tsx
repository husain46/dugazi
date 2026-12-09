import Shop from "@/components/shop/Shop";
import { shopItems } from "@/lib/rail";

export const metadata = { title: "Shop — DUGAZI", description: "Every piece, 100% combed cotton. Made in India." };

export default async function ShopPage() {
  return <Shop items={await shopItems()} />;
}
