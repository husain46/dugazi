import Hero from "@/components/home/Hero";
import Manifesto from "@/components/home/Manifesto";
import { asset } from "@/lib/assets";

export default function Home() {
  return (
    <main>
      <Hero
        film={{ webm: asset("/assets/film/hero.webm"), mp4: asset("/assets/film/hero.mp4") }}
        macro={asset("/assets/film/cotton-macro.jpg")}
      />
      <Manifesto />
    </main>
  );
}
