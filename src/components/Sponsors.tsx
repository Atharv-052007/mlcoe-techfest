import { site, sponsors } from "@/lib/site";

/**
 * Sponsor tiles. TODO(CLIENT): drop real logo files into public/sponsors/
 * and replace the placeholder name box with a next/image logo.
 */
export default function Sponsors() {
  return (
    <section id="sponsors" className="bg-paper-dark/60 py-24 text-ink sm:py-32">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <p data-reveal className="flex items-center gap-3 text-xs font-semibold tracking-[0.28em] text-flame uppercase">
          <span className="h-0.5 w-8 bg-flame" aria-hidden="true" />
          Past Sponsors
        </p>
        <h2
          data-reveal
          className="mt-4 font-display text-[clamp(2.6rem,8vw,6.5rem)] leading-[0.9] uppercase"
        >
          Allies of the <span className="text-flame">fest.</span>
        </h2>

        <div data-reveal-group className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {sponsors.map((sponsor, i) => (
            <div
              key={sponsor.name + i}
              className={`group relative flex min-h-[132px] items-center justify-center overflow-hidden rounded-2xl border border-ink/15 bg-paper p-6 transition duration-300 hover:border-flame hover:bg-flame ${
                i === 0 ? "col-span-2 row-span-2 min-h-[280px] lg:min-h-full" : ""
              }`}
            >
              <span className="absolute top-3 left-4 text-[10px] font-semibold tracking-[0.22em] text-ink/45 uppercase transition group-hover:text-white/85">
                {sponsor.tier}
              </span>
              <span className="rounded-lg border-2 border-dashed border-ink/25 px-4 py-2 text-center font-display text-lg tracking-wide text-ink/50 uppercase transition group-hover:border-white/60 group-hover:text-white sm:text-xl">
                {sponsor.name}
              </span>
            </div>
          ))}
        </div>

        <p data-reveal className="mt-8 text-center text-sm text-ink/55">
          Want your logo here? Sponsor the fest — write to{" "}
          <a
            href={`mailto:${site.email}`}
            className="font-semibold text-ink underline decoration-flame decoration-2 underline-offset-4 transition hover:text-flame"
          >
            {site.email}
          </a>{" "}
          for the sponsorship deck.
        </p>
      </div>
    </section>
  );
}
