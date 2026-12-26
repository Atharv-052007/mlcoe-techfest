"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getLenisInstance } from "@/lib/scroll";
import { site } from "@/lib/site";
import styles from "./Opening.module.css";

export function skipLinkedIntro() {
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return Boolean(window.location.hash) && navigation?.type !== "reload";
}

export default function Opening() {
  const [done, setDone] = useState(
    () =>
      typeof document !== "undefined" &&
      document.documentElement.dataset.techzestEntered === "true"
  );
  const enteredRef = useRef(done);
  const timeoutRef = useRef(0);
  const frameRef = useRef(0);

  const dispatchEnter = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    document.documentElement.dataset.techzestEntered = "true";
    window.dispatchEvent(new Event("techzest:enter"));
  }, []);

  const finish = useCallback(() => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = 0;
    }
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }
    getLenisInstance()?.start();
    dispatchEnter();
    setDone(true);
  }, [dispatchEnter]);

  useEffect(() => {
    if (done) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Tab") {
        finish();
      }
    };
    if (
      document.documentElement.dataset.techzestEntered === "true" ||
      skipLinkedIntro() ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      frameRef.current = requestAnimationFrame(finish);
      return () => {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      };
    }
    getLenisInstance()?.stop();
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      getLenisInstance()?.stop();
    });
    window.addEventListener("keydown", onKeyDown);
    timeoutRef.current = window.setTimeout(finish, 2400);
    return () => {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = 0;
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      }
      window.removeEventListener("keydown", onKeyDown);
      getLenisInstance()?.start();
    };
  }, [done, finish]);

  if (done) return null;
  return (
    <div
      className={styles.opening}
      data-opening=""
      data-lenis-prevent=""
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) finish();
      }}
    >
      <div className={styles.panel} aria-hidden="true">
        <div className={styles.portrait} />
      </div>
      <div className={styles.title}>
        <div>{site.festName}</div>
        <span>{site.college} &nbsp; / &nbsp; {site.datesLabel}</span>
      </div>
      <button type="button" onClick={finish}>Skip intro</button>
      <div className={styles.cue} onAnimationEnd={dispatchEnter} />
    </div>
  );
}
