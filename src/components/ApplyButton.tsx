"use client";

import { useEffect } from "react";
import { site } from "@/lib/site";

/**
 * Registration button.
 * - If site.devfolioSlug is set in src/lib/site.ts, loads the official
 *   Devfolio apply-button script and renders the official button.
 * - Otherwise renders a styled link to site.applyUrl.
 */
export default function ApplyButton() {
  const slug = site.devfolioSlug;

  useEffect(() => {
    if (!slug) return;
    if (document.querySelector('script[data-devfolio-apply]')) return;
    const script = document.createElement("script");
    script.src = "https://apply.devfolio.co/v2/script.js";
    script.async = true;
    script.dataset.devfolioApply = "true";
    document.body.appendChild(script);
  }, [slug]);

  if (slug) {
    return (
      <div
        className="apply-button"
        data-hackathon-slug={slug}
        data-button-theme="light"
        style={{ height: 44, width: 312, maxWidth: "100%" }}
      />
    );
  }

  return (
    <a
      href={site.applyUrl}
      className="inline-flex h-12 items-center justify-center rounded-full bg-flame px-8 font-display text-base tracking-wider text-white uppercase shadow-[0_14px_30px_rgba(232,80,10,0.4)] transition hover:-translate-y-0.5 hover:bg-flame-dark"
    >
      Register your team →
    </a>
  );
}
