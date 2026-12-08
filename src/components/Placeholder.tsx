/** Temporary route placeholder: big Anton heading on burgundy. Replaced as prompts build each page. */
export default function Placeholder({ title, sub }: { title: string; sub?: string }) {
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-[radial-gradient(120%_90%_at_70%_35%,#8a1428_0%,var(--color-burgundy)_35%,var(--color-wine)_100%)] px-6 text-center">
      <h1 className="font-display text-[clamp(72px,16vw,240px)] uppercase leading-[0.86] text-cream">{title}</h1>
      {sub && <p className="mt-6 font-serif text-[clamp(20px,2.4vw,32px)] italic text-cream-2">{sub}</p>}
      <p className="mt-10 font-mono text-xs tracking-[0.2em] text-tan">RECORD 03 / SS &apos;26</p>
    </main>
  );
}
