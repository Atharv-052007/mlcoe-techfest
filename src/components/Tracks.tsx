import { tracks } from "@/lib/site";

function patternStyle(index: number, color: string): React.CSSProperties {
  const kind = index % 3;
  if (kind === 0) {
    return {
      backgroundImage: `repeating-linear-gradient(45deg, ${color} 0 12px, transparent 12px 26px)`,
    };
  }
  if (kind === 1) {
    return {
      backgroundImage: `radial-gradient(circle at 18% 50%, ${color} 0 26px, transparent 27px), radial-gradient(circle at 82% 50%, ${color} 0 20px, transparent 21px)`,
    };
  }
  return {
    backgroundImage: `repeating-linear-gradient(90deg, ${color} 0 8px, transparent 8px 22px)`,
  };
}

export default function Tracks() {
  return (
    <section id="tracks" className="bg-dotgrid bg-paper py-24 text-ink sm:py-32">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <p data-reveal className="flex items-center gap-3 text-xs font-semibold tracking-[0.28em] text-flame uppercase">
          <span className="h-0.5 w-8 bg-flame" aria-hidden="true" />
          Tracks
        </p>
        <h2
          data-reveal
          className="mt-4 font-display text-[clamp(2.6rem,8vw,6.5rem)] leading-[0.9] uppercase"
        >
          Choose your <span className="text-flame">track.</span>
        </h2>
        <p data-reveal className="mt-4 max-w-xl text-ink/65">
          Every track has its own mentors, judges and prize. Pick the arena where your team
          belongs — or go fully open.
        </p>
      </div>

      <ol className="mt-12 border-b border-ink/15" data-reveal-group>
        {tracks.map((track, i) => (
          <li
            key={track.name}
            className="group relative overflow-hidden border-t border-ink/15"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-25"
              style={patternStyle(i, track.color)}
            />
            <div className="relative mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-6 transition-transform duration-500 group-hover:translate-x-2 sm:px-8 sm:py-8">
              <span className="font-display text-lg text-flame sm:text-xl">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="font-display text-[clamp(1.7rem,4.5vw,3.4rem)] leading-none uppercase">
                {track.name}
              </h3>
              <p className="ml-auto max-w-sm text-sm leading-relaxed text-ink/60 sm:text-right">
                {track.blurb}
              </p>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-4 bottom-1 hidden font-display text-[7rem] leading-none text-ink/[0.06] transition-colors duration-500 group-hover:text-flame/15 select-none lg:block"
              >
                {track.glyph}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
