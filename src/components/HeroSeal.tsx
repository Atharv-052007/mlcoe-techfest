"use client";

import { useEffect, useRef } from "react";
import { competitionCount, site } from "@/lib/site";
import styles from "./HeroSeal.module.css";

const CARDINAL_STARS = [
  { key: "n", x: 200, y: 7 },
  { key: "e", x: 393, y: 200 },
  { key: "s", x: 200, y: 393 },
  { key: "w", x: 7, y: 200 },
] as const;

const STAR_PATH =
  "M 0 -8.5 L 2.1 -2.1 L 8.5 0 L 2.1 2.1 L 0 8.5 L -2.1 2.1 L -8.5 0 L -2.1 -2.1 Z";

const GOLD_BLADE_PATH =
  "M 223.52 8.44 A 180.85 180.85 0 0 1 391.56 176.48 A 206.95 206.95 0 0 0 223.52 8.44 Z";

const CYAN_BLADE_PATH =
  "M 176.48 391.56 A 180.85 180.85 0 0 1 8.44 223.52 A 206.95 206.95 0 0 0 176.48 391.56 Z";

const INNER_ARCS = [
  { key: "ne", d: "M 230.53 42.94 A 160 160 0 0 1 357.06 169.47", color: "#f6bd33", coreOpacity: 0.78 },
  { key: "se", d: "M 357.06 230.53 A 160 160 0 0 1 230.53 357.06", color: "#69e8ff", coreOpacity: 0.76 },
  { key: "sw", d: "M 169.47 357.06 A 160 160 0 0 1 42.94 230.53", color: "#f6bd33", coreOpacity: 0.78 },
  { key: "nw", d: "M 42.94 169.47 A 160 160 0 0 1 169.47 42.94", color: "#69e8ff", coreOpacity: 0.76 },
] as const;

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
    let pointerListening = false;
    let hasTilt = false;
    let targetX = 0;
    let targetY = 0;

    const resetTilt = () => {
      if (!hasTilt) return;
      hasTilt = false;
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
      el.style.setProperty("--sx", "0px");
      el.style.setProperty("--sy", "0px");
    };

    const isSealActive = () => isVisible && el.dataset.active === "true" && !document.hidden;

    const applyTilt = () => {
      rafId = 0;
      if (!isSealActive()) {
        resetTilt();
        return;
      }
      const rx = (-targetY * 6.5).toFixed(2);
      const ry = (targetX * 7).toFixed(2);
      const sx = (targetX * 52).toFixed(1);
      const sy = (targetY * 52).toFixed(1);
      hasTilt = true;
      el.style.setProperty("--rx", `${rx}deg`);
      el.style.setProperty("--ry", `${ry}deg`);
      el.style.setProperty("--sx", `${sx}px`);
      el.style.setProperty("--sy", `${sy}px`);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !isSealActive()) return;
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

    const syncPointerListener = () => {
      const shouldListen = isSealActive();
      if (shouldListen === pointerListening) return;
      pointerListening = shouldListen;
      if (shouldListen) {
        window.addEventListener("pointermove", onPointerMove, { passive: true });
      } else {
        window.removeEventListener("pointermove", onPointerMove);
        onPointerReset();
      }
    };

    const onVisibilityChange = () => {
      syncPointerListener();
    };

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = Boolean(entry?.isIntersecting);
      syncPointerListener();
    });
    observer.observe(el);

    const activeObserver = new MutationObserver(() => {
      syncPointerListener();
    });
    activeObserver.observe(el, { attributes: true, attributeFilter: ["data-active"] });

    document.documentElement.addEventListener("pointerleave", onPointerReset);
    window.addEventListener("blur", onPointerReset);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      observer.disconnect();
      activeObserver.disconnect();
      if (pointerListening) {
        window.removeEventListener("pointermove", onPointerMove);
        pointerListening = false;
      }
      document.documentElement.removeEventListener("pointerleave", onPointerReset);
      window.removeEventListener("blur", onPointerReset);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resetTilt();
    };
  }, []);

  return (
    <div ref={sealRef} className={`seal ${styles.seal}`} data-active="false" aria-hidden="true">
      <div className={`sealShock ${styles.shock}`} />

      <div className={styles.core}>
        <div className={`sigil ${styles.sigil}`}>
          <div className={styles.aura} />
          <div className={styles.corona} />

          <svg className={`sealRingOuter ${styles.ringOuter}`} viewBox="0 0 400 400">
            <defs>
              <linearGradient id="goldBlade" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f6bd33" stopOpacity="0.18" />
                <stop offset="26%" stopColor="#f6bd33" stopOpacity="0.92" />
                <stop offset="50%" stopColor="#fff8d6" stopOpacity="1" />
                <stop offset="74%" stopColor="#f6bd33" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#f6bd33" stopOpacity="0.18" />
              </linearGradient>
              <linearGradient id="cyanBlade" x1="100%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#69e8ff" stopOpacity="0.18" />
                <stop offset="26%" stopColor="#69e8ff" stopOpacity="0.92" />
                <stop offset="50%" stopColor="#e8fbff" stopOpacity="1" />
                <stop offset="74%" stopColor="#69e8ff" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#69e8ff" stopOpacity="0.18" />
              </linearGradient>
              <radialGradient id="starHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fff4c4" stopOpacity="0.72" />
                <stop offset="42%" stopColor="#f6bd33" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#f6bd33" stopOpacity="0" />
              </radialGradient>
            </defs>

            <circle
              cx="200"
              cy="200"
              r="193"
              fill="none"
              stroke="rgba(239, 232, 220, 0.22)"
              strokeWidth="1"
            />
            <circle
              cx="200"
              cy="200"
              r="183"
              fill="none"
              stroke="rgba(246, 189, 51, 0.18)"
              strokeWidth="1"
            />

            <path
              d={GOLD_BLADE_PATH}
              fill="none"
              stroke="url(#goldBlade)"
              strokeWidth="11"
              strokeLinejoin="round"
              opacity="0.18"
            />
            <path
              d={GOLD_BLADE_PATH}
              fill="none"
              stroke="url(#goldBlade)"
              strokeWidth="4.5"
              strokeLinejoin="round"
              opacity="0.38"
            />
            <path d={GOLD_BLADE_PATH} fill="url(#goldBlade)" />

            <path
              d={CYAN_BLADE_PATH}
              fill="none"
              stroke="url(#cyanBlade)"
              strokeWidth="11"
              strokeLinejoin="round"
              opacity="0.18"
            />
            <path
              d={CYAN_BLADE_PATH}
              fill="none"
              stroke="url(#cyanBlade)"
              strokeWidth="4.5"
              strokeLinejoin="round"
              opacity="0.38"
            />
            <path d={CYAN_BLADE_PATH} fill="url(#cyanBlade)" />

            {CARDINAL_STARS.map(({ key, x, y }) => (
              <g key={key}>
                <circle cx={x} cy={y} r="13" fill="url(#starHalo)" />
                <path d={STAR_PATH} transform={`translate(${x} ${y})`} fill="#fff6dc" />
              </g>
            ))}
          </svg>

          <svg className={`sealRingInner ${styles.ringInner}`} viewBox="0 0 400 400">
            <defs>
              <radialGradient id="crestHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f6bd33" stopOpacity="0.16" />
                <stop offset="52%" stopColor="#f6bd33" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#f6bd33" stopOpacity="0" />
              </radialGradient>
            </defs>

            {INNER_ARCS.map(({ key, d, color, coreOpacity }) => (
              <g key={key}>
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth="9.5"
                  strokeLinecap="round"
                  opacity="0.14"
                />
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.28"
                />
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity={coreOpacity}
                />
              </g>
            ))}

            <polygon
              points="200,46 354,200 200,354 46,200"
              fill="none"
              stroke="rgba(246, 189, 51, 0.24)"
              strokeWidth="1.2"
            />

            <circle cx="200" cy="200" r="98" fill="url(#crestHalo)" />
            <use
              href="#crest"
              x="105"
              y="105"
              width="190"
              height="190"
              className={styles.crestHalo}
            />
            <use
              href="#crest"
              x="108"
              y="108"
              width="184"
              height="184"
              className={styles.crest}
            />
          </svg>
        </div>

        <div className={`sealFlare ${styles.flare}`} />

        <div className={`impact ${styles.impact}`}>
          <div className={`impactEyebrow ${styles.eyebrow}`}>
            MLCOE {site.festName} &middot; {site.edition}
          </div>

          <div className={`impactPrimary ${styles.primary}`}>
            <span className={styles.bigNum}>2</span>
            <span className={styles.bigWordWrap}>
              <span className={styles.bigWord}>DAYS</span>
            </span>
          </div>

          <div className={`impactSecondary ${styles.secondary}`}>
            <div className={styles.secondaryShell}>
              <span className={styles.compBadge}>
                <span className={styles.compNum}>{competitionCount}</span>
              </span>
              <em className={styles.compWord}>COMPETITIONS</em>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
