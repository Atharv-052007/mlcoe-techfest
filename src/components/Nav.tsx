"use client";

import { useState } from "react";
import { site } from "@/lib/site";
import { scrollToId } from "@/lib/scroll";

const links = [
  { label: "Tracks", id: "tracks" },
  { label: "Timeline", id: "timeline" },
  { label: "Prizes", id: "prizes" },
  { label: "Sponsors", id: "sponsors" },
] as const;

export default function Nav() {
  const [open, setOpen] = useState(false);

  const go = (id: string) => {
    setOpen(false);
    scrollToId(id);
  };

  return (
    <header className="fixed inset-x-3 top-3 z-50 sm:inset-x-5 sm:top-4">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full bg-ink/95 py-2.5 pr-2.5 pl-5 text-paper shadow-[0_18px_40px_rgba(20,16,10,0.35)] backdrop-blur">
        <button
          type="button"
          onClick={() => go("top")}
          className="font-display text-lg tracking-wide uppercase sm:text-xl"
          aria-label={`${site.festName} ${site.edition} — back to top`}
        >
          {site.festName}
          <span className="text-flame"> {site.edition}</span>
        </button>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {links.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => go(link.id)}
              className="rounded-full px-4 py-2 text-sm font-medium tracking-wide text-paper/80 transition hover:bg-paper/10 hover:text-paper"
            >
              {link.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => go("register")}
            className="hidden rounded-full bg-flame px-5 py-2.5 text-sm font-bold tracking-wide text-white uppercase transition hover:bg-flame-dark sm:block"
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 rounded-full bg-paper/10 transition hover:bg-paper/20 md:hidden"
          >
            <span className={`h-0.5 w-5 bg-paper transition-transform ${open ? "translate-y-2 rotate-45" : ""}`} />
            <span className={`h-0.5 w-5 bg-paper transition-opacity ${open ? "opacity-0" : ""}`} />
            <span className={`h-0.5 w-5 bg-paper transition-transform ${open ? "-translate-y-2 -rotate-45" : ""}`} />
          </button>
        </div>

        {open && (
          <nav
            className="absolute inset-x-0 top-[calc(100%+10px)] rounded-3xl bg-ink p-3 shadow-2xl md:hidden"
            aria-label="Mobile"
          >
            {[...links, { label: "Register", id: "register" }].map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => go(link.id)}
                className="block w-full rounded-2xl px-5 py-3.5 text-left font-display text-xl tracking-wide text-paper uppercase transition hover:bg-paper/10"
              >
                {link.label}
              </button>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
