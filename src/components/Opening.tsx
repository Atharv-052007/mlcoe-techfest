"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getLenisInstance } from "@/lib/scroll";
import { site } from "@/lib/site";
import styles from "./Opening.module.css";

const visitKey = "techzest:opened:" + site.edition;
// Run before the first paint so returning visitors never see a flash of the loader.
const checkVisit = `try {
  if (location.hash || localStorage.getItem("${visitKey}")) document.currentScript.parentElement.hidden = true;
} catch {}`;

export function skipLinkedIntro() {
  return Boolean(window.location.hash);
}

async function loadPage(signal: AbortSignal) {
  const loaded = document.readyState === "complete" ? Promise.resolve() :
    new Promise<void>(resolve => window.addEventListener("load", () => resolve(), { once: true, signal }));
  const artwork = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="image"][media]'))
    .filter(link => matchMedia(link.media).matches && link.href)
    .map(link => {
      const image = new Image();
      image.src = link.href;
      return image.decode();
    });
  const images = Array.from(document.images, image => {
    image.loading = "eager";
    return image.decode();
  });
  const effects = matchMedia("(prefers-reduced-motion: reduce)").matches ? [] :
    [import("./energy"), import("./blades"), import("./assembleTrophy")];
  const results = await Promise.allSettled([loaded, ...images, ...artwork, ...effects]);
  await document.fonts.ready;
  return results.some(result => result.status === "rejected");
}

export default function Opening({ sceneReady }: { sceneReady: boolean }) {
  const [done, setDone] = useState(() =>
    typeof document !== "undefined" && document.documentElement.dataset.techzestEntered === "true"
  );
  const [failed, setFailed] = useState(false);
  const [pageReady, setPageReady] = useState(false);
  const [slow, setSlow] = useState(false);
  const entered = useRef(false);
  const ready = pageReady && sceneReady && !failed;

  const dispatchEnter = useCallback(() => {
    if (entered.current) return;
    entered.current = true;
    document.documentElement.dataset.techzestEntered = "true";
    window.dispatchEvent(new Event("techzest:enter"));
  }, []);

  const finish = useCallback(() => {
    getLenisInstance()?.start();
    dispatchEnter();
    setDone(true);
  }, [dispatchEnter]);

  useEffect(() => {
    if (done) return;
    const container = document.querySelector<HTMLElement>("[data-opening]");
    if (container?.hidden || skipLinkedIntro() || document.documentElement.dataset.techzestEntered === "true") {
      const frame = requestAnimationFrame(finish);
      return () => cancelAnimationFrame(frame);
    }
    const background = document.querySelectorAll<HTMLElement>("[data-opening] ~ :is(main,header,footer):not([inert])");
    background.forEach(node => { node.inert = true; });
    const controller = new AbortController();
    const { signal } = controller;
    const frame = requestAnimationFrame(() => getLenisInstance()?.stop());
    const slowTimer = window.setTimeout(() => setSlow(true), 10000);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKeyDown, { signal });
    void loadPage(signal).then(hasErrors => {
      if (signal.aborted) return;
      setFailed(hasErrors);
      setPageReady(true);
    });
    return () => {
      background.forEach(node => { node.inert = false; });
      controller.abort();
      cancelAnimationFrame(frame);
      window.clearTimeout(slowTimer);
      getLenisInstance()?.start();
    };
  }, [done, finish]);

  useEffect(() => {
    if (!ready || done) return;
    try { localStorage.setItem(visitKey, "1"); } catch { /* Storage may be disabled. */ }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Keep a fallback for browsers that suppress the animationend event.
    const timer = window.setTimeout(finish, reduced ? 0 : 2400);
    return () => window.clearTimeout(timer);
  }, [ready, done, finish]);

  function continueEarly() {
    // Only suppress broken images when the visitor explicitly accepts partial content.
    for (const image of document.images) {
      if (image.complete && !image.naturalWidth) image.style.visibility = "hidden";
    }
    finish();
  }

  if (done) return null;
  return (
    <div
      className={styles.opening}
      data-opening=""
      data-ready={ready}
      data-lenis-prevent=""
      suppressHydrationWarning
      onAnimationEnd={event => {
        if (ready && event.target === event.currentTarget) finish();
      }}
    >
      <script dangerouslySetInnerHTML={{ __html: checkVisit }} />
      {ready ? <>
        <div className={styles.panel} aria-hidden="true">
          <div className={styles.portrait} />
        </div>
        <div className={styles.title}>
          <div>{site.festName}</div>
          <span>{site.college} &nbsp; / &nbsp; {site.datesLabel}</span>
        </div>
        <button type="button" onClick={finish}>Skip intro</button>
        <div className={styles.cue} onAnimationEnd={dispatchEnter} />
      </> : <>
        <div className={styles.loading} role="status">
          <strong>{site.festName}</strong>
          <span>{failed ? "Some resources couldn’t load." : slow ? "Still loading. You can continue now." : pageReady ? "Preparing the city…" : "Loading the festival…"}</span>
        </div>
        {(slow || failed) && <div className={styles.actions}>
          {failed && <button type="button" onClick={() => location.reload()}>Retry</button>}
          <button type="button" onClick={continueEarly}>Continue now</button>
        </div>}
      </>}
    </div>
  );
}
