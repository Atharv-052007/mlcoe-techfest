import { site } from "@/lib/site";
import ApplyButton from "./ApplyButton";

const explore = [
  { label: "Tracks", href: "#tracks" },
  { label: "Timeline", href: "#timeline" },
  { label: "Prizes", href: "#prizes" },
  { label: "Voices", href: "#voices" },
  { label: "Sponsors", href: "#sponsors" },
] as const;

export default function Footer() {
  return (
    <footer id="register" className="overflow-hidden bg-ink text-paper">
      <div className="mx-auto w-full max-w-6xl px-5 pt-24 sm:px-8">
        <div data-reveal className="flex flex-col items-start gap-8 border-b border-paper/12 pb-14 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.28em] text-flame uppercase">
              Registrations open · {site.registrationOpens}
            </p>
            <h2 className="mt-3 font-display text-[clamp(2.6rem,8vw,6rem)] leading-[0.9] uppercase">
              Ready to <span className="text-flame">build?</span>
            </h2>
            <p className="mt-3 max-w-[46ch] text-paper/65">
              {site.datesLabel} · {site.timeLabel} · {site.venue}, {site.city}
            </p>
          </div>
          <ApplyButton />
        </div>

        <div className="grid gap-10 py-12 sm:grid-cols-3">
          <div>
            <p className="font-display text-lg tracking-wide uppercase">
              {site.festName} <span className="text-flame">{site.edition}</span>
            </p>
            <p className="mt-3 max-w-[32ch] text-sm leading-relaxed text-paper/60">
              Hosted by {site.college}. Built by students, for students.
            </p>
          </div>
          <nav aria-label="Footer">
            <p className="text-xs font-semibold tracking-[0.24em] text-paper/50 uppercase">Explore</p>
            <ul className="mt-4 space-y-2.5">
              {explore.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="text-sm text-paper/75 transition hover:text-flame">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="text-xs font-semibold tracking-[0.24em] text-paper/50 uppercase">Contact</p>
            <a
              href={`mailto:${site.email}`}
              className="mt-4 block text-sm font-medium text-paper/85 transition hover:text-flame"
            >
              {site.email}
            </a>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              {site.socials.map((social) => (
                <li key={social.label}>
                  <a href={social.href} className="text-sm text-paper/60 transition hover:text-flame">
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="px-2 select-none">
        <p className="text-outline text-center font-display text-[clamp(4rem,17.5vw,17rem)] leading-[0.78] text-paper/25 uppercase">
          {site.festName}
        </p>
      </div>

      <div className="border-t border-paper/12">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-paper/45 sm:px-8">
          <p>
            © {site.edition} {site.festName} · {site.college}
          </p>
          <p>
            {site.datesLabel} · {site.city}
          </p>
        </div>
      </div>
    </footer>
  );
}
