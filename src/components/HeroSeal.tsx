"use client";

import { useEffect, useRef } from "react";
import { competitionCount, site } from "@/lib/site";
import styles from "./HeroSeal.module.css";

export default function HeroSeal() {
  const sealRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sealRef.current;
    if (!el) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!motionQuery.matches || !finePointerQuery.matches) return;

    let rafId = 0;
    let isVisible = false;
    let hasTilt = false;
    let targetX = 0;
    let targetY = 0;

    const resetTilt = () => {
      if (!hasTilt) return;
      hasTilt = false;
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    };

    const applyTilt = () => {
      rafId = 0;
      if (!isVisible || document.hidden) {
        resetTilt();
        return;
      }
      const opacity = Number.parseFloat(window.getComputedStyle(el).opacity);
      if (Number.isNaN(opacity) || opacity <= 0.05) {
        resetTilt();
        return;
      }
      const rx = (-targetY * 4.5).toFixed(2);
      const ry = (targetX * 5).toFixed(2);
      hasTilt = true;
      el.style.setProperty("--rx", `${rx}deg`);
      el.style.setProperty("--ry", `${ry}deg`);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      targetX = Math.max(-1, Math.min(1, (event.clientX / vw - 0.5) * 2));
      targetY = Math.max(-1, Math.min(1, (event.clientY / vh - 0.5) * 2));
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyTilt);
      }
    };

    const onPointerReset = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      resetTilt();
    };

    const onVisibilityChange = () => {
      if (document.hidden) onPointerReset();
    };

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = Boolean(entry?.isIntersecting);
      if (!isVisible) resetTilt();
    });
    observer.observe(el);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerReset);
    window.addEventListener("blur", onPointerReset);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerReset);
      window.removeEventListener("blur", onPointerReset);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resetTilt();
    };
  }, []);

  return (
    <div ref={sealRef} className={`seal ${styles.seal}`} aria-hidden="true">
      <div className={`sealShock ${styles.shock}`} />

      <div className={styles.core}>
        <div className={`sigil ${styles.sigil}`}>
          <div className={styles.aura} />

          <svg className={`sealRingOuter ${styles.ringOuter}`} viewBox="0 0 400 400">
            <circle
              cx="200"
              cy="200"
              r="192"
              fill="none"
              stroke="rgba(239, 232, 220, 0.18)"
              strokeWidth="1"
            />
            <path
              className={styles.arcGold}
              d="M 246.45 13.7 A 192 192 0 0 1 386.3 153.55"
              fill="none"
              stroke="#f6bd33"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              className={styles.arcCyan}
              d="M 153.55 386.3 A 192 192 0 0 1 13.7 246.45"
              fill="none"
              stroke="#69e8ff"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx="200" cy="8" r="2.5" fill="rgba(239, 232, 220, 0.85)" />
            <circle cx="392" cy="200" r="2.5" fill="rgba(239, 232, 220, 0.85)" />
            <circle cx="200" cy="392" r="2.5" fill="rgba(239, 232, 220, 0.85)" />
            <circle cx="8" cy="200" r="2.5" fill="rgba(239, 232, 220, 0.85)" />
          </svg>

          <svg className={`sealRingInner ${styles.ringInner}`} viewBox="0 0 400 400">
            <circle
              cx="200"
              cy="200"
              r="164"
              fill="none"
              stroke="rgba(105, 232, 255, 0.28)"
              strokeWidth="1"
              strokeDasharray="4 8"
            />
            <use
              href="#crest"
              x="120"
              y="120"
              width="160"
              height="160"
              className={styles.crest}
            />
          </svg>
        </div>

        <div className={`impact ${styles.impact}`}>
          <div className={`impactEyebrow ${styles.eyebrow}`}>
            MLCOE {site.festName} &nbsp;/&nbsp; {site.edition}
          </div>

          <div className={`impactPrimary ${styles.primary}`}>
            <span className={styles.bigNum}>2</span>
            <span className={styles.bigWord}>DAYS</span>
          </div>

          <div className={`impactSecondary ${styles.secondary}`}>
            <span className={styles.compNum}>{competitionCount}</span>
            <em className={styles.compWord}>COMPETITIONS</em>
          </div>
        </div>
      </div>
    </div>
  );
}
