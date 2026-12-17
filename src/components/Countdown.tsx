"use client";

import { useEffect, useState } from "react";
import { site } from "@/lib/site";

type Parts = { days: string; hrs: string; min: string; sec: string };

function compute(): Parts {
  const diff = Math.max(0, new Date(site.countdownTarget).getTime() - Date.now());
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    days: pad(Math.floor(diff / 86_400_000)),
    hrs: pad(Math.floor(diff / 3_600_000) % 24),
    min: pad(Math.floor(diff / 60_000) % 60),
    sec: pad(Math.floor(diff / 1_000) % 60),
  };
}

const placeholder: Parts = { days: "--", hrs: "--", min: "--", sec: "--" };

export default function Countdown() {
  const [parts, setParts] = useState<Parts>(placeholder);

  useEffect(() => {
    const tick = () => setParts(compute());
    const timeout = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(id);
    };
  }, []);

  const cells: { value: string; label: string }[] = [
    { value: parts.days, label: "Days" },
    { value: parts.hrs, label: "Hrs" },
    { value: parts.min, label: "Min" },
    { value: parts.sec, label: "Sec" },
  ];

  return (
    <div role="timer" aria-label="Hackathon begins in">
      <span className="block text-[11px] font-semibold tracking-[0.22em] text-ink/60 uppercase">
        Hackathon begins in
      </span>
      <span className="mt-1.5 flex items-start gap-4 font-display text-flame">
        {cells.map((cell) => (
          <span key={cell.label} className="flex flex-col items-center">
            <span className="text-3xl leading-none tabular-nums sm:text-4xl">{cell.value}</span>
            <span className="mt-1.5 text-[10px] font-sans font-medium tracking-[0.2em] text-ink/50 uppercase">
              {cell.label}
            </span>
          </span>
        ))}
      </span>
    </div>
  );
}
