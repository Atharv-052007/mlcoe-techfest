"use client";

import Script from "next/script";
import { site } from "@/lib/site";

type ApplyButtonProps = {
  onOpen?: () => void;
};

/**
 * Registration button.
 * - If site.devfolioSlug is set in src/lib/site.ts, loads the official
 *   Devfolio apply-button script lazily and renders the official button.
 * - If onOpen is provided, triggers animated navigation to the registration page.
 * - Otherwise renders a high-contrast link to /register (or an external site.applyUrl).
 */
export default function ApplyButton({ onOpen }: ApplyButtonProps) {
  const slug = site.devfolioSlug;
  const fallbackHref =
    !site.applyUrl || site.applyUrl === "#register" ? "/register" : site.applyUrl;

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

  if (onOpen) {
    return (
      <button type="button" className="calendar registerPrimary" onClick={onOpen}>
        Register now <span aria-hidden="true">&rarr;</span>
      </button>
    );
  }

  return (
    <a href={fallbackHref} className="calendar">
      Register your team <span aria-hidden="true">&rarr;</span>
    </a>
  );
}
