import Artwork from "@/components/Artwork";
import type { Competition } from "@/lib/site";
import type { EventIdentity } from "@/lib/eventThemes";
import { site } from "@/lib/site";
import styles from "./EventBanner.module.css";

export default function EventBanner({ event, theme }: {
  event: Competition;
  theme: EventIdentity;
}) {
  return (
    <div className={styles.banner} data-pattern={theme.pattern}>
      <div className={styles.inner}>
        <div className={styles.copy}>
          <div className={styles.label}>{event.branch} / Registration</div>
          <h1 id="registration-page-title">{event.name}</h1>
          <div className={styles.facts}>
            <strong>{event.fee === "Fee TBA" ? "Fee TBA" : "Fee " + event.fee}</strong>
            <span>{event.duration}</span>
            <span>{event.team}</span>
          </div>
          <p>{site.datesLabel} · {event.eligibility}</p>
        </div>
        <div className={event.id === "trivia" ? `${styles.art} ${styles.trivia}` : styles.art} aria-hidden="true">
          {event.id !== "trivia" && <span>{theme.kanji}</span>}
          <Artwork file={event.portrait} sizes="(max-width: 720px) max(53vw, 260px), (max-width: 1440px) 35vw, 500px" priority />
        </div>
      </div>
    </div>
  );
}
