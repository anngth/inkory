import Link from 'next/link';

/** Landing hero for signed-out visitors. */
export default function Hero() {
  return (
    <section className="bg-hero border-b border-ink">
      <div className="shell py-20 sm:py-28 md:py-32 relative overflow-hidden">
        <h1 className="font-display text-ink text-[64px] leading-[0.95] sm:text-[88px] md:text-[106px] tracking-[-0.04em] max-w-[11ch]">
          Words worth keeping
        </h1>
        <p className="mt-8 text-xl sm:text-[22px] leading-7 text-ink max-w-[30ch]">
          Read thoughtful stories and write your own, one idea at a time.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a href="#stories" className="btn btn-dark btn-lg px-8">
            Start reading
          </a>
          <Link href="/register" className="btn btn-outline btn-lg px-8">
            Start writing
          </Link>
        </div>
        <InkMark />
      </div>
    </section>
  );
}

/** Decorative ink-drop mark (pure SVG, no external assets). */
function InkMark() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 400"
      className="hidden md:block absolute right-[-40px] top-1/2 -translate-y-1/2 w-[420px] h-[420px] text-ink"
    >
      <g fill="none" stroke="currentColor" strokeWidth="1.25">
        {[150, 120, 90, 60, 30].map((r, i) => (
          <circle key={r} cx="220" cy="210" r={r} opacity={0.15 + i * 0.12} />
        ))}
      </g>
      <path
        d="M220 70 C 250 130, 285 165, 285 215 A 65 65 0 1 1 155 215 C 155 165, 190 130, 220 70 Z"
        fill="var(--accent)"
      />
    </svg>
  );
}
