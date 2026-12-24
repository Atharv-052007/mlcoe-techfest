import { eventCount, site } from "@/lib/site";
import styles from "./HeroSeal.module.css";

export default function HeroSeal() {
  return (
    <div className={`seal ${styles.seal}`} aria-hidden="true">
      <div className={`impact ${styles.poster}`}>
        <div className={`impactEyebrow ${styles.date}`}>{site.datesLabel}</div>
        <svg viewBox="0 0 600 310" className={styles.type}>
          <path className="impactSlash" fill="var(--fire)" d="M0 25 600 4 583 15 600 16 581 145 11 158 24 151 3 152Z" />
          <text className="impactPrimary" x="27" y="134" textLength="544" lengthAdjust="spacingAndGlyphs">2 DAYS</text>
          <text className="impactSecondary" x="6" y="288" textLength="582" lengthAdjust="spacingAndGlyphs">{eventCount} EVENTS</text>
        </svg>
      </div>
    </div>
  );
}
