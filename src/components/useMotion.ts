"use client";

import { useEffect } from "react";
import { wordmarkEffects } from "./wordmarkEffects";
import { energy } from "./energy";
import { launchBlades } from "./blades";
import { assembleTrophy } from "./assembleTrophy";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function useMotion() {
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", wordmarkEffects);
    media.add("(prefers-reduced-motion: no-preference)", () => {

      const pulse = energy(document.querySelector<HTMLCanvasElement>(".energy")!);
      const charge = {value:0};
      const motion = {progress:0};
      const dispose = launchBlades(document.querySelector<HTMLCanvasElement>(".blades")!, motion);
      const intro = gsap.timeline({delay:document.querySelector("[data-opening]") && !location.hash ? 1.85 : 0});
      const enter = () => { if (!intro.progress()) intro.restart(); };
      window.addEventListener("akatsukhi:enter",enter);
      intro.from("h1 b", {
        yPercent: 30, rotation: 4, scaleY: .55, opacity: 0, stagger: .05,
        duration: .72, ease: "back.out(1.6)", clearProps: "transform"
      });
      intro.from(".label:first-child:is(.intro *), .facts, .actions", {
        y: 32, opacity: 0, stagger: .12, duration: .65
      }, .35);
      const hero = gsap.timeline({
        scrollTrigger: { trigger: ".opening", start: "top top", end: "bottom bottom", scrub: true }
      });
      hero.to(motion, {progress:1, duration:1, ease:"none"}, 0)
        .to(".scene", {scale: 1.18, transformOrigin: "64% 26%", ease: "none", duration: 1}, 0)
        .to(".intro .label, .facts, .actions", {y:15,autoAlpha:0,duration:.18}, .03)
        .to("h1 span", {
          yPercent:i=>i%2 ? -110 : 95, xPercent:-35,
          rotation:i=>i%2 ? 14 : -12, opacity:0,
          stagger:{each:.025,from:"end"},duration:.21,ease:"power2.in"
        },.06)
        .to(".intro", {autoAlpha:0,duration:.14}, .32)
        .to(".descend",{autoAlpha:0,duration:.1},0)
        .fromTo(".veil",{opacity:0},{opacity:1,duration:.28},.25)
        .to(".scene", {filter:"brightness(.45) saturate(1.25)", duration:.3}, .38)
        .to(charge,{value:1,duration:.98,ease:"none",onUpdate:()=>pulse?.set(charge.value)},0)
        .fromTo(".seal",{scale:.45,opacity:0},{scale:1,opacity:1,duration:.23,ease:"power3.out"},.83)
        .fromTo(".sigil",{rotation:-115},{rotation:0,duration:.44,ease:"power2.out"},.83)
        .fromTo(".impact span",{yPercent:36,scale:1.6,opacity:0},{yPercent:0,scale:1,opacity:1,duration:.18,ease:"power3.out"},.94)
        .fromTo(".impact em",{yPercent:50,opacity:0,clipPath:"inset(0 50%)"},
          {yPercent:0,opacity:1,clipPath:"inset(0 0%)",duration:.2,ease:"power2.out"},1.01)
        .to(".seal",{scale:1.035,duration:.23},1.16);
      const fallback = document.querySelector(".flatBlades");
      if (fallback) hero.to(fallback,{rotation:65,scale:.45,autoAlpha:0,duration:.55},0);
      // Let the seal recede behind the festival ribbon as the sticky hero releases.
      gsap.timeline({
        scrollTrigger:{trigger:".tape",start:"top bottom",end:"top 24%",scrub:true}
      })
        .to(".seal",{y:"32svh",ease:"none"},0)
        .to(".sigil",{rotation:72,scale:1.45,opacity:0,ease:"power1.in"},0)
        .to(".impact",{scale:.78,yPercent:12,opacity:0,ease:"power2.in"},0)
        .from(".tape",{skewY:-3,transformOrigin:"left center",ease:"power2.out"},0);
      gsap.from("#tracks .eligibility, .lineupFilters, #tracks .feeLine", {
        y:20,opacity:0,stagger:.07,duration:.45,ease:"power2.out",
        scrollTrigger:{trigger:"#tracks h2",start:"top 88%",once:true}
      });
      const releaseTrophy = assembleTrophy(
        document.querySelector<HTMLCanvasElement>(".prizeSeal canvas")!,
        document.querySelector<SVGSVGElement>(".prizeSeal .trophy")!
      );
      gsap.utils.toArray<HTMLElement>("#tracks h2, .faqBody, #register .calendar").forEach(node => {
        gsap.from(node, {
          y: 15, duration: .48, ease: "power2.out", clearProps: "transform",
          scrollTrigger: {trigger:node, start:"top 95%", once:true}
        });
      });
      const refresh = () => ScrollTrigger.refresh();
      document.addEventListener("toggle", refresh, true);
      document.fonts.ready.then(refresh);
      return () => {
        window.removeEventListener("akatsukhi:enter",enter);
        pulse?.dispose();
        dispose?.();
        releaseTrophy?.();
        document.removeEventListener("toggle", refresh, true);
      };
    });
    return () => media.revert();
  }, []);
}
