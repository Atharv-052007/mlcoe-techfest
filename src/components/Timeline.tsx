"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { milestones } from "@/lib/site";
import { getLenisInstance } from "@/lib/scroll";
import { cityModels } from "./cityModels";
import type { createCity } from "./city";
import Sakura from "./Sakura";

export default function Timeline() {
  const area = useRef<HTMLElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const section = area.current;
    const canvas = view.current;
    if (!section || !canvas) return;
    const query = matchMedia("(prefers-reduced-motion: no-preference)");
    let city: ReturnType<typeof createCity>;
    let models: ReturnType<typeof cityModels> | undefined;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    function preload() {
      if (!connection?.saveData && !loading && !ready) void models?.preload();
    }
    let ready = false;
    let loading = false;
    let cancelled = false;
    let setupVersion = 0;
    const touch = matchMedia("(pointer: coarse)");
    let lastProgress = -1;
    let filtered = 0;
    let lastFrame = 0;
    let lastCut = "";
    let lastSeal = "";
    const nav = section.querySelector<HTMLElement>(".cityNav");
    const clouds = section.querySelector<SVGElement>(".avenueClouds");
    let lastPhase = "";
    let lastAscent = "";
    let lastNight = "";
    let lastTravel = "";
    let sectionTop = 0;
    let scrollRange = 1;
    let pendingFrame = 0;

    const sectionEl = section;
    const canvasEl = canvas;

    function smooth(v: number) {
      const x = Math.max(0, Math.min(1, v));
      return x * x * (3 - 2 * x);
    }

    function measure() {
      const rect = sectionEl.getBoundingClientRect();
      sectionTop = rect.top + window.scrollY;
      scrollRange = Math.max(1, rect.height - canvasEl.clientHeight);
    }

    function update(now = performance.now()) {
      pendingFrame = 0;
      if (!ready) return;
      const target = Math.max(0, Math.min(1, (window.scrollY - sectionTop) / scrollRange));
      let p = target;
      // Touch samples can arrive less often than WebGL frames. Smooth the
      // shared playhead, leaving native scroll and large navigation jumps alone.
      const gap = Math.abs(target - lastProgress);
      if (city && touch.matches && lastProgress >= 0 && gap < 0.15 && gap * scrollRange > 0.1) {
        const dt = Math.min(40, Math.max(0, now - lastFrame));
        const alpha = 1 - Math.exp(-dt / 32);
        filtered += (target - filtered) * alpha;
        p = lastProgress + (filtered - lastProgress) * alpha;
        scheduleUpdate();
      } else {
        filtered = target;
      }
      lastFrame = now;
      if (p === lastProgress) return;
      lastProgress = p;
      // Start on the first scroll pixel. Give the banners more time than the climb.
      const journey = p <= .69 ? p * .66 / .69 : .66 + (p-.69)*.34/.21;
      const travel = Math.min(1, journey * 167 / 92);
      const ascent = smooth((p - .69) / .28);
      const nightBlend = smooth((p - 0.32) / 0.36);
      if (city) {
        city.move(travel, ascent, journey);
        city.setNight(nightBlend);
      } else {
        const nextTravel = String(Math.round(travel * 1000) / 1000);
        if (nextTravel !== lastTravel) {
          lastTravel = nextTravel;
          sectionEl.style.setProperty("--travel", nextTravel);
        }
        const nextNight = `${Math.round(nightBlend * -186 * 10) / 10}deg`;
        if (nextNight !== lastNight) {
          lastNight = nextNight;
          sectionEl.style.setProperty("--night", nextNight);
        }
      }
      const nextActive = Math.round(p * (milestones.length - 1));
      if (nextActive !== activeRef.current) {
        activeRef.current = nextActive;
        setActive(nextActive);
      }
      const wipe = smooth(p / .035);
      const reveal = smooth((p - .978) / .022);
      const nextCut = String(Math.round((wipe - reveal) * 1000) / 1000);
      if (nextCut !== lastCut) {
        lastCut = nextCut;
        sectionEl.style.setProperty("--cut", nextCut);
      }
      const sealRaw = smooth((p - 0.43) / 0.06) - smooth((p - 0.51) / 0.06);
      const nextSeal = String(Math.round(sealRaw * 1000) / 1000);
      if (nextSeal !== lastSeal) {
        lastSeal = nextSeal;
        sectionEl.toggleAttribute("data-gate-open", nextSeal !== "0");
        sectionEl.style.setProperty("--seal", nextSeal);
      }
      // Keep per-frame changes local to the two moving elements.
      nav?.style.setProperty("--progress", p.toFixed(4));
      if (clouds && city) clouds.style.transform = `translateX(${(p * 4).toFixed(3)}%)`;
      const phase = nightBlend.toFixed(3);
      if (phase !== lastPhase) {
        lastPhase = phase;
        sectionEl.style.setProperty("--gate-phase", phase);
      }
      const height = ascent.toFixed(3);
      if (height !== lastAscent) {
        lastAscent = height;
        sectionEl.style.setProperty("--ascent", height);
      }
    }

    function scheduleUpdate() {
      if (!ready || pendingFrame) return;
      pendingFrame = requestAnimationFrame(update);
    }

    function remeasure() {
      if (!query.matches) return;
      measure();
      lastProgress = -1;
      if (ready) scheduleUpdate();
    }

    // Reserve the sticky section immediately, and load/build WebGL geometry only on approach.
    const approachObserver = new IntersectionObserver(
      async ([entry]) => {
        if (!query.matches || !entry?.isIntersecting || ready || loading || !models) return;
        loading = true;
        approachObserver.disconnect();
        const version = setupVersion;
        try {
          const { createCity } = await import("./city");
          if (cancelled || version !== setupVersion || !query.matches) return;
          city = createCity(canvasEl, models);
        } catch {
          if (cancelled || version !== setupVersion || !query.matches) return;
          city = undefined;
        }
        loading = false;
        measure();
        ready = true;
        lastProgress = -1;
        sectionEl.classList.toggle("flatFlight", !city);
        update();
      },
      { rootMargin: `${Math.ceil(window.innerHeight * 2)}px 0px` }
    );

    function setup() {
      setupVersion++;
      approachObserver.disconnect();
      if (pendingFrame) {
        cancelAnimationFrame(pendingFrame);
        pendingFrame = 0;
      }
      window.removeEventListener("load", preload);
      models?.dispose();
      models = undefined;
      city?.dispose();
      city = undefined;
      ready = false;
      loading = false;
      sectionEl.classList.remove("flatFlight");
      lastProgress = -1;
      lastCut = "0";
      lastSeal = "0";
      lastPhase = lastAscent = "";
      lastNight = "";
      lastTravel = "";
      sectionEl.style.setProperty("--cut", "0");
      sectionEl.style.setProperty("--seal", "0");
      sectionEl.removeAttribute("data-gate-open");
      sectionEl.style.removeProperty("--gate-phase");
      sectionEl.style.removeProperty("--ascent");
      nav?.style.removeProperty("--progress");
      clouds?.style.removeProperty("transform");
      sectionEl.style.removeProperty("--night");
      sectionEl.style.removeProperty("--travel");
      sectionEl.classList.toggle("immersive", query.matches);
      if (query.matches) {
        models = cityModels();
        if (document.readyState === "complete") preload();
        else window.addEventListener("load", preload, { once: true });
        measure();
        approachObserver.observe(sectionEl);
      }
    }

    setup();
    // Observe the pinned surface so toolbar-only resizes need no remeasurement.
    const size = new ResizeObserver(remeasure);
    size.observe(section);
    size.observe(canvas);
    if (section.parentElement) size.observe(section.parentElement);
    query.addEventListener("change", setup);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    ScrollTrigger.addEventListener("refresh", remeasure);

    return () => {
      cancelled = true;
      setupVersion++;
      if (pendingFrame) {
        cancelAnimationFrame(pendingFrame);
        pendingFrame = 0;
      }
      approachObserver.disconnect();
      size.disconnect();
      query.removeEventListener("change", setup);
      window.removeEventListener("scroll", scheduleUpdate);
      ScrollTrigger.removeEventListener("refresh", remeasure);
      window.removeEventListener("load", preload);
      models?.dispose();
      models = undefined;
      city?.dispose();
      city = undefined;
      section.classList.remove("immersive", "flatFlight");
    };
  }, []);

  function jump(i: number) {
    const section = area.current;
    const canvas = view.current;
    if (!section || !canvas) return;
    const rect = section.getBoundingClientRect();
    const top = window.scrollY + rect.top + (rect.height - canvas.clientHeight) * i / (milestones.length - 1);
    const lenis = getLenisInstance();
    if (lenis) lenis.scrollTo(top, { duration: 1.15 });
    else window.scrollTo({ top, behavior: "smooth" });
  }

  return <section id="timeline" ref={area} data-day={active + 1} aria-labelledby="timeline-title">
    <div className="flight">
      <div className="streetSky" aria-hidden="true">
        <svg className="avenueClouds" viewBox="0 0 1000 400" preserveAspectRatio="none">
          <g fill="currentColor">
            <path d="M-50 80 Q10 78 41 67 Q66 51 93 60 Q125 24 164 45 Q187 48 196 64 Q232 57 256 74 L348 83 Q154 92 -50 80Z"/>
            <path d="M565 130 L637 123 Q661 108 682 115 Q714 88 746 107 Q773 102 790 119 L867 127 Q729 137 565 130Z"/>
            <path d="M790 47 L885 39 Q908 24 946 30 Q987 4 1030 19 V49Z"/>
            <path opacity=".6" d="M125 101 L272 94 405 99 243 104Z M438 141 L625 135 709 140Z M35 162 Q91 159 109 152 Q144 136 180 151 L290 160Z"/>
          </g>
          <path fill="#ffcfb6" opacity=".42" d="M40 81 Q126 78 162 69 L191 74 237 71 319 82Z M647 130 L738 119 770 125 839 128Z"/>
        </svg>
      </div>
      <canvas ref={view} aria-hidden="true"/>
      <div className="gatePulse" aria-hidden="true">
        <Sakura portal/>
        <svg className="gateBurst" viewBox="-100 -100 200 200" fill="currentColor">
          {Array.from({length: 12}, (_, i) => (
            <g key={i} transform={`rotate(${i * 30})`}>
              <path opacity=".65" d="M85 0 182 -1 221 0 182 1Z M102 9 161 13 161 15Z M92 29 190 58 190 61Z"/>
              <path fill="#fff6df" d="M82 16 89 15 97 19 89 18Z M126 32 128 29 130 33 128 36Z"/>
              <path d="M56 0 54 2 50 0 54 -2Z"/>
            </g>
          ))}
          <g className="gateArcs" fill="none" stroke="currentColor">
            <circle r="49" strokeWidth="2" strokeDasharray="38 5 3 5 3 23"/>
            <circle r="46" strokeWidth=".6" strokeDasharray="8 4 41 19.26"/>
          </g>
        </svg>
      </div>
      <svg className="gateCrest" viewBox="0 0 48 48" aria-hidden="true"><use href="#crest"/></svg>
      <div className="cityTitle">
        <div className="label">02 / MLCOE TechZest 2027</div>
        <h2 id="timeline-title">Timeline</h2>
      </div>
      <ol id="schedule">
        {milestones.map((m,i)=><li key={m.title} className={i===active?"current":""}>
          <small>{m.date}</small><h3>{m.title}</h3><p>{m.desc}</p>
        </li>)}
      </ol>
      <div className="cityNav" role="group" aria-label="Jump to festival day">
        {milestones.map((m,i)=><button key={m.title} type="button" aria-label={`Day ${i+1}: ${m.title}`} aria-current={active===i?"step":undefined} onClick={()=>jump(i)}>Day {i+1}</button>)}
      </div>
    </div>
  </section>;
}
