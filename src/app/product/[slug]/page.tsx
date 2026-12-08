import { notFound } from "next/navigation";
import Placeholder from "@/components/Placeholder";
import { formatPrice, getProduct, products } from "@/data/products";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const p = getProduct(slug);
  return { title: p ? `${p.name} — DUGAZI` : "DUGAZI" };
}

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const p = getProduct(slug);
  if (!p) notFound();
  return <Placeholder title={p.name} sub={`${formatPrice(p.price)} · ${p.gsm} GSM · 100% cotton`} />;
}
