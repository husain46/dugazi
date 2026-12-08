/** ASICS-style slash label: `COTTON / 240 GSM` with corner ticks. */
export default function SlashLabel({ parts, className = "" }: { parts: string[]; className?: string }) {
  return (
    <span className={`relative inline-flex items-center gap-2.5 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.22em] ${className}`}>
      <span aria-hidden className="absolute left-0 top-0 size-2 border-l border-t border-current opacity-60" />
      <span aria-hidden className="absolute bottom-0 right-0 size-2 border-b border-r border-current opacity-60" />
      {parts.map((p, i) => (
        <span key={p} className="inline-flex items-center gap-2.5">
          {i > 0 && <span aria-hidden className="h-3.5 w-px rotate-[20deg] bg-current opacity-70" />}
          {p}
        </span>
      ))}
    </span>
  );
}
