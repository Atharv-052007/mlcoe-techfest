"use client";

import { useEffect } from "react";
import { launchBlades } from "./blades";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function useMotion() {
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {

      const motion = {progress:0};
      const dispose = launchBlades(document.querySelector<HTMLCanvasElement>(".blades")!, motion);
      const intro = gsap.timeline({paused:!!document.querySelector("[data-opening]")});
      const enter = () => { intro.play(); };
      window.addEventListener("akatsukhi:enter",enter);
      intro.from("h1 span", {
        yPercent: 90, rotation: 14, opacity: 0, stagger: .055,
        duration: .75, ease: "back.out(1.6)"
      });
      intro.from(".label:first-child:is(.intro *), .facts, .actions", {
        y: 32, opacity: 0, stagger: .12, duration: .65
      }, .35);
      const hero = gsap.timeline({
        scrollTrigger: { trigger: ".opening", start: "top top", end: "bottom bottom", scrub: true }
      });
      hero.to(motion, {progress:1, duration:1, ease:"none"}, 0)
        .to(".scene", {scale: 1.18, transformOrigin: "64% 26%", ease: "none", duration: 1}, 0)
        .to(".intro", {xPercent: -35, autoAlpha: 0, duration: .75}, 0)
        .to("h1 span", {xPercent: -100, yPercent: i => i%2 ? 120 : -120, rotateZ: -22, stagger: .04, duration: .48}, .05)
        
        .to(".scene", {filter:"brightness(.45) saturate(1.25)", duration:.35}, .65)
        .fromTo(".cut", {scaleX:0,opacity:1}, {scaleX:1,duration:.16}, .7)
        .to(".cut", {opacity:0,scaleY:8,duration:.1}, .86)
        .fromTo(".impact",{scale:3,opacity:0},{scale:1,opacity:1,duration:.22,ease:"power3.out"},.86)
        .to(".impact",{scale:1.08,duration:.25},1.08);

      gsap.fromTo(".impact", {yPercent:0,opacity:1}, {
        yPercent:-35, opacity:0, ease:"none", immediateRender:false,
        scrollTrigger:{trigger:".tape",start:"top 93%",end:"top 45%",scrub:true}
      });

      hero.fromTo(".sigil",{scale:.15,opacity:0},{scale:1,opacity:.72,duration:.48},.55)
        .to(".descend",{opacity:0,duration:.12},0);
      gsap.utils.toArray<HTMLElement>(".trackGrid li").forEach((card, i) => {
        gsap.from(card, {
          y: 36, rotationX: -8, transformPerspective: 800, duration: .55,
          delay: (i % 2) * .06, ease: "power3.out", clearProps: "transform",
          scrollTrigger: {trigger: card, start: "top 98%", once: true}
        });
      });
      const pool=document.querySelector<HTMLElement>("[data-pool]")!;
      const amount={value:0};
      const format=new Intl.NumberFormat("en-IN");
      gsap.to(amount,{value:Number(pool.dataset.pool),duration:1.45,ease:"power3.out",
        scrollTrigger:{trigger:pool,start:"top 92%"},
        onUpdate:()=>{pool.textContent="₹"+format.format(Math.round(amount.value))+"+";}
      });
      gsap.from("#prizes strong", {
        xPercent: 70, opacity: 0, stagger: .11, duration: .65,
        scrollTrigger: { trigger: "#prizes article", start: "top 90%", toggleActions: "play none none reverse" }
      });
      const refresh = () => ScrollTrigger.refresh();
      document.addEventListener("toggle", refresh, true);
      document.fonts.ready.then(refresh);
      return () => { window.removeEventListener("akatsukhi:enter",enter); dispose?.(); document.removeEventListener("toggle", refresh, true); };
    });
    return () => media.revert();
  }, []);
}
