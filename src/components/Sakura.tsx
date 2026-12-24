import type { CSSProperties } from "react";
import styles from "./Sakura.module.css";

export default function Sakura({ portal = false }: { portal?: boolean }) {
  return (
    <div aria-hidden="true" className={portal ? styles.portal : styles.sky}>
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
