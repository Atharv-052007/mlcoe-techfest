import Image from "next/image";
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
          {event.id === "trivia" ? (
            <Image src="/levi-banner.png" alt="" fill sizes="(max-width: 720px) 52vw, (max-width: 1440px) 33vw, 460px" fetchPriority="high" />
          ) : (
            <>
              <span>{theme.kanji}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/${event.portrait}`} alt="" fetchPriority="high" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
