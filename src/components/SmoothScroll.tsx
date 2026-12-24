"use client";

import { useEffect, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { setLenisInstance } from "@/lib/scroll";

gsap.registerPlugin(ScrollTrigger);

/** Lenis smooth scroll, driven by GSAP's ticker and synced to ScrollTrigger. */
export default function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Touch scrolling is native. Avoid a second scroll listener and idle ticker.
    if (window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) {
      return;
    }

    const lenis = new Lenis({
      anchors: true,
      autoRaf: false,
      lerp: 0.125,
      wheelMultiplier: 1.05,
      syncTouch: false,
    });
    setLenisInstance(lenis);

    const unsubscribeScroll = lenis.on("scroll", ScrollTrigger.update);
    const update = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    let refreshTimer = 0;
    const scheduleRefresh = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        refreshTimer = 0;
        ScrollTrigger.refresh();
      }, 120);
    };

    const listeningForLoad = document.readyState !== "complete";
    if (listeningForLoad) {
      window.addEventListener("load", scheduleRefresh, { once: true, passive: true });
    }

    return () => {
      if (listeningForLoad) {
        window.removeEventListener("load", scheduleRefresh);
      }
      window.clearTimeout(refreshTimer);
      unsubscribeScroll();
      gsap.ticker.remove(update);
      lenis.destroy();
      setLenisInstance(null);
    };
  }, []);

  return <>{children}</>;
}

