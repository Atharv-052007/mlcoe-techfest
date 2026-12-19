"use client";

import Script from "next/script";
import { site } from "@/lib/site";

/**
 * Registration button.
 * - If site.devfolioSlug is set in src/lib/site.ts, loads the official
 *   Devfolio apply-button script lazily and renders the official button.
 * - Otherwise renders a high-contrast link to site.applyUrl.
 */
export default function ApplyButton() {
  const slug = site.devfolioSlug;

  if (slug) {
    return (
      <>
        <Script src="https://apply.devfolio.co/v2/script.js" strategy="lazyOnload" />
        <div
          className="apply-button"
          data-hackathon-slug={slug}
          data-button-theme="light"
          style={{ height: 44, width: 312, maxWidth: "100%" }}
        />
      </>
    );
  }

  return (
    <a href={site.applyUrl} className="calendar">
      Register your team <span aria-hidden="true">&rarr;</span>
    </a>
  );
}
