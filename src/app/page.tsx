import Hero from "@/components/home/Hero";
import Manifesto from "@/components/home/Manifesto";
import OnlyCotton from "@/components/home/cotton/OnlyCotton";
import PolyesterMelt from "@/components/home/melt/PolyesterMelt";
import Walkup, { type WalkupMedia } from "@/components/home/walkup/Walkup";
import WhyDugazi from "@/components/home/why/WhyDugazi";
import MakeOutfit from "@/components/home/outfit/MakeOutfit";
import { cutoutPath, lookPieces, looks, photoPath } from "@/data/products";
import { asset, publicJson } from "@/lib/assets";

export default function Home() {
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
      <Walkup
        media={publicJson<WalkupMedia>("/assets/walkup/frames.json", { clips: {}, lineup: null })}
        photos={looks.map((l) => ({ top: asset(photoPath(l.top)), bottom: asset(photoPath(l.bottom)) }))}
      />
      <OnlyCotton model={asset("/assets/cotton/model.webp") ?? "/assets/walkup/model-1-end.jpg"} />
      <PolyesterMelt />
      <WhyDugazi />
      <MakeOutfit
        pieces={lookPieces.filter((p) => asset(cutoutPath(p)))}
        models={looks.filter((l) => asset(`/assets/outfit/look-${l.model}.webp`)).map((l) => l.model)}
      />
    </main>
  );
}
