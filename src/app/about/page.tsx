import Grain from "@/components/Grain";
import Button from "@/components/ui/Button";
import Founder from "@/components/about/Founder";
import Gandaberunda from "@/components/about/Gandaberunda";
import SteelThread from "@/components/about/SteelThread";
import Timeline from "@/components/about/Timeline";
import Values from "@/components/about/Values";
import Workshop from "@/components/about/Workshop";
import { asset } from "@/lib/assets";

export const metadata = {
  title: "About — DUGAZI",
  description: "From his father's metal workshop to a Mumbai cotton label. Honestly made things are worth owning.",
};

/** /about: a short film you scroll through. Founder → workshop → steel becomes thread → Gandaberunda → record → values. */
export default function About() {
  return (
    <main>
      {/* Umang's real portrait replaces the silhouette as soon as the file exists (never a generated face) */}
      <Founder photo={asset("/assets/about/umang.jpg")} />
      <Workshop />
      <SteelThread />
      <Gandaberunda />
      <Timeline />
      <Values />
      <section aria-labelledby="closing-title" className="relative overflow-hidden bg-burgundy px-5 py-28 text-center text-cream md:py-40">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_0%,#9b0a2d_0%,transparent_70%)]" />
        <h2 id="closing-title" className="relative mx-auto max-w-[16ch] font-display text-[clamp(52px,8.6vw,140px)] uppercase leading-[0.88]">
          India&apos;s answer to a <span className="font-serif normal-case italic">polyester</span> world.
        </h2>
        <div className="relative mt-12 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button href="/shop">Shop the rail</Button>
          <Button href="/drop" variant="ghost">
            See Record 03
          </Button>
        </div>
        <Grain absolute opacity={0.07} />
      </section>
    </main>
  );
}
