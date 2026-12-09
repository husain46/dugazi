import { Suspense } from "react";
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

// params are read inside Suspense, so navigation can show the shell instantly (Next "instant-shell-url-data")
export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<Placeholder title="DUGAZI" />}>
      <Product params={params} />
    </Suspense>
  );
}

async function Product({ params }: { params: PageProps<"/product/[slug]">["params"] }) {
  const { slug } = await params;
  const p = getProduct(slug);
  if (!p) notFound();
  return <Placeholder title={p.name} sub={`${formatPrice(p.price)} · ${p.gsm} GSM · 100% cotton`} />;
}
