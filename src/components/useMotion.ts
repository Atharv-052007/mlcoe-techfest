"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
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
      const sealEl = document.querySelector<HTMLElement>(".seal");
      const openingEl = document.querySelector<HTMLElement>(".opening");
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
        !location.hash &&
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
        ".label:first-child:is(.intro *), .facts, .actions",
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

      let sealActive = false;
      let heroProgress = 0;
      let tapeReceded = false;
      let openingVisible = true;

      const syncSealActive = () => {
        if (!sealEl) return;
        const inHeroWindow = sealActive ? heroProgress >= 0.72 : heroProgress >= 0.74;
        const nextActive = inHeroWindow && !tapeReceded && openingVisible;
        if (nextActive !== sealActive) {
          sealActive = nextActive;
          sealEl.dataset.active = nextActive ? "true" : "false";
        }
      };

      let openingObserver: IntersectionObserver | undefined;
      if (openingEl && sealEl) {
        openingObserver = new IntersectionObserver(([entry]) => {
          openingVisible = Boolean(entry?.isIntersecting);
          syncSealActive();
        });
        openingObserver.observe(openingEl);
      }

      const hero = gsap.timeline({
        scrollTrigger: {
          trigger: ".opening",
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (self) => {
            if (self.progress > 0.005 && intro.progress() < 1) intro.progress(1);
            heroProgress = self.progress;
            syncSealActive();
          },
        },
      });
      hero
        .to(motion, { progress: 1, duration: 1, ease: "none" }, 0)
        .to(".scene", { scale: 1.18, transformOrigin: "64% 26%", ease: "none", duration: 1 }, 0)
        .fromTo(
          ".intro .label, .facts, .actions",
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
          ".sealShock",
          { scale: 0.28, opacity: 0.95 },
          { scale: 1.48, opacity: 0, duration: 0.32, ease: "power2.out" },
          0.78
        )
        .fromTo(
          ".sealFlare",
          { scaleX: 0.08, scaleY: 0.55, opacity: 0 },
          { scaleX: 1.18, scaleY: 1.05, opacity: 1, duration: 0.16, ease: "power3.out" },
          0.79
        )
        .to(
          ".sealFlare",
          { scaleX: 1, scaleY: 1, opacity: 0.68, duration: 0.24, ease: "power2.out" },
          0.95
        )
        .fromTo(
          ".seal",
          { scale: 0.52, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.24, ease: "power3.out" },
          0.8
        )
        .fromTo(
          ".sigil",
          { scale: 0.68, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.32, ease: "power3.out" },
          0.8
        )
        .fromTo(
          ".sealRingOuter",
          { rotation: -85 },
          { rotation: 0, duration: 0.44, ease: "power2.out" },
          0.8
        )
        .fromTo(
          ".sealRingInner",
          { rotation: 95, scale: 0.76 },
          { rotation: 0, scale: 1, duration: 0.42, ease: "power2.out" },
          0.82
        )
        .fromTo(
          ".impactPrimary",
          { yPercent: 18, scale: 1.52, opacity: 0, skewX: -7 },
          { yPercent: 0, scale: 1, opacity: 1, skewX: -7, duration: 0.21, ease: "power3.out" },
          0.89
        )
        .fromTo(
          ".impactSecondary",
          { yPercent: 28, opacity: 0, clipPath: "inset(-18% 50% -28% 50%)" },
          {
            yPercent: 0,
            opacity: 1,
            clipPath: "inset(-18% -14% -28% -14%)",
            duration: 0.21,
            ease: "power3.out",
          },
          0.96
        )
        .fromTo(
          ".impactEyebrow",
          { yPercent: -30, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.16, ease: "power2.out" },
          1.0
        )
        .to(".seal", { scale: 1.045, duration: 0.24 }, 1.16);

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
            onUpdate: (self) => {
              const nextReceded = self.progress >= 0.96;
              if (nextReceded !== tapeReceded) {
                tapeReceded = nextReceded;
                syncSealActive();
              }
            },
            onLeave: () => {
              tapeReceded = true;
              syncSealActive();
            },
            onEnterBack: () => {
              tapeReceded = false;
              syncSealActive();
            },
            onLeaveBack: () => {
              tapeReceded = false;
              syncSealActive();
            },
          },
        })
        .to(".seal", { y: "30svh", ease: "none", immediateRender: false }, 0)
        .to(
          ".sigil",
          { rotation: 54, scale: 1.38, opacity: 0, ease: "power1.in", immediateRender: false },
          0
        )
        .to(
          ".sealFlare",
          { scaleX: 1.4, opacity: 0, ease: "power1.in", immediateRender: false },
          0
        )
        .to(
          ".impact",
          { scale: 0.8, yPercent: 12, opacity: 0, ease: "power2.in", immediateRender: false },
          0
        );

      let sparksObserver: IntersectionObserver | undefined;
      if (sparksEl) {
        const sparkZones = Array.from(
          document.querySelectorAll<HTMLElement>("#home, #tracks, #prizes")
        );
        const opaqueZones = Array.from(
          document.querySelectorAll<HTMLElement>("#timeline, #faq, #register")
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

      gsap.from("#tracks .eligibility, .lineupFilters, #tracks .feeLine", {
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
                const trophySvg = prizeSeal.querySelector<SVGSVGElement>(".trophy");
                if (!trophyCanvas || !trophySvg) return;
                trophyCtx = gsap.context(() => {
                  releaseTrophy = assembleTrophy(trophyCanvas, trophySvg);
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

      gsap.utils.toArray<HTMLElement>("#tracks h2, .faqBody, #register .calendar").forEach((node) => {
        gsap.from(node, {
          y: 15,
          duration: 0.48,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: { trigger: node, start: "top 95%", once: true },
        });
      });

      const refresh = () => {
        if (!disposed) ScrollTrigger.refresh();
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
        openingObserver?.disconnect();
        sparksObserver?.disconnect();
        trophyObserver?.disconnect();
        if (sealEl) sealEl.dataset.active = "false";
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
