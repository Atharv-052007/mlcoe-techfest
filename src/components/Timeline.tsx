"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { events, milestones } from "@/lib/site";
import { getLenisInstance } from "@/lib/scroll";
import { cityModels } from "./cityModels";
import { encounterIndex, encounters } from "./encounters";

// Reserve a readable opening before the first sign, then follow the street.
const opening = .065;
const streetEnd = .76;
const firstStop = 8;
const streetLength = 114 - firstStop;
const stopPositions = [0, ...encounters.map(({hit}) =>
  opening + (hit - 1 - firstStop) / streetLength * (streetEnd - opening)
), 1];

// One handle for both render paths: the main-thread renderer and the
// OffscreenCanvas worker. The worker only receives these four calls.
type CityHandle = {
  move: (value: number, ascent?: number, runProgress?: number) => void;
  setNight: (value: number) => void;
  updateSize: (width: number, height: number, pixelRatio: number) => void;
  setActive: (active: boolean) => void;
  dispose: () => void;
};

export default function Timeline({ onReady }: { onReady: (ready: true) => void }) {
  const area = useRef<HTMLElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(0);
  const chapter = useRef(0);
  const [active, setActive] = useState(0);
  // Transferred canvases cannot be reclaimed. A fresh React-owned canvas
  // lets us retry WebGL on the main thread without reloading the page.
  const [rendererAttempt, setRendererAttempt] = useState(0);

  useEffect(() => {
    const section = area.current;
    const canvas = view.current;
    if (!section || !canvas) return;
    const query = matchMedia("(prefers-reduced-motion: no-preference)");
    let city: CityHandle | undefined;
    let worker: Worker | undefined;
    let workerMode = false;
    let canvasTransferred = false;
    let driverFrame = 0;
    let driverActive = false;
    let canvasVisible = false;
    let models: ReturnType<typeof cityModels> | undefined;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const useWorker = rendererAttempt === 0 && typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined" &&
      typeof createImageBitmap !== "undefined" && "transferControlToOffscreen" in HTMLCanvasElement.prototype;
    function preload() {
      // The worker owns its own download cache. Don't retain a second set of
      // GLB buffers on the main thread for the entire lifetime of the page.
      if (!useWorker && !connection?.saveData && !loading && !ready) void models?.preload();
    }
    let ready = false;
    let loading = false;
    let cancelled = false;
    let setupVersion = 0;
    const touch = matchMedia("(pointer: coarse)");
    let lastProgress = -1;
    let lastFrame = 0;
    const nav = section.querySelector<HTMLElement>(".cityNav");
    const ending = section.querySelector<HTMLElement>(".castleEnding");
    const fallback = section.querySelector<HTMLElement>(".routeFallback");
    let shown = -1;
    function showEvent(index: number) {
      if (shown === index) return;
      shown = index;
      section?.toggleAttribute("data-encounter",index >= 0);
      const event = events[index];
      if (fallback) fallback.textContent = event
        ? [event.name,event.branch,event.fee,event.team,event.duration].join(" / ") : "";
    }
    const clouds = section.querySelector<SVGElement>(".avenueClouds");
    const sky = section.querySelector<HTMLElement>(".streetSky");
    let lastPhase = "";
    let lastAscent = "";
    let lastNight = "";
    let sectionTop = 0;
    let scrollRange = 1;
    let pendingFrame = 0;

    const sectionEl = section;
    const canvasEl = canvas;
    const flight = canvas.parentElement!;

    // The worker cannot read scroll, layout or visibility, so the main thread
    // drives it: a rAF loop samples scroll and posts the playhead, a resize
    // observer posts the surface size, and intersection/visibility toggles
    // the worker loop. The main-thread fallback uses size/active directly
    // and keeps sampling scroll from its own draw loop, as before.
    function sendSize() {
      const width = flight.clientWidth, height = flight.clientHeight;
      if (width && height) city?.updateSize(width, height, window.devicePixelRatio);
    }
    function driverTick(now: number) {
      driverFrame = 0;
      if (!driverActive) return;
      update(now);
      const target = Math.max(0, Math.min(scrollRange, window.scrollY - sectionTop));
      if (driverActive && ready && Math.abs(target - lastProgress * scrollRange) > .001) {
        driverFrame = requestAnimationFrame(driverTick);
      }
    }
    function startDriver() {
      if (!workerMode || driverActive) return;
      driverActive = true;
      driverFrame = requestAnimationFrame(driverTick);
    }
    function stopDriver() {
      driverActive = false;
      if (driverFrame) {
        cancelAnimationFrame(driverFrame);
        driverFrame = 0;
      }
    }
    function syncActive() {
      const active = canvasVisible && !document.hidden;
      city?.setActive(active);
      if (active) startDriver();
      else stopDriver();
    }
    const activeObserver = new IntersectionObserver(([entry]) => {
      canvasVisible = !!entry?.isIntersecting;
      syncActive();
    });
    activeObserver.observe(canvasEl);
    const canvasSize = new ResizeObserver(sendSize);
    canvasSize.observe(flight);
    document.addEventListener("visibilitychange", syncActive);
    let watchdog = 0;
    function failWorker(version: number) {
      if (cancelled || version !== setupVersion || !workerMode) return;
      window.clearTimeout(watchdog);
      workerMode = false;
      stopDriver();
      try { worker?.terminate(); } catch { /* already gone */ }
      worker = undefined;
      city = undefined;
      loading = false;
      ready = true;
      setRendererAttempt(1);
    }

    function smooth(v: number) {
      const x = Math.max(0, Math.min(1, v));
      return x * x * (3 - 2 * x);
    }

    function measure() {
      const rect = sectionEl.getBoundingClientRect();
      sectionTop = rect.top + window.scrollY;
      scrollRange = Math.max(1, rect.height - flight.clientHeight);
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
        const dt = Math.max(0, now - lastFrame);
        p = target + (lastProgress - target) * Math.exp(-dt / 26);
        if (Math.abs(target-p)*scrollRange <= .1) p = target;
      }
      lastFrame = now;
      if (p === lastProgress) return;
      lastProgress = p;
      const route = (p-opening)/(streetEnd-opening);
      const journey = p < opening ? (firstStop-4)*p/(opening*167)
        : route <= 1 ? (firstStop-4+route*streetLength)/167
        : p < .89 ? 110/167 + (p-streetEnd)*(1-110/167)/.13
        : 1 + (p-.89)*(.168/.11);
      const cinematic = !!city && !sectionEl.classList.contains("noRunner");
      sectionEl.toggleAttribute("data-finale",cinematic && journey>.968);
      const hideEnding = !cinematic || journey<1.14;
      if (ending && ending.hidden !== hideEnding) ending.hidden = hideEnding;
      const distance = 4 + journey*167;
      const step = p < opening ? 0 : encounterIndex(distance) + 1;
      chapter.current = step;
      showEvent(step > 0 && step <= events.length ? step-1 : -1);
      const travel = Math.min(1, journey * 167 / 92);
      const ascent = smooth((p - streetEnd) / .22);
      const nightBlend = smooth((p - 0.32) / 0.36);
      if (city) {
        city.move(travel, ascent, journey);
        const phaseKey = nightBlend.toFixed(4);
        if (lastNight !== phaseKey) {
          lastNight = phaseKey;
          city.setNight(nightBlend);
        }
      }
      const nextActive = step === stopPositions.length-1 ? 1 : 0;
      if (nextActive !== activeRef.current) {
        activeRef.current = nextActive;
        setActive(nextActive);
      }
      // Keep per-frame changes local to the two moving elements.
      nav?.style.setProperty("--progress", p.toFixed(4));
      if (!city) return;
      if (clouds) clouds.style.transform = `translateX(${(p * 4 + smooth((journey-1.07)/.09)*22).toFixed(3)}%)`;
      const phase = nightBlend.toFixed(3);
      if (phase !== lastPhase) {
        lastPhase = phase;
        sky?.style.setProperty("--gate-phase", phase);
      }
      const height = ascent.toFixed(3);
      if (height !== lastAscent) {
        lastAscent = height;
        sky?.style.setProperty("--ascent", height);
      }
    }

    function scheduleUpdate() {
      // The worker only needs a fresh playhead during scrolling or touch settling.
      if (!ready) return;
      if (workerMode && driverActive && !driverFrame) driverFrame = requestAnimationFrame(driverTick);
      if (city || pendingFrame) return;
      pendingFrame = requestAnimationFrame(update);
    }

    function remeasure() {
      if (!query.matches) return;
      measure();
      lastProgress = -1;
      if (ready) scheduleUpdate();
    }

    // First visits prepare the scene behind the opening. Later visits wait for scroll.
    async function loadScene() {
      if (!query.matches || ready || loading || !models) return;
      loading = true;
      approachObserver.disconnect();
      const version = setupVersion;
      const activeModels = models;
      const reportReady = () => {
        if (!cancelled && version === setupVersion) onReady(true);
      };
      try {
        if (canvasTransferred) {
          setRendererAttempt(1);
          return;
        } else {
          const { paintSigns } = await import("./eventSigns");
          if (cancelled || version !== setupVersion || !query.matches) return;
          // Paint the signs with the real webfonts when they are ready;
          // never wait on them for long.
          try {
            await Promise.race([
              document.fonts.ready,
              new Promise(resolve => setTimeout(resolve, 1200)),
            ]);
          } catch { /* fall back to the painted fallback fonts */ }
          if (cancelled || version !== setupVersion || !query.matches) return;
          const atlas = paintSigns(4096);
          if (useWorker) {
            const bitmap = await createImageBitmap(atlas.canvas);
            if (cancelled || version !== setupVersion || !query.matches) {
              bitmap.close();
              return;
            }
            const offscreen = canvasEl.transferControlToOffscreen();
            canvasTransferred = true;
            const instance = new Worker(new URL("./city.worker.ts", import.meta.url), { type: "module" });
            worker = instance;
            workerMode = true;
            watchdog = window.setTimeout(() => failWorker(version), 12000);
            instance.onmessage = (event: MessageEvent<{ type: string; name?: string }>) => {
              if (cancelled || version !== setupVersion || worker !== instance) return;
              if (event.data.type === "assetsReady") reportReady();
              if (event.data.type === "ready") window.clearTimeout(watchdog);
              if (event.data.type === "failed" || (event.data.type === "error" && event.data.name === "street-runner")) {
                failWorker(version);
              }
            };
            instance.onerror = () => failWorker(version);
            city = {
              move: (value, ascent = 0, runProgress = value) =>
                instance.postMessage({ type: "move", value, ascent, runProgress }),
              setNight: value => instance.postMessage({ type: "night", value }),
              updateSize: (width, height, pixelRatio) =>
                instance.postMessage({ type: "size", size: { width, height, pixelRatio } }),
              setActive: active => instance.postMessage({ type: "active", active }),
              dispose: () => {
                try { instance.postMessage({ type: "dispose" }); } catch { /* already gone */ }
                instance.terminate();
                if (worker === instance) worker = undefined;
              },
            };
            instance.postMessage({
              type: "init",
              canvas: offscreen,
              mobile: activeModels.mobile,
              signs: { canvas: bitmap, tiles: atlas.tiles, width: atlas.width, size: atlas.size },
              size: {
                width: flight.clientWidth,
                height: flight.clientHeight,
                pixelRatio: window.devicePixelRatio,
              },
              active: canvasVisible && !document.hidden,
            }, [offscreen, bitmap]);
          } else {
            const { createCity } = await import("./city");
            if (cancelled || version !== setupVersion || !query.matches) return;
            const renderer = createCity(canvasEl, activeModels, update, name => {
              if (name === "street-runner") sectionEl.classList.add("noRunner");
            }, atlas);
            city = renderer;
            if (renderer) void renderer.assetsReady.then(reportReady);
          }
        }
      } catch (error) {
        if (cancelled || version !== setupVersion || !query.matches) return;
        console.warn("Timeline initialization failed", error);
        if (useWorker) {
          setRendererAttempt(1);
          return;
        }
        city = undefined;
      }
      loading = false;
      measure();
      ready = true;
      lastProgress = -1;
      sectionEl.classList.toggle("flatFlight", !city);
      if (!city) reportReady();
      sendSize();
      syncActive();
      update();
    }
    const approachObserver = new IntersectionObserver(
      ([entry]) => { if (entry?.isIntersecting) void loadScene(); },
      { rootMargin: `${Math.ceil(window.innerHeight * 2)}px 0px` }
    );

    function setup() {
      window.clearTimeout(watchdog);
      setupVersion++;
      approachObserver.disconnect();
      if (pendingFrame) {
        cancelAnimationFrame(pendingFrame);
        pendingFrame = 0;
      }
      window.removeEventListener("load", preload);
      stopDriver();
      models?.dispose();
      models = undefined;
      city?.dispose();
      city = undefined;
      workerMode = false;
      worker = undefined;
      showEvent(-1);
      ready = false;
      loading = false;
      sectionEl.classList.remove("flatFlight","noRunner");
      lastProgress = -1;
      lastPhase = lastAscent = "";
      lastNight = "";
      sectionEl.removeAttribute("data-finale");
      if (ending) ending.hidden=true;
      sky?.style.removeProperty("--gate-phase");
      sky?.style.removeProperty("--ascent");
      nav?.style.removeProperty("--progress");
      clouds?.style.removeProperty("transform");
      sectionEl.classList.toggle("immersive", query.matches);
      if (query.matches) {
        models = cityModels();
        if (document.readyState === "complete") preload();
        else window.addEventListener("load", preload, { once: true });
        measure();
        if (document.querySelector("[data-opening]:not([hidden])")) void loadScene();
        else approachObserver.observe(sectionEl);
      } else {
        onReady(true);
      }
    }

    setup();
    // Observe the pinned surface so toolbar-only resizes need no remeasurement.
    const size = new ResizeObserver(remeasure);
    size.observe(section);
    size.observe(flight);
    if (section.parentElement) size.observe(section.parentElement);
    query.addEventListener("change", setup);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    ScrollTrigger.addEventListener("refresh", remeasure);

    return () => {
      cancelled = true;
      window.clearTimeout(watchdog);
      setupVersion++;
      if (pendingFrame) {
        cancelAnimationFrame(pendingFrame);
        pendingFrame = 0;
      }
      approachObserver.disconnect();
      activeObserver.disconnect();
      canvasSize.disconnect();
      document.removeEventListener("visibilitychange", syncActive);
      size.disconnect();
      query.removeEventListener("change", setup);
      window.removeEventListener("scroll", scheduleUpdate);
      ScrollTrigger.removeEventListener("refresh", remeasure);
      window.removeEventListener("load", preload);
      stopDriver();
      models?.dispose();
      models = undefined;
      city?.dispose();
      city = undefined;
      workerMode = false;
      worker = undefined;
      section.classList.remove("immersive", "flatFlight", "noRunner");
    };
  }, [rendererAttempt, onReady]);

  function jump(i: number, showDay = false) {
    const section = area.current;
    const canvas = view.current;
    if (!section || !canvas) return;
    const rect = section.getBoundingClientRect();
    const position = stopPositions[Math.max(0, Math.min(stopPositions.length-1,i))];
    const top = window.scrollY + rect.top + (rect.height - canvas.parentElement!.clientHeight) * (showDay ? streetEnd + .01 : position);
    const lenis = getLenisInstance();
    if (lenis) lenis.scrollTo(top, { duration: .65 });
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
      <canvas key={rendererAttempt} ref={view} aria-hidden="true"/>
      <div className="routeFallback" />
      <div className="cityTitle">
        <div className="label">02 / MLCOE TechZest 2027</div>
        <h2 id="timeline-title">Timeline</h2>
      </div>
      <ol id="schedule">
        {milestones.map((m,i)=><li key={m.title} className={i===active?"current":""}>
          <small>{m.date}</small><h3>{m.title}</h3><p>{m.desc}</p>
        </li>)}
      </ol>
      <div className="castleEnding" hidden>
        <strong>TECHZEST <span>2027</span></strong>
        <p>The journey ends here. Yours begins now.</p>
      </div>
      <div className="cityNav" role="group" aria-label="Timeline navigation">
        <button type="button" aria-label="Previous timeline stop" onClick={()=>jump(chapter.current-1)} />
        {milestones.map((m,i)=><button key={m.title} type="button" aria-current={i === active ? "step" : undefined} aria-label={`Day ${i+1}: ${m.title}`} onClick={()=>jump(i===0 ? 0 : stopPositions.length-1,i===1)}>Day {i+1}</button>)}
        <button type="button" aria-label="Next timeline stop" onClick={()=>jump(chapter.current+1)} />
      </div>
    </div>
  </section>;
}
