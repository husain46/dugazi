import { Suspense } from "react";
import { notFound } from "next/navigation";
import BuyView from "@/components/product/BuyView";
import Details from "@/components/product/Details";
import Stage from "@/components/product/Stage";
import { formatPrice, getProduct, products } from "@/data/products";
import { productView } from "@/lib/product";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const p = getProduct(slug);
  if (!p) return {};
  const description = `${p.name}: ${p.gsm} GSM, 100% combed cotton, ${p.fit} fit, ${p.colours.join(" / ")}. ${formatPrice(p.price)}. ${p.drop}, made in India.`;
  return { title: p.name, description, openGraph: { title: `${p.name} — DUGAZI`, description }, twitter: { title: `${p.name} — DUGAZI`, description } };
}

// params are read inside Suspense, so navigation can show the shell instantly (Next "instant-shell-url-data")
export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<main className="h-svh bg-nero" />}>
      <Product params={params} />
    </Suspense>
  );
}

async function Product({ params }: { params: PageProps<"/product/[slug]">["params"] }) {
  const { slug } = await params;
  const p = await productView(slug);
  if (!p) notFound();
  return (
    <main className="bg-nero">
      {/* separate hydration units: shorter main-thread tasks on load */}
      <Stage p={p} />
      <Suspense>
        <BuyView p={p} />
      </Suspense>
      <Suspense>
        <Details p={p} />
      </Suspense>
    </main>
  );
}
