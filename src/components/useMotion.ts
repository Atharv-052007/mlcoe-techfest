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

      if (energyCanvas) {
        void import("./energy")
          .then(({ energy: initEnergy }) => {
            if (disposed || context.isReverted) return;
            pulse = initEnergy(energyCanvas);
            if (charge.value > 0 && charge.value < 1) pulse?.set(charge.value);
          })
          .catch(() => {});
      }

      const intro = gsap.timeline({
        delay: document.querySelector("[data-opening]") && !location.hash ? 1.85 : 0,
      });
      const enter = () => {
        if (!intro.progress()) intro.restart();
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
        clearProps: "transform",
      });
      intro.from(
        ".label:first-child:is(.intro *), .facts, .actions",
        {
          y: 32,
          opacity: 0,
          stagger: 0.12,
          duration: 0.65,
        },
        0.35
      );

      const hero = gsap.timeline({
        scrollTrigger: { trigger: ".opening", start: "top top", end: "bottom bottom", scrub: true },
      });
      hero
        .to(motion, { progress: 1, duration: 1, ease: "none" }, 0)
        .to(".scene", { scale: 1.18, transformOrigin: "64% 26%", ease: "none", duration: 1 }, 0)
        .to(".intro .label, .facts, .actions", { y: 15, autoAlpha: 0, duration: 0.18 }, 0.03)
        .to(
          "h1 span",
          {
            yPercent: (i) => (i % 2 ? -110 : 95),
            xPercent: -35,
            rotation: (i) => (i % 2 ? 14 : -12),
            opacity: 0,
            stagger: { each: 0.025, from: "end" },
            duration: 0.21,
            ease: "power2.in",
          },
          0.06
        )
        .to(".intro", { autoAlpha: 0, duration: 0.14 }, 0.32)
        .to(".descend", { autoAlpha: 0, duration: 0.1 }, 0)
        .fromTo(".veil", { opacity: 0 }, { opacity: 1, duration: 0.28 }, 0.25)
        .to(".scene", { filter: "brightness(.45) saturate(1.25)", duration: 0.3 }, 0.38)
        .to(
          charge,
          { value: 1, duration: 0.98, ease: "none", onUpdate: () => pulse?.set(charge.value) },
          0
        )
        .fromTo(
          ".seal",
          { scale: 0.45, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.23, ease: "power3.out" },
          0.83
        )
        .fromTo(".sigil", { rotation: -115 }, { rotation: 0, duration: 0.44, ease: "power2.out" }, 0.83)
        .fromTo(
          ".impact span",
          { yPercent: 36, scale: 1.6, opacity: 0 },
          { yPercent: 0, scale: 1, opacity: 1, duration: 0.18, ease: "power3.out" },
          0.94
        )
        .fromTo(
          ".impact em",
          { yPercent: 50, opacity: 0, clipPath: "inset(0 50%)" },
          { yPercent: 0, opacity: 1, clipPath: "inset(0 0%)", duration: 0.2, ease: "power2.out" },
          1.01
        )
        .to(".seal", { scale: 1.035, duration: 0.23 }, 1.16);

      if (bladesCanvas) {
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
      }

      // Let the seal recede behind the festival ribbon as the sticky hero releases.
      gsap
        .timeline({
          scrollTrigger: { trigger: ".tape", start: "top bottom", end: "top 24%", scrub: true },
        })
        .to(".seal", { y: "32svh", ease: "none" }, 0)
        .to(".sigil", { rotation: 72, scale: 1.45, opacity: 0, ease: "power1.in" }, 0)
        .to(".impact", { scale: 0.78, yPercent: 12, opacity: 0, ease: "power2.in" }, 0)
        .from(".tape", { skewY: -3, transformOrigin: "left center", ease: "power2.out" }, 0);

      gsap.from("#tracks .eligibility, .lineupFilters, #tracks .feeLine", {
        y: 20,
        opacity: 0,
        stagger: 0.07,
        duration: 0.45,
        ease: "power2.out",
        scrollTrigger: { trigger: "#tracks h2", start: "top 88%", once: true },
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
        window.removeEventListener("techzest:enter", enter);
        trophyObserver?.disconnect();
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
