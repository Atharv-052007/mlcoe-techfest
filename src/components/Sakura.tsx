import { useEffect, useRef, type CSSProperties } from "react";
import styles from "./Sakura.module.css";

export default function Sakura({ portal = false }: { portal?: boolean }) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = layer.current;
    if (!node) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target.id === "home") {
          node.classList.toggle(styles.home, entry.isIntersecting);
        } else {
          node.classList.toggle(styles.active, entry.isIntersecting);
        }
      }
    });
    if (portal) observer.observe(node);
    else document.querySelectorAll("#home, #tracks").forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [portal]);

  return (
    <div ref={layer} aria-hidden="true" className={portal ? styles.portal : styles.sky}>
      {Array.from({ length: portal ? 18 : 22 }, (_, i) => (
        <i key={i} style={{
          "--lane": `${(i * 41 + 17) % 109 - 12}%`,
          "--delay": `-${(i * 6.73) % 17}s`,
          "--duration": `${11 + (i * 7) % 9}s`,
          "--angle": `${i * 137.5}deg`,
          "--radius": `${43 + (i * 13) % 32}cqw`,
        } as CSSProperties}/>
      ))}
    </div>
  );
}
