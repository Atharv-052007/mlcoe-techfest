"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { site } from "@/lib/site";
import Countdown from "./Countdown";
import ApplyButton from "./ApplyButton";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const tapeItems = [
  `${site.festName} ${site.edition}`,
  site.datesLabel,
  site.durationLabel,
  site.prizePoolLabel,
  `${site.college}`,
];

function Tape({ reverse = false, className = "" }: { reverse?: boolean; className?: string }) {
  const row = (hidden: boolean) => (
    <span aria-hidden={hidden || undefined} className="flex items-center">
      {tapeItems.map((item) => (
        <span key={item} className="flex items-center whitespace-nowrap">
          <span className="px-[0.7em]">{item}</span>
          <span className="text-[0.7em] text-paper/70">✦</span>
        </span>
      ))}
    </span>
  );
  return (
    <div className={`overflow-hidden py-2.5 ${className}`}>
      <div
        className={`flex w-max font-display text-[clamp(15px,2vw,24px)] whitespace-nowrap uppercase ${reverse ? "marquee-track-reverse" : "marquee-track"}`}
      >
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

export default function Hero() {
  const scope = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      // Intro: letters rise, meta fades in.
      gsap
        .timeline({ defaults: { ease: "power4.out" } })
        .fromTo(
          ".hero-letter",
          { yPercent: 115 },
          { yPercent: 0, duration: 1.1, stagger: 0.045, delay: 0.15 },
        )
        .fromTo(
          ".hero-fade",
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.8, stagger: 0.08 },
          "-=0.6",
        );

      // Scrub: title eases back and tapes drift apart as you scroll the 200svh hero.
      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: scope.current,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
          },
        })
        .to(".hero-title", { scale: 0.92, y: -30 }, 0)
        .to(".hero-tape-a", { xPercent: -6, rotate: -4 }, 0)
        .to(".hero-tape-b", { xPercent: 6, rotate: 2.5 }, 0)
        .to(".hero-glow", { opacity: 0.35 }, 0);

      // Mouse parallax on decorative layers marked with data-depth.
      const layers = gsap.utils.toArray<HTMLElement>("[data-depth]");
      const setters = layers.map((el) => ({
        depth: Number(el.dataset.depth || 10),
        xTo: gsap.quickTo(el, "x", { duration: 0.7, ease: "power3.out" }),
        yTo: gsap.quickTo(el, "y", { duration: 0.7, ease: "power3.out" }),
      }));
      const onMove = (e: MouseEvent) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        setters.forEach((s) => {
          s.xTo(nx * s.depth);
          s.yTo(ny * s.depth);
        });
      };
      window.addEventListener("mousemove", onMove);
      return () => window.removeEventListener("mousemove", onMove);
    },
    { scope },
  );

  return (
    <section id="top" ref={scope} className="relative h-[200svh] bg-paper text-ink">
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden">
        {/* Decorative glow + rotating ring */}
        <div
          data-depth="14"
          className="hero-glow pointer-events-none absolute inset-x-0 bottom-0 h-[46svh] bg-[radial-gradient(55%_100%_at_50%_100%,rgba(232,80,10,0.4),rgba(232,80,10,0.08)_55%,transparent_80%)]"
        />
        <div
          data-depth="22"
          aria-hidden="true"
          className="animate-spin-slow pointer-events-none absolute top-1/2 left-1/2 h-[88vmin] w-[88vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-ink/15"
        />

        {/* Corner meta */}
        <div className="hero-fade relative z-10 flex items-start justify-between px-5 pt-24 text-[11px] font-semibold tracking-[0.18em] text-flame uppercase sm:px-8 sm:text-xs">
          <div>
            <span className="block">{site.datesLabel}</span>
            <span className="block">{site.timeLabel}</span>
          </div>
          <div className="text-right">
            <span className="block">
              {site.festName} {site.edition}
            </span>
            <span className="block">{site.college}</span>
          </div>
        </div>

        {/* Title + CTA */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 text-center">
          <h1
            aria-label={`${site.festName} ${site.edition}`}
            className="hero-title font-display leading-[0.82] tracking-tight uppercase select-none"
          >
            <span aria-hidden="true" className="flex justify-center overflow-hidden pb-[0.06em] text-[clamp(3.8rem,15.5vw,14rem)]">
              {site.festName.split("").map((ch, i) => (
                <span key={i} className="inline-block overflow-hidden">
                  <span className="hero-letter inline-block">{ch}</span>
                </span>
              ))}
            </span>
            <span className="mt-1 block text-[clamp(1.4rem,4vw,3rem)] text-flame">{site.edition}</span>
          </h1>

          <div className="hero-fade mt-5 flex w-full max-w-3xl items-start justify-between gap-4 text-[clamp(11px,1.4vw,15px)] font-semibold tracking-[0.14em] text-ink/70 uppercase">
            <span>24 Hours · 8 Tracks</span>
            <span className="text-right text-flame">{site.prizePoolLabel}</span>
          </div>

          <div className="hero-fade mt-7">
            <ApplyButton />
            <p className="mt-3 text-xs font-medium tracking-[0.18em] text-ink/50 uppercase">
              Registrations open · {site.registrationOpens}
            </p>
          </div>
        </div>

        {/* Crossing tapes */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[15svh] z-[5]">
          <div className="hero-tape-a -rotate-2 bg-ink text-paper shadow-xl">
            <Tape />
          </div>
          <div className="hero-tape-b mt-[-6px] rotate-[1.2deg] bg-flame text-white shadow-xl">
            <Tape reverse />
          </div>
        </div>

        {/* Bottom band: blurb + countdown / scroll cue */}
        <div className="relative z-10 grid gap-6 px-5 pb-7 sm:px-8 md:grid-cols-2 md:items-end">
          <div className="hero-fade">
            <p className="hidden max-w-[34ch] text-sm leading-relaxed text-ink/70 sm:block">{site.heroLine}</p>
            <div className="mt-4">
              <Countdown />
            </div>
          </div>
          <a
            href="#timeline"
            className="hero-fade group justify-self-start text-left md:justify-self-end md:text-right"
          >
            <span className="block text-[11px] font-semibold tracking-[0.22em] text-ink/60 uppercase">
              Enter the arena
            </span>
            <span className="mt-1 flex items-center gap-3 font-display text-3xl text-flame uppercase md:justify-end md:text-5xl">
              <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_2px] bg-left-bottom bg-no-repeat pb-1 transition-[background-size] duration-500 group-hover:bg-[length:100%_2px]">
                See the timeline
              </span>
              <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-y-1">↓</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
