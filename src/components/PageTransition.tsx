"use client";

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type JSX,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { getLenisInstance } from "@/lib/scroll";
import styles from "./PageTransition.module.css";

gsap.registerPlugin(ScrollTrigger);

export type TransitionNavigateOptions = {
  label?: string;
  sublabel?: string;
};

type TransitionPhase = "idle" | "closing" | "holding" | "opening";

type PageTransitionContextValue = {
  navigate: (href: string, options?: TransitionNavigateOptions) => void;
  isTransitioning: boolean;
};

type BladeConfig = {
  index: number;
  direction: "down" | "up";
  enterDelay: number;
  exitDelay: number;
};

const BLADES: readonly BladeConfig[] = [
  { index: 0, direction: "down", enterDelay: 0, exitDelay: 0 },
  { index: 1, direction: "up", enterDelay: 45, exitDelay: 35 },
  { index: 2, direction: "down", enterDelay: 90, exitDelay: 70 },
  { index: 3, direction: "up", enterDelay: 135, exitDelay: 105 },
  { index: 4, direction: "down", enterDelay: 180, exitDelay: 140 },
];

const DEFAULT_SUBLABEL = "MLCOE TECHZEST \u00b7 12 & 13 FEB 2027";
const PUSH_DELAY_MS = 510;
const MIN_HOLD_MS = 220;
const SAFETY_FALLBACK_MS = 1300;
const REVEAL_DURATION_MS = 580;

const PageTransitionContext = createContext<PageTransitionContextValue>({
  navigate: (href: string) => {
    if (typeof window !== "undefined") {
      window.location.assign(href);
    }
  },
  isTransitioning: false,
});

