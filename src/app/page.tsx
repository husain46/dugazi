import { Suspense } from "react";
import Hero from "@/components/home/Hero";
import Manifesto from "@/components/home/Manifesto";
import OnlyCotton from "@/components/home/cotton/OnlyCotton";
import PolyesterMelt from "@/components/home/melt/PolyesterMelt";
import Walkup, { type WalkupMedia } from "@/components/home/walkup/Walkup";
import Queue from "@/components/home/walkup/Queue";
import DropLineup from "@/components/drop/DropLineup";
import WhyDugazi from "@/components/home/why/WhyDugazi";
import MakeOutfit from "@/components/home/outfit/MakeOutfit";
import TheRail from "@/components/home/rail/TheRail";
import FloatingTee from "@/components/home/tee/FloatingTee";
import DropFilm from "@/components/home/film/DropFilm";
import SeenOn from "@/components/home/SeenOn";
import DzCircle from "@/components/home/DzCircle";
import { cutoutPath, lookPieces, looks, photoPath, pieceKey, type Shot } from "@/data/products";
import { asset, publicDir, publicJson } from "@/lib/assets";
import { railItems } from "@/lib/rail";

/** Every top + bottom we have on a model: the 5 shot looks + composites in /assets/outfits (m<N>-<bottom>.webp). */
function outfitShots(): Shot[] {
  const own = looks
    .filter((l) => asset(`/assets/outfit/look-${l.model}.webp`))
    .map((l) => ({ id: `look-${l.model}`, model: l.model, top: pieceKey(l.top), bottom: pieceKey(l.bottom), src: `/assets/outfit/look-${l.model}.webp`, look: true }));
  const mixed = publicDir("/assets/outfits").flatMap((f) => {
    const m = f.match(/^m(\d)-([a-z]+)\.webp$/);
    const l = m && looks.find((x) => x.model === Number(m[1]));
    const b = m && lookPieces.find((p) => p.kind === "bottom" && p.slug === `${m[2]}-jogger`);
    return l && b ? [{ id: f.slice(0, -5), model: l.model, top: pieceKey(l.top), bottom: pieceKey(b), src: `/assets/outfits/${f}`, look: false }] : [];
  });
  return [...own, ...mixed.filter((s) => !own.some((o) => o.top === s.top && o.bottom === s.bottom))];
}

export default async function Home() {
  const photos = looks.map((l) => ({ top: asset(photoPath(l.top)), bottom: asset(photoPath(l.bottom)) }));
  return (
    <main>
      {/* the hero is sticky inside this wrapper; the manifesto slides up over it */}
      <div>
        <Hero
          film={{ webm: asset("/assets/film/hero.webm"), mp4: asset("/assets/film/hero.mp4") }}
          macro={asset("/assets/film/cotton-macro.jpg")}
        />
        <Manifesto />
      </div>
      {/* one boundary per scene: React hydrates (and commits effects for) each separately, yielding between them,
          instead of one long main-thread task for the whole page */}
      {/* desktop: the scroll walk-up ending in the lineup; phones + tablets: the lineup row (no frame sequences) */}
      <Suspense>
        <Walkup media={publicJson<WalkupMedia>("/assets/walkup/frames.json", { clips: {}, lineup: null })} photos={photos} />
      </Suspense>
      <Suspense>
        <DropLineup photos={photos} home />
      </Suspense>
      <Suspense>
        <Queue photos={photos} />
      </Suspense>
      <Suspense>
        <OnlyCotton model={asset("/assets/cotton/model.webp") ?? "/assets/walkup/model-1-end.jpg"} />
      </Suspense>
      <Suspense>
        <PolyesterMelt />
      </Suspense>
      <Suspense>
        <WhyDugazi />
      </Suspense>
      <Suspense>
        <MakeOutfit
          pieces={lookPieces.filter((p) => asset(cutoutPath(p)))}
          shots={outfitShots()}
        />
      </Suspense>
      <Suspense>
        <TheRail items={await railItems()} />
      </Suspense>
      <Suspense>
        <FloatingTee src={asset("/assets/tee/gandaberunda.webp") ?? "/assets/products/extra-gandaberunda-tee.jpg"} />
      </Suspense>
      <Suspense>
        <DropFilm />
      </Suspense>
      <Suspense>
        <SeenOn
          reel={asset("/assets/film/reel-1.mp4") ? { src: "/assets/film/reel-1.mp4", poster: asset("/assets/film/reel-1.jpg") ?? "/assets/film/hero.jpg" } : null}
          stills={["/assets/models/real-1.jpg", "/assets/film/hero.jpg"].filter((p) => asset(p))}
        />
      </Suspense>
      <Suspense>
        <DzCircle />
      </Suspense>
    </main>
  );
}
