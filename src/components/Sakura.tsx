import type { CSSProperties } from "react";
import styles from "./Sakura.module.css";

export default function Sakura() {
  return (
    <div aria-hidden="true" className={styles.sky}>
      {Array.from({ length: 22 }, (_, i) => (
        <i key={i} style={{
          "--lane": `${(i * 41 + 17) % 109 - 12}%`,
          "--delay": `-${(i * 6.73) % 17}s`,
          "--duration": `${11 + (i * 7) % 9}s`,
        } as CSSProperties}/>
      ))}
    </div>
  );
}
