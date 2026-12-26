"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { skipLinkedIntro } from "./Opening";
import { wordmarkEffects } from "./wordmarkEffects";
import type { energy } from "./energy";

gsap.registerPlugin(ScrollTrigger);

export function useMotion() {
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", wordmarkEffects);
    media.add("(prefers-reduced-motion: no-preference)", (context) => {
      let disposed = false;
      let pulse: ReturnType<typeof energy>;
      let disposeBlades: (() => void) | undefined;
      let releaseTrophy: (() => void) | undefined;
      let trophyCtx: gsap.Context | undefined;
      const charge = { value: 0 };
      const motion = { progress: 0 };

      const energyCanvas = document.querySelector<HTMLCanvasElement>(".energy");
      const bladesCanvas = document.querySelector<HTMLCanvasElement>(".blades");
      const sparksEl = document.querySelector<HTMLElement>(".sparks");

      if (energyCanvas) {
        void import("./energy")
          .then(({ energy: initEnergy }) => {
            if (disposed || context.isReverted) return;
            pulse = initEnergy(energyCanvas);
            if (charge.value > 0 && charge.value < 1) pulse?.set(charge.value);
          })
          .catch(() => {});
      }

      const waitingForOpening =
        Boolean(document.querySelector("[data-opening]")) &&
        document.documentElement.dataset.techzestEntered !== "true" &&
        !skipLinkedIntro() &&
        window.scrollY <= 8;

      let bladesStarted = false;
      let bladesTimer = 0;

      const startBlades = () => {
        if (bladesStarted || disposed || context.isReverted || !bladesCanvas) return;
        bladesStarted = true;
        if (bladesTimer) {
          window.clearTimeout(bladesTimer);
          bladesTimer = 0;
        }
        void import("./blades")
          .then(({ launchBlades }) => {
            if (disposed || context.isReverted) return;
            disposeBlades = launchBlades(bladesCanvas, motion);
            const fallback = document.querySelector(".flatBlades");
            if (fallback) {
              context.add(() => {
                hero.to(fallback, { rotation: 65, scale: 0.45, autoAlpha: 0, duration: 0.55 }, 0);
                hero.progress(hero.progress());
              });
            }
          })
          .catch(() => {});
      };

      const intro = gsap.timeline({
        delay: waitingForOpening ? 1.85 : 0,
      });
      const enter = () => {
        if (!intro.progress() && window.scrollY <= 8) intro.restart();
        startBlades();
      };
      window.addEventListener("techzest:enter", enter);
      intro.from("h1 b", {
        yPercent: 30,
        rotation: 4,
        scaleY: 0.55,
        opacity: 0,
        stagger: 0.05,
        duration: 0.72,
        ease: "back.out(1.6)",
        clearProps: "opacity,transform",
      });
      intro.from(
        ".facts",
        {
          y: 32,
          opacity: 0,
          stagger: 0.12,
          duration: 0.65,
          clearProps: "opacity,transform",
        },
        0.35
      );
      if (window.scrollY > 8) intro.progress(1);

      const opening = document.querySelector<HTMLElement>(".opening");
      const home = document.getElementById("home");
      const hero = gsap.timeline({
        scrollTrigger: {
          trigger: ".opening",
          start: "top top",
          // Match the sticky release even when the address bar is showing.
          end: () => opening && home && matchMedia("(pointer: coarse)").matches
            ? "+=" + (opening.offsetHeight - home.offsetHeight)
            : "bottom bottom",
          scrub: true,
          onUpdate: (self) => {
            if (self.progress > 0.005 && intro.progress() < 1) intro.progress(1);
          },
        },
      });
      hero
        .to(motion, { progress: 1, duration: 1, ease: "none" }, 0)
        .to(".scene", { scale: 1.18, transformOrigin: "64% 26%", ease: "none", duration: 1 }, 0)
        .fromTo(
          ".facts",
          { y: 0, autoAlpha: 1 },
          { y: 15, autoAlpha: 0, duration: 0.18, immediateRender: false },
          0.03
        )
        .fromTo(
          "h1 span",
          { yPercent: 0, xPercent: 0, rotation: 0, opacity: 1 },
          {
            yPercent: (i) => (i % 2 ? -110 : 95),
            xPercent: -35,
            rotation: (i) => (i % 2 ? 14 : -12),
            opacity: 0,
            stagger: { each: 0.025, from: "end" },
            duration: 0.21,
            ease: "power2.in",
            immediateRender: false,
          },
          0.06
        )
        .fromTo(".intro", { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.14, immediateRender: false }, 0.32)
        .fromTo(".descend", { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.1, immediateRender: false }, 0)
        .fromTo(".veil", { opacity: 0 }, { opacity: 1, duration: 0.32 }, 0.25)
        .to(
          charge,
          { value: 1, duration: 0.98, ease: "none", onUpdate: () => pulse?.set(charge.value) },
          0
        )
        .fromTo(
          ".seal",
          { opacity: 1, clipPath: "polygon(0 110%,100% 100%,100% 100%,0 110%)" },
          { clipPath: "polygon(0 0%,100% -10%,100% 100%,0 110%)", duration: 0.21, ease: "power3.inOut" },
          0.81
        )
        // Back the sticky layer itself during compositing and toolbar changes.
        .set(".opening", { backgroundColor: "var(--ink)" }, 0.58)
        .set(".opening", { backgroundColor: "var(--paper)" }, 1.03)
        .fromTo(".impactSlash", { scaleX: 0, transformOrigin: "left center" },
          { scaleX: 1, duration: 0.17, ease: "power3.out" }, 0.94)
        .fromTo(".impactPrimary", { x: -180, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.17, ease: "power3.out" }, 0.96)
        .fromTo(".impactSecondary", { x: 180, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.17, ease: "power3.out" }, 1.01)
        .fromTo(
          ".impactEyebrow",
          { yPercent: -30, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.16, ease: "power2.out" },
          1.0
        )
        .to(".impact", { scale: 1.035, duration: 0.24 }, 1.16);

      if (bladesCanvas) {
        if (waitingForOpening) {
          bladesTimer = window.setTimeout(startBlades, 2500);
        } else {
          startBlades();
        }
      }

      // Let the seal recede behind the festival ribbon as the sticky hero releases.
      gsap
        .timeline({
          scrollTrigger: {
            trigger: ".tape",
            start: "top bottom",
            end: "top 24%",
            scrub: true,
          },
        })
        .to(
          ".impact",
          { yPercent: 24, opacity: 0, ease: "power2.in", immediateRender: false },
          0
        );

      let sparksObserver: IntersectionObserver | undefined;
      if (sparksEl) {
        const sparkZones = Array.from(
          document.querySelectorAll<HTMLElement>("#home, #tracks, #prizes")
        );
        const opaqueZones = Array.from(
          document.querySelectorAll<HTMLElement>("#timeline, #faq")
        );
        const sparkZoneSet = new Set<Element>(sparkZones);
        const opaqueZoneSet = new Set<Element>(opaqueZones);
        const visibleSparkZones = new Set<Element>();
        const dominantOpaqueZones = new Set<Element>();
        let sparksPaused = false;

        const syncSparks = () => {
          const nextPaused = visibleSparkZones.size === 0 || dominantOpaqueZones.size > 0;
          if (nextPaused === sparksPaused) return;
          sparksPaused = nextPaused;
          if (nextPaused) {
            sparksEl.dataset.paused = "true";
          } else {
            delete sparksEl.dataset.paused;
          }
        };

        sparksObserver = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const target = entry.target;
              if (sparkZoneSet.has(target)) {
                if (entry.isIntersecting) visibleSparkZones.add(target);
                else visibleSparkZones.delete(target);
              }
              if (opaqueZoneSet.has(target)) {
                const viewH = entry.rootBounds?.height || window.innerHeight || 1;
                const dominates =
                  entry.isIntersecting && entry.intersectionRect.height >= viewH * 0.92;
                if (dominates) dominantOpaqueZones.add(target);
                else dominantOpaqueZones.delete(target);
              }
            }
            syncSparks();
          },
          { threshold: [0, 0.15, 0.35, 0.6, 0.92] }
        );

        for (const node of sparkZones) sparksObserver.observe(node);
        for (const node of opaqueZones) sparksObserver.observe(node);
      }

      gsap.from("#tracks .eligibility, .lineupFilters", {
        y: 18,
        stagger: 0.07,
        duration: 0.45,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: { trigger: "#tracks h2", start: "top 96%", once: true },
      });

      let trophyLoading = false;
      const prizeSeal = document.querySelector<HTMLElement>(".prizeSeal");
      let trophyObserver: IntersectionObserver | undefined;
      if (prizeSeal) {
        trophyObserver = new IntersectionObserver(
          ([entry]) => {
            if (!entry?.isIntersecting || trophyLoading || disposed) return;
            trophyLoading = true;
            trophyObserver?.disconnect();
            void import("./assembleTrophy")
              .then(({ assembleTrophy }) => {
                if (disposed || context.isReverted) return;
                const trophyCanvas = prizeSeal.querySelector<HTMLCanvasElement>("canvas");
                const trophyImage = prizeSeal.querySelector<HTMLImageElement>(".trophy");
                if (!trophyCanvas || !trophyImage) return;
                trophyCtx = gsap.context(() => {
                  releaseTrophy = assembleTrophy(trophyCanvas, trophyImage);
                });
              })
              .catch(() => {
                trophyLoading = false;
              });
          },
          { rootMargin: "500px 0px" }
        );
        trophyObserver.observe(prizeSeal);
      }

      gsap.utils.toArray<HTMLElement>("#tracks h2, .faqBody").forEach((node) => {
        gsap.from(node, {
          y: 15,
          duration: 0.48,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: { trigger: node, start: "top 95%", once: true },
        });
      });

      const tape = document.querySelector<HTMLElement>(".tape");
      const tapeObserver = new IntersectionObserver(([entry]) => {
        tape?.toggleAttribute("data-offscreen", !entry.isIntersecting);
      });
      if (tape) tapeObserver.observe(tape);

      // Closing one FAQ while opening another emits two toggle events.
      // Batch the resulting layout measurements into one refresh.
      let refreshFrame = 0;
      const refresh = () => {
        if (disposed || refreshFrame) return;
        refreshFrame = requestAnimationFrame(() => {
          refreshFrame = 0;
          ScrollTrigger.refresh();
        });
      };
      document.addEventListener("toggle", refresh, true);
      void document.fonts.ready.then(refresh);

      return () => {
        disposed = true;
        if (bladesTimer) {
          window.clearTimeout(bladesTimer);
          bladesTimer = 0;
        }
        window.removeEventListener("techzest:enter", enter);
        cancelAnimationFrame(refreshFrame);
        tapeObserver.disconnect();
        tape?.removeAttribute("data-offscreen");
        sparksObserver?.disconnect();
        trophyObserver?.disconnect();
        if (sparksEl) delete sparksEl.dataset.paused;
        pulse?.dispose();
        pulse = undefined;
        disposeBlades?.();
        disposeBlades = undefined;
        releaseTrophy?.();
        releaseTrophy = undefined;
        trophyCtx?.revert();
        trophyCtx = undefined;
        document.removeEventListener("toggle", refresh, true);
      };
    });
    return () => media.revert();
  }, []);
}
