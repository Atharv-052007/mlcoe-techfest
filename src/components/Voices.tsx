import { testimonials } from "@/lib/site";

export default function Voices() {
  return (
    <section id="voices" className="bg-dotgrid bg-paper py-24 text-ink sm:py-32">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <p data-reveal className="flex items-center gap-3 text-xs font-semibold tracking-[0.28em] text-flame uppercase">
          <span className="h-0.5 w-8 bg-flame" aria-hidden="true" />
          Testimonials
        </p>
        <h2
          data-reveal
          className="mt-4 font-display text-[clamp(2.6rem,8vw,6.5rem)] leading-[0.9] uppercase"
        >
          Words from the <span className="text-flame">survivors.</span>
        </h2>

        <div data-reveal-group className="mt-12 grid gap-5 md:grid-cols-3">
          {testimonials.map((t) => (
            <figure
              key={t.name + t.detail}
              className="group relative flex flex-col rounded-2xl border border-ink/15 bg-white/50 p-7 transition duration-300 hover:-translate-y-1.5 hover:border-flame hover:shadow-[0_20px_44px_rgba(20,16,10,0.12)]"
            >
              <span aria-hidden="true" className="font-display text-6xl leading-[0.6] text-flame">
                &ldquo;
              </span>
              <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-ink/80">
                {t.quote}
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3.5 border-t border-ink/10 pt-5">
                <span className="grid h-11 w-11 flex-none -rotate-6 place-items-center rounded-lg border-2 border-flame font-display text-flame">
                  {t.initials}
                </span>
                <span>
                  <b className="block text-[15px]">{t.name}</b>
                  <span className="text-xs text-ink/55">{t.detail}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
