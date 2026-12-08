import Hero from "@/components/home/Hero";
import Manifesto from "@/components/home/Manifesto";
import Walkup, { type WalkupMedia } from "@/components/home/walkup/Walkup";
import { looks, photoPath } from "@/data/products";
import { asset, publicJson } from "@/lib/assets";

export default function Home() {
  return (
    <main>
      <Hero
        film={{ webm: asset("/assets/film/hero.webm"), mp4: asset("/assets/film/hero.mp4") }}
        macro={asset("/assets/film/cotton-macro.jpg")}
      />
      <Manifesto />
      <Walkup
        media={publicJson<WalkupMedia>("/assets/walkup/frames.json", { clips: {}, lineup: null })}
        photos={looks.map((l) => ({ top: asset(photoPath(l.top)), bottom: asset(photoPath(l.bottom)) }))}
      />
    </main>
  );
}
