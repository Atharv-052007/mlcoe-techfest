import { useEffect, useRef } from "react";
import { eventCount } from "@/lib/site";
import styles from "./Eagle.module.css";

function Wing({ far = false }) {
  return (
    <g className={far ? styles.far : styles.near}>
      <path fill={far ? "#66343b" : "#341f30"} stroke="#ffdf72" strokeWidth="1.4"
        d="M91 91 Q78 44 48 35 L4 3 Q6 17 25 32 L1 20 Q7 36 26 43 L2 37 Q12 52 32 55 L10 53 Q21 66 40 67 L21 68 Q40 84 63 84 L74 95Z"/>
      <path fill="#b88b25" d="M84 81 47 43 24 29 47 52 22 40 49 61 28 54 55 71 39 66 66 82Z"/>
      <path fill="#f6bd33" d="M85 80 68 53 38 30 63 55 55 52Z"/>
    </g>
  );
}

export default function Eagle() {
  const flight = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = flight.current;
    const tracks = document.getElementById("tracks");
    const timeline = document.getElementById("timeline");
    if (!node || !tracks || !timeline) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      node.classList.toggle(styles.fly, visible.size > 0);
      node.classList.toggle(styles.solo, visible.has(timeline));
    }, { rootMargin: "-80px 0px -100px 0px" });
    observer.observe(tracks);
    observer.observe(timeline);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.stage} ref={flight} aria-hidden="true">
      <div className={styles.ribbon}>{eventCount} events. <span>Find your event.</span></div>
      <svg viewBox="0 0 154 168" className={styles.bird}>
        <Wing far />
        <path fill="#fff0cc" d="M58 88 13 83 24 93 12 97 29 101 23 107 62 98Z"/>
        <path fill="#f6bd33" d="m76 99-11 12 11-2-2 6 12-13Z"/>
        <path fill="#422032" stroke="#f6bd33" strokeWidth="1.5" d="M36 94 Q72 77 112 81 L124 94 Q99 114 36 94Z"/>
        <path fill="#fff3d6" d="M96 82 Q122 65 138 84 L133 93 112 101 101 106 106 96 93 100 102 90 91 91Z"/>
        <path fill="#f6bd33" d="M132 83 Q154 83 147 97 L143 91 129 91Z"/>
        <path fill="#1e1326" d="m115 81 16 3-5 4Z"/>
        <Wing />
      </svg>
    </div>
  );
}
