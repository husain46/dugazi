import type { MetadataRoute } from "next";
import { products } from "@/data/products";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/shop", "/drop", "/about"].map((p, i) => ({ url: `${SITE_URL}${p}`, priority: i ? 0.8 : 1 }));
  return [...pages, ...products.map((p) => ({ url: `${SITE_URL}/product/${p.slug}`, priority: 0.7 }))];
}
