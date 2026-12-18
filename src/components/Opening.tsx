import { useEffect, useState } from "react";
import { site } from "@/lib/site";
import styles from "./Opening.module.css";

function enter() {
  window.dispatchEvent(new Event("akatsukhi:enter"));
}

export default function Opening() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (done) return;
    const finish = () => {
      enter();
      setDone(true);
    };
    const skip = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Tab") finish();
    };
    if (window.location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const frame = requestAnimationFrame(finish);
      return () => cancelAnimationFrame(frame);
    }
    window.addEventListener("keydown", skip);
    const timeout = window.setTimeout(finish, 2600);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("keydown", skip);
    };
  }, [done]);

  if (done) return null;
  return (
    <div className={styles.opening} data-opening="">
      <div className={styles.panel} aria-hidden="true">
        <div className={styles.portrait} />
      </div>
      <div className={styles.title}>
        <div>{site.festName}</div>
        <span>{site.college} &nbsp; / &nbsp; {site.datesLabel}</span>
      </div>
      <button type="button" onClick={() => { enter(); setDone(true); }}>Skip intro</button>
      <div className={styles.cue} onAnimationEnd={enter} />
    </div>
  );
}