function normalizePathname(href: string): string {
  const withoutHash = href.split("#")[0] ?? "";
  const withoutQuery = withoutHash.split("?")[0] ?? "";
  if (!withoutQuery) return "/";
  const trimmed = withoutQuery.replace(/\/+$/, "");
  if (!trimmed) return "/";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function extractHash(href: string): string {
  const hashIndex = href.indexOf("#");
  return hashIndex >= 0 ? href.slice(hashIndex) : "";
}

function defaultLabelForPath(path: string): string {
  if (path === "/register" || path.startsWith("/register/")) {
    return "ENTRY PASS";
  }
  return "TECHZEST '27";
}

function resetScrollToTop(hash?: string) {
  const lenis = getLenisInstance();
  window.scrollTo(0, 0);
  lenis?.scrollTo(0, { immediate: true });
  lenis?.resize();
  lenis?.start();

  if (hash && hash !== "#top") {
    const id = hash.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (target) {
      if (lenis) {
        lenis.scrollTo(target, { immediate: true });
      } else {
        target.scrollIntoView({ behavior: "auto" });
      }
    }
  }
}

function RouteWatcher({ onPathChange }: { onPathChange: (pathname: string) => void }) {
  const pathname = usePathname();

  useEffect(() => {
    onPathChange(normalizePathname(pathname));
  }, [pathname, onPathChange]);

  return null;
}

export function usePageTransition(): {
  navigate: (href: string, options?: TransitionNavigateOptions) => void;
  isTransitioning: boolean;
} {
  return useContext(PageTransitionContext);
}

export default function PageTransitionProvider({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  const router = useRouter();

  const [phase, setPhase] = useState<TransitionPhase>("idle");
  const [runId, setRunId] = useState(0);
  const [banner, setBanner] = useState<{ label: string; sublabel: string; committees?: boolean }>({
    label: "TECHZEST '27",
    sublabel: DEFAULT_SUBLABEL,
  });

  const phaseRef = useRef<TransitionPhase>("idle");
  const currentPathRef = useRef<string>("/");
  const originPathRef = useRef<string>("/");
  const targetPathRef = useRef<string | null>(null);
  const targetHashRef = useRef<string>("");
  const pushedRef = useRef(false);
  const routeArrivedRef = useRef(false);
  const holdReadyRef = useRef(false);
  const revealTriggeredRef = useRef(false);

  const pushTimerRef = useRef(0);
  const holdTimerRef = useRef(0);
  const safetyTimerRef = useRef(0);
  const revealTimerRef = useRef(0);
  const rafOneRef = useRef(0);
  const rafTwoRef = useRef(0);

  const clearScheduledWork = useCallback(() => {
    if (pushTimerRef.current) {
      window.clearTimeout(pushTimerRef.current);
      pushTimerRef.current = 0;
    }
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = 0;
    }
    if (safetyTimerRef.current) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = 0;
    }
    if (revealTimerRef.current) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = 0;
    }
    if (rafOneRef.current) {
      window.cancelAnimationFrame(rafOneRef.current);
      rafOneRef.current = 0;
    }
    if (rafTwoRef.current) {
      window.cancelAnimationFrame(rafTwoRef.current);
      rafTwoRef.current = 0;
    }
  }, []);

  const scheduleScrollRefresh = useCallback(() => {
    if (rafOneRef.current) {
      window.cancelAnimationFrame(rafOneRef.current);
    }
    rafOneRef.current = window.requestAnimationFrame(() => {
      rafOneRef.current = 0;
      getLenisInstance()?.resize();
      ScrollTrigger.refresh();
    });
  }, []);

  const beginReveal = useCallback(() => {
    if (revealTriggeredRef.current) return;
    revealTriggeredRef.current = true;

    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = 0;
    }
    if (safetyTimerRef.current) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = 0;
    }

    const hash = targetHashRef.current;
    resetScrollToTop(hash);
    scheduleScrollRefresh();

    phaseRef.current = "opening";
    setPhase("opening");

    revealTimerRef.current = window.setTimeout(() => {
      revealTimerRef.current = 0;
      phaseRef.current = "idle";
      targetPathRef.current = null;
      targetHashRef.current = "";
      pushedRef.current = false;
      routeArrivedRef.current = false;
      holdReadyRef.current = false;
      revealTriggeredRef.current = false;
      setPhase("idle");
      scheduleScrollRefresh();
    }, REVEAL_DURATION_MS);
  }, [scheduleScrollRefresh]);

  const handlePathChange = useCallback(
    (nextPath: string) => {
      const prevPath = currentPathRef.current;
      currentPathRef.current = nextPath;

      if (phaseRef.current !== "closing" && phaseRef.current !== "holding") {
        if (prevPath !== nextPath) {
          scheduleScrollRefresh();
        }
        return;
      }

      const targetPath = targetPathRef.current;
      const matchesTarget = targetPath !== null && nextPath === targetPath;
      const divergedAfterPush = pushedRef.current && nextPath !== originPathRef.current;

      if (matchesTarget || divergedAfterPush) {
        routeArrivedRef.current = true;
        if (phaseRef.current === "holding" && holdReadyRef.current) {
          if (rafTwoRef.current) {
            window.cancelAnimationFrame(rafTwoRef.current);
          }
          rafTwoRef.current = window.requestAnimationFrame(() => {
            rafTwoRef.current = 0;
            beginReveal();
          });
        }
      }
    },
    [beginReveal, scheduleScrollRefresh]
  );

  // A history traversal supersedes the delayed curtain push. Without this,
  // Back during the closing animation can send the visitor forward again.
  useEffect(() => {
    const cancel = () => {
      if (phaseRef.current === "idle") return;
      clearScheduledWork();
      phaseRef.current = "idle";
      targetPathRef.current = null;
      targetHashRef.current = "";
      pushedRef.current = routeArrivedRef.current = holdReadyRef.current = false;
      revealTriggeredRef.current = false;
      getLenisInstance()?.start();
      setPhase("idle");
    };
    window.addEventListener("popstate", cancel);
    window.addEventListener("pagehide", cancel);
    return () => {
      window.removeEventListener("popstate", cancel);
      window.removeEventListener("pagehide", cancel);
    };
  }, [clearScheduledWork]);

  // Cleanup all timers and resume Lenis on unmount
  useEffect(() => {
    return () => {
      clearScheduledWork();
      getLenisInstance()?.start();
    };
  }, [clearScheduledWork]);

  const navigate = useCallback(
    (href: string, options?: TransitionNavigateOptions) => {
      if (phaseRef.current !== "idle") return;

      const livePath =
        typeof window !== "undefined"
          ? normalizePathname(window.location.pathname)
          : currentPathRef.current;
      currentPathRef.current = livePath;

      const isHashOnly = href.startsWith("#");
      const targetPath = isHashOnly ? livePath : normalizePathname(href);
      const targetHash = extractHash(href);

      // Same-route click: smooth scroll to target or top without getting stuck
      if (targetPath === livePath) {
        const lenis = getLenisInstance();
        if (!isHashOnly && typeof window !== "undefined") {
          const currentUrl = `${window.location.pathname}${window.location.search}`;
          const targetWithoutHash = href.split("#")[0] || "/";
          if (targetWithoutHash !== currentUrl) {
            router.push(href, { scroll: false });
          }
        }
        if (targetHash && targetHash !== "#top") {
          const element = document.getElementById(targetHash.slice(1));
          if (element) {
            if (lenis) {
              lenis.scrollTo(element);
            } else {
              element.scrollIntoView({ behavior: "smooth" });
            }
            return;
          }
        }
        if (typeof window !== "undefined" && window.scrollY > 4) {
          if (lenis) {
            lenis.scrollTo(0);
          } else {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }
        return;
      }

      // Always mark intro as entered so returning to "/" never replays Opening
      if (typeof document !== "undefined") {
        document.documentElement.dataset.techzestEntered = "true";
      }

      // Reduced motion: skip curtain animation, navigate immediately, reset scroll
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        router.push(href);
        window.scrollTo(0, 0);
        const lenis = getLenisInstance();
        lenis?.scrollTo(0, { immediate: true });
        lenis?.resize();
        scheduleScrollRefresh();
        return;
      }

      clearScheduledWork();

      if (
        typeof document !== "undefined" &&
        document.activeElement instanceof HTMLElement
      ) {
        document.activeElement.blur();
      }

      originPathRef.current = livePath;
      targetPathRef.current = targetPath;
      targetHashRef.current = targetHash;
      pushedRef.current = false;
      routeArrivedRef.current = false;
      holdReadyRef.current = false;
      revealTriggeredRef.current = false;

      setBanner({
        committees: targetPath === "/committees",
        label: options?.label ?? defaultLabelForPath(targetPath),
        sublabel: options?.sublabel ?? DEFAULT_SUBLABEL,
      });
      setRunId((count) => count + 1);

      getLenisInstance()?.stop();

      phaseRef.current = "closing";
      setPhase("closing");

      pushTimerRef.current = window.setTimeout(() => {
        pushTimerRef.current = 0;

        if (typeof document !== "undefined") {
          document.documentElement.dataset.techzestEntered = "true";
        }

        phaseRef.current = "holding";
        setPhase("holding");

        pushedRef.current = true;
        router.push(href, { scroll: false });

        holdTimerRef.current = window.setTimeout(() => {
          holdTimerRef.current = 0;
          holdReadyRef.current = true;
          if (routeArrivedRef.current) {
            beginReveal();
          }
        }, MIN_HOLD_MS);

        safetyTimerRef.current = window.setTimeout(() => {
          safetyTimerRef.current = 0;
          beginReveal();
        }, SAFETY_FALLBACK_MS);
      }, PUSH_DELAY_MS);
    },
    [beginReveal, clearScheduledWork, router, scheduleScrollRefresh]
  );

  const isTransitioning = phase !== "idle";
  const stage = phase === "opening" ? "out" : "in";

  const contextValue = useMemo<PageTransitionContextValue>(
    () => ({
      navigate,
      isTransitioning,
    }),
    [navigate, isTransitioning]
  );

  return (
    <PageTransitionContext.Provider value={contextValue}>
      <Suspense fallback={null}>
        <RouteWatcher onPathChange={handlePathChange} />
      </Suspense>
      {children}
      {isTransitioning && (
        <div
          key={runId}
          className={styles.overlay}
          data-phase={phase}
          data-stage={stage}
          data-lenis-prevent=""
          aria-hidden="true"
        >
          {banner.committees ? (
            <div className={styles.teamCut}>
              {["upper", "lower"].map(side => (
                <div key={side} className={styles.half} data-side={side}>
                  <div className={styles.type}>
                    <span>{banner.sublabel} / 2027</span>
                    <b>{banner.label}</b>
                  </div>
                </div>
              ))}
              <div className={styles.streak}/>
            </div>
          ) : <>
          <div className={styles.bladeDeck}>
            {BLADES.map((blade) => {
              const bladeStyle = {
                "--enter-delay": `${blade.enterDelay}ms`,
                "--exit-delay": `${blade.exitDelay}ms`,
              } as CSSProperties;
              return (
                <div
                  key={blade.index}
                  className={`${styles.blade} ${
                    blade.direction === "down" ? styles.bladeDown : styles.bladeUp
                  }`}
                  style={bladeStyle}
                />
              );
            })}
          </div>

          <div className={styles.impactFlash} />

          <div className={styles.slashStage}>
            <div className={styles.slashAxis}>
              <div className={styles.slashBeam} />
              <div className={styles.slashEcho} />
            </div>
          </div>

          <div className={styles.stamp}>
            <div className={styles.emblem}>
              <svg className={styles.ringOuter} viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r="74"
                  fill="none"
                  stroke="rgba(239, 232, 220, 0.22)"
                  strokeWidth="1"
                />
                <path
                  d="M 80 6 A 74 74 0 0 1 154 80"
                  fill="none"
                  stroke="#f6bd33"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M 80 154 A 74 74 0 0 1 6 80"
                  fill="none"
                  stroke="#ffdf72"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <line x1="80" y1="0" x2="80" y2="10" stroke="#fff7d6" strokeWidth="2" />
                <line x1="80" y1="150" x2="80" y2="160" stroke="#fff7d6" strokeWidth="2" />
                <line x1="0" y1="80" x2="10" y2="80" stroke="#f6bd33" strokeWidth="2" />
                <line x1="150" y1="80" x2="160" y2="80" stroke="#f6bd33" strokeWidth="2" />
              </svg>

              <svg className={styles.ringInner} viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r="57"
                  fill="none"
                  stroke="rgba(105, 232, 255, 0.2)"
                  strokeWidth="1"
                  strokeDasharray="6 6"
                />
                <path
                  d="M 120.3 39.7 A 57 57 0 0 1 120.3 120.3"
                  fill="none"
                  stroke="#69e8ff"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M 39.7 120.3 A 57 57 0 0 1 39.7 39.7"
                  fill="none"
                  stroke="#69e8ff"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <polygon
                  points="80,18 142,80 80,142 18,80"
                  fill="none"
                  stroke="rgba(246, 189, 51, 0.34)"
                  strokeWidth="1"
                />
              </svg>

              <svg className={styles.crest} viewBox="0 0 48 48">
                <use href="#crest" />
              </svg>
            </div>

            <div className={styles.titleWrap}>
              <div className={styles.titleBar} />
              <div className={styles.title}>{banner.label}</div>
            </div>

            <div className={styles.sublabel}>{banner.sublabel}</div>
          </div>
          </>}
        </div>
      )}
    </PageTransitionContext.Provider>
  );
}
