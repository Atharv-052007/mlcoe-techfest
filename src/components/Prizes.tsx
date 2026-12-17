"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { prizes, site } from "@/lib/site";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const formatINR = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export default function Prizes() {
  const scope = useRef<HTMLElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const counter = counterRef.current;
      if (!counter) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        counter.textContent = formatINR(site.prizePoolValue);
        return;
      }
      const state = { value: 0 };
      gsap.to(state, {
        value: site.prizePoolValue,
        duration: 2,
        ease: "power3.out",
        scrollTrigger: { trigger: scope.current, start: "top 65%", once: true },
        onUpdate: () => {
          counter.textContent = formatINR(state.value);
        },
      });
    },
    { scope },
  );

  return (
    <section id="prizes" ref={scope} className="overflow-hidden bg-ink pt-28 pb-32 text-paper sm:pt-36">
      <div className="px-5 text-center sm:px-8">
        <p data-reveal className="flex items-center justify-center gap-3 text-xs font-semibold tracking-[0.28em] text-paper/70 uppercase">
          <span className="h-0.5 w-8 bg-flame" aria-hidden="true" />
          Prize Pool
          <span className="h-0.5 w-8 bg-flame" aria-hidden="true" />
        </p>
        <p
          data-reveal
          className="mt-2 font-display text-[clamp(3.2rem,13vw,11rem)] leading-[0.85] tracking-tight"
        >
          <span ref={counterRef}>₹0</span>
          <span className="text-flame">+</span>
        </p>
        <p data-reveal className="mx-auto mt-4 max-w-[46ch] text-paper/65">
          Cash, goodies, certificates and a few surprises for the teams who survive the night.
        </p>
      </div>

      <div
        data-reveal-group
        className="mx-auto mt-16 grid w-full max-w-6xl grid-cols-1 gap-4 px-5 sm:px-8 md:grid-cols-6"
      >
        {prizes.map((prize, i) => (
          <article
            key={prize.rank}
            className={[
              "group relative flex flex-col rounded-2xl border p-7 transition duration-300 hover:-translate-y-1.5",
              i < 2 ? "md:col-span-3" : "md:col-span-2",
              prize.featured
                ? "border-flame bg-flame text-white shadow-[0_24px_60px_rgba(232,80,10,0.35)]"
                : "border-paper/15 bg-ink-soft hover:border-flame hover:shadow-[0_0_36px_rgba(232,80,10,0.25)]",
            ].join(" ")}
          >
            <span
              aria-hidden="true"
              className={`absolute top-5 right-6 font-display text-4xl ${prize.featured ? "text-white/25" : "text-flame/30"}`}
            >
              {i + 1}
            </span>
            <p className="text-xs font-bold tracking-[0.3em] uppercase opacity-80">{prize.rank}</p>
            <p className="mt-4 font-display text-[clamp(2.4rem,5vw,4rem)] leading-none">{prize.amount}</p>
            <p className={`mt-4 border-t pt-4 text-sm ${prize.featured ? "border-white/25 text-white/85" : "border-paper/15 text-paper/65"}`}>
              {prize.note}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
