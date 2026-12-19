"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useState, type CSSProperties } from "react";
import { events } from "@/lib/site";
import Eagle from "./Eagle";
import styles from "./TrackDeck.module.css";

const filters = ["All", "FY", "SY", "Common", "Internal"] as const;

const filterCounts: Record<(typeof filters)[number], number> = {
  All: events.length,
  FY: events.filter((event) => event.category === "FY").length,
  SY: events.filter((event) => event.category === "SY").length,
  Common: events.filter((event) => event.category === "Common").length,
  Internal: events.filter((event) => event.category === "Internal").length,
};

type PatternId =
  | "spiral"
  | "rings"
  | "blades"
  | "waves"
  | "slashes"
  | "circuit"
  | "hex"
  | "sunburst";

type EventIdentity = {
  character: string;
  jp: string;
  kanji: string;
  pattern: PatternId;
  bg: string;
  bgDeep: string;
  accent: string;
};

const eventIdentities: Record<string, EventIdentity> = {
  trivia: {
    character: "Naruto Uzumaki",
    jp: "うずまきナルト",
    kanji: "忍",
    pattern: "spiral",
    bg: "#b83c0c",
    bgDeep: "#7c2307",
    accent: "#f6bd33",
  },
  genai: {
    character: "Satoru Gojo",
    jp: "五条 悟",
    kanji: "無",
    pattern: "rings",
    bg: "#4a1d96",
    bgDeep: "#2b105c",
    accent: "#a78bfa",
  },
  ce: {
    character: "Levi Ackerman",
    jp: "リヴァイ",
    kanji: "翼",
    pattern: "blades",
    bg: "#115852",
    bgDeep: "#0a3532",
    accent: "#5eead4",
  },
  aiml: {
    character: "Tanjiro Kamado",
    jp: "竈門 炭治郎",
    kanji: "炎",
    pattern: "waves",
    bg: "#a61b29",
    bgDeep: "#680f19",
    accent: "#f6bd33",
  },
  it: {
    character: "Ichigo Kurosaki",
    jp: "黒崎 一護",
    kanji: "斬",
    pattern: "slashes",
    bg: "#881337",
    bgDeep: "#4c081e",
    accent: "#fb7185",
  },
  entc: {
    character: "Izuku Midoriya",
    jp: "緑谷 出久",
    kanji: "雷",
    pattern: "circuit",
    bg: "#065f46",
    bgDeep: "#03392a",
    accent: "#34d399",
  },
  esports: {
    character: "Battle Arena",
    jp: "競技アリーナ",
    kanji: "戦",
    pattern: "hex",
    bg: "#1d1535",
    bgDeep: "#100b21",
    accent: "#f6bd33",
  },
  eggverse: {
    character: "Monkey D. Luffy",
    jp: "モンキー・D・ルフィ",
    kanji: "王",
    pattern: "sunburst",
    bg: "#b42318",
    bgDeep: "#71140d",
    accent: "#f6bd33",
  },
};

const defaultIdentity: EventIdentity = eventIdentities.trivia;

const patternMeta: Record<PatternId, { width: number; height: number }> = {
  spiral: { width: 64, height: 64 },
  rings: { width: 56, height: 56 },
  blades: { width: 48, height: 48 },
  waves: { width: 64, height: 32 },
  slashes: { width: 64, height: 64 },
  circuit: { width: 64, height: 64 },
  hex: { width: 54, height: 31.18 },
  sunburst: { width: 64, height: 64 },
};

const patternOrder: PatternId[] = [
  "spiral",
  "rings",
  "blades",
  "waves",
  "slashes",
  "circuit",
  "hex",
  "sunburst",
];

const seigaihaCenters: readonly [number, number][] = [
  [32, 32],
  [0, 16],
  [64, 16],
  [0, 48],
  [64, 48],
];

// Abstract strokes in a common 160 x 200 frame fired over the right showcase on reveal.
const accents: Record<string, string[]> = {
  trivia: [
    "M80 100c-14-14 14-32 31-15C145 121 63 156 38 104S92 5 150 64",
    "M80 100c14 14-14 32-31 15C15 79 97 44 122 96S68 195 10 136",
  ],
  genai: [
    "M-10 20C120 200 200 67 90 83S80 193 170 120",
    "M170 20C40 200-40 67 70 83S80 193-10 120",
  ],
  ce: ["M-10 201L170 0", "M-10 161L170 -12", "M170 170L-10 20"],
  aiml: [
    "M-10 201Q105 187 84 130C60 69 2 138 51 149Q22 112 71 112Q173 133 166 31",
    "M-10 186Q53 183 38 152C2 78 101 63 112 118Q159 99 172 5",
  ],
  it: ["M-10 190Q139 170 163 -10", "M-10 177Q111 145 160 -10"],
  entc: [
    "M130 -5L84 48L94 45L51 106L70 99L21 163L38 159L6 208",
    "M57 -5L25 60L45 52L16 112M162 68L126 130L145 123L97 204",
  ],
  esports: [
    "M5 82H30L48 64H115L132 82H160",
    "M0 120H28L44 136H120L138 120H160",
  ],
  eggverse: [
    "M0 201Q109 185 60 142T142 112Q68 45 170 12",
    "M34 210Q166 175 112 150T84 104Q62 44 161 -8",
  ],
};

const portraitPositionClass: Record<string, string> = {
  trivia: styles.posTrivia,
  genai: styles.posGenai,
  ce: styles.posCe,
  aiml: styles.posAiml,
  it: styles.posIt,
  entc: styles.posEntc,
  esports: styles.posEsports,
  eggverse: styles.posEggverse,
};

const accentAuraClass: Record<string, string> = {
  trivia: styles.accentTrivia,
  genai: styles.accentGenai,
  ce: styles.accentCe,
  aiml: styles.accentAiml,
  it: styles.accentIt,
  entc: styles.accentEntc,
  esports: styles.accentEsports,
  eggverse: styles.accentEggverse,
};

function matchesFocusVisible(element: HTMLElement): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return false;
  }
}

export default function TrackDeck() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [dismissedId, setDismissedId] = useState<string | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(frame);
  }, [filter]);

  useEffect(() => {
    if (!revealedId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setRevealedId(null);
      }
    };
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-track-card]")) {
        return;
      }
      setRevealedId(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [revealedId]);

  const handleFilterChange = (nextFilter: (typeof filters)[number]) => {
    setFilter(nextFilter);
    setRevealedId(null);
    setFocusedId(null);
    setDismissedId(null);
  };

  return (
    <section id="tracks" aria-labelledby="events-title">
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        className={styles.patternDefs}
      >
        <defs>
          <g
            id="tz-tile-spiral"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d="M16 16c0-2.5 2.4-3.6 4.4-2.1 2.8 2.1 2.1 6.7-1.4 8.2-4.6 1.9-9.2-1.5-9.2-6.6 0-6.2 5.4-10.7 11.6-9.8 5.2.8 8.8 5.5 8.1 10.9"
              strokeWidth="1.45"
            />
            <path
              d="M48 48c0-2.5 2.4-3.6 4.4-2.1 2.8 2.1 2.1 6.7-1.4 8.2-4.6 1.9-9.2-1.5-9.2-6.6 0-6.2 5.4-10.7 11.6-9.8 5.2.8 8.8 5.5 8.1 10.9"
              strokeWidth="1.45"
            />
            <path
              d="M48 12.5L51.5 16 48 19.5 44.5 16Z M16 44.5L19.5 48 16 51.5 12.5 48Z"
              strokeWidth="1.15"
            />
          </g>

          <g id="tz-tile-rings" fill="none" stroke="currentColor">
            <circle cx="28" cy="28" r="28" strokeWidth="1.25" />
            <circle cx="0" cy="0" r="28" strokeWidth="1.25" />
            <circle cx="56" cy="0" r="28" strokeWidth="1.25" />
            <circle cx="0" cy="56" r="28" strokeWidth="1.25" />
            <circle cx="56" cy="56" r="28" strokeWidth="1.25" />
            <circle cx="28" cy="28" r="10" strokeWidth="1" />
            <circle cx="0" cy="0" r="10" strokeWidth="1" />
            <circle cx="56" cy="0" r="10" strokeWidth="1" />
            <circle cx="0" cy="56" r="10" strokeWidth="1" />
            <circle cx="56" cy="56" r="10" strokeWidth="1" />
          </g>

          <g
            id="tz-tile-blades"
            fill="none"
            stroke="currentColor"
            strokeLinecap="square"
          >
            <path d="M0 24L24 0 M0 48L48 0 M24 48L48 24" strokeWidth="1.4" />
            <path
              d="M0 19L19 0 M0 43L43 0 M19 48L48 19 M43 48L48 43"
              strokeWidth="0.9"
            />
            <path d="M20 20L28 28 M0 0L4 4 M44 44L48 48" strokeWidth="1.15" />
          </g>

          <g
            id="tz-tile-waves"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
          >
            {seigaihaCenters.map(([cx, cy]) => (
              <g key={`${cx}-${cy}`} transform={`translate(${cx} ${cy})`}>
                <path
                  d="M-27.87 -15.73A32 32 0 0 1 27.87 -15.73"
                  strokeWidth="1.35"
                />
                <path
                  d="M-19.79 -13.58A24 24 0 0 1 19.79 -13.58"
                  strokeWidth="1.2"
                />
                <path
                  d="M-12.8 -9.6A16 16 0 0 1 12.8 -9.6"
                  strokeWidth="1.15"
                />
                <path
                  d="M-6.97 -3.93A8 8 0 0 1 6.97 -3.93"
                  strokeWidth="1.1"
                />
              </g>
            ))}
          </g>

          <g
            id="tz-tile-slashes"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
          >
            <path
              d="M0 64Q26 26 64 0 M0 64Q38 38 64 0"
              strokeWidth="1.4"
            />
            <path
              d="M0 32Q12 12 32 0 M0 32Q20 20 32 0 M32 64Q44 44 64 32 M32 64Q52 52 64 32"
              strokeWidth="1.05"
            />
          </g>

          <g
            id="tz-tile-circuit"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d="M0 16H14L22 24H42L50 16H64 M16 0V8L26 18 M16 64V46L26 36H44 M0 48H8L16 56H32 M64 48H52L44 56 M48 0V6L40 14 M48 64V54L56 46"
              strokeWidth="1.2"
            />
            <circle cx="28" cy="20" r="2.2" strokeWidth="1.2" />
            <circle cx="46" cy="36" r="2.2" strokeWidth="1.2" />
            <circle cx="34" cy="56" r="2.2" strokeWidth="1.2" />
            <circle cx="42" cy="56" r="2.2" strokeWidth="1.2" />
            <circle cx="38" cy="14" r="2.2" strokeWidth="1.2" />
            <circle cx="58" cy="44" r="2.2" strokeWidth="1.2" />
          </g>

          <g
            id="tz-tile-hex"
            fill="none"
            stroke="currentColor"
            strokeLinejoin="round"
          >
            <path
              d="M0 15.59H9L18 0H36L45 15.59H54 M9 15.59L18 31.18H36L45 15.59"
              strokeWidth="1.2"
            />
            <circle cx="27" cy="15.59" r="2" strokeWidth="1" />
          </g>

          <g
            id="tz-tile-sunburst"
            fill="none"
            stroke="currentColor"
            strokeLinejoin="round"
          >
            <path
              d="M32 6L38 26 58 32 38 38 32 58 26 38 6 32 26 26Z"
              strokeWidth="1.3"
            />
            <path
              d="M32 6V58 M6 32H58 M16 16L48 48 M48 16L16 48"
              strokeWidth="0.9"
            />
            <path
              d="M0 16L6 6 16 0 M64 16L58 6 48 0 M0 48L6 58 16 64 M64 48L58 58 48 64"
              strokeWidth="1.15"
            />
            <path
              d="M0 0L12 12 M64 0L52 12 M0 64L12 52 M64 64L52 52"
              strokeWidth="0.85"
            />
          </g>

          {patternOrder.map((patternKey) => {
            const size = patternMeta[patternKey];
            return (
              <pattern
                key={patternKey}
                id={`tz-pat-${patternKey}`}
                width={size.width}
                height={size.height}
                patternUnits="userSpaceOnUse"
              >
                <use href={`#tz-tile-${patternKey}`} color="#efe8dc" />
              </pattern>
            );
          })}

          {events.map((event) => {
            const identity = eventIdentities[event.id] ?? defaultIdentity;
            const size = patternMeta[identity.pattern];
            return (
              <pattern
                key={`paper-${event.id}`}
                id={`tz-pat-paper-${event.id}`}
                width={size.width}
                height={size.height}
                patternUnits="userSpaceOnUse"
              >
                <use
                  href={`#tz-tile-${identity.pattern}`}
                  color={identity.bg}
                />
              </pattern>
            );
          })}
        </defs>
      </svg>

      <span id="events" className={styles.anchor} aria-hidden="true" />
      <Eagle />
      <div className="label">01 / Competition guide</div>
      <h2 id="events-title">Find your event</h2>
      <p className={`${styles.eligibility} eligibility`}>
        First-year and second-year students from any college can enter all six technical competitions, across both FY and SY categories. Esports is for MLCOE students only.
      </p>
      <div
        className={`${styles.lineupFilters} lineupFilters`}
        role="group"
        aria-label="Filter by event category"
      >
        {filters.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => handleFilterChange(key)}
          >
            {key === "All" ? "All events" : key === "Common" ? "Esports" : key}{" "}
            <span>{filterCounts[key]}</span>
          </button>
        ))}
      </div>
      <p className={`${styles.feeLine} feeLine`} aria-live="polite">
        {filter === "Internal"
          ? "Free entry for MLCOE first-year students only."
          : "Registration fees per student will be announced once confirmed."}
      </p>
      <ul className={styles.grid}>
        {events.map((event, index) => {
          const isHidden = filter !== "All" && filter !== event.category;
          const isInternal = event.category === "Internal";
          const isEsports = event.id === "esports";
          const isPinned = revealedId === event.id;
          const isDismissed = dismissedId === event.id;
          const isExpanded =
            isPinned || (focusedId === event.id && !isDismissed);
          const detailsId = `event-details-${event.id}`;
          const metaSecondary = event.duration ?? event.fee;
          const trackNumber = String(index + 1).padStart(2, "0");
          const portraitSrc = "/" + event.portrait;
          const posClass = portraitPositionClass[event.id] ?? "";
          const identity = eventIdentities[event.id] ?? defaultIdentity;
          const categoryLabel =
            event.category === "Common" ? "Esports" : event.category;

          const cardThemeStyle = {
            "--row-bg": identity.bg,
            "--row-bg-deep": identity.bgDeep,
            "--row-accent": identity.accent,
          } as CSSProperties;

          return (
            <li key={event.id} hidden={isHidden} className={styles.item}>
              <article
                className={`${styles.card}${isInternal ? ` ${styles.internalCard}` : ""}`}
                style={cardThemeStyle}
                data-track-card=""
                data-revealed={isPinned ? "true" : "false"}
                data-dismissed={isDismissed ? "true" : "false"}
                onMouseLeave={() => {
                  if (dismissedId === event.id) {
                    setDismissedId(null);
                  }
                }}
              >
                <button
                  type="button"
                  className={styles.trigger}
                  aria-expanded={isExpanded}
                  aria-controls={detailsId}
                  aria-label={`${event.name}, ${categoryLabel} / ${event.branch}. ${isExpanded ? "Hide" : "Show"} event details`}
                  onClick={() => {
                    if (isExpanded) {
                      setRevealedId(null);
                      setDismissedId(event.id);
                    } else {
                      setRevealedId(event.id);
                      setDismissedId(null);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setRevealedId(null);
                      setDismissedId(event.id);
                    }
                  }}
                  onFocus={(e) => {
                    if (matchesFocusVisible(e.currentTarget)) {
                      setFocusedId(event.id);
                      setDismissedId(null);
                    }
                  }}
                  onBlur={() => {
                    if (focusedId === event.id) {
                      setFocusedId(null);
                    }
                    if (dismissedId === event.id) {
                      setDismissedId(null);
                    }
                  }}
                />

                <svg className={styles.paperPattern} aria-hidden="true">
                  <rect
                    width="100%"
                    height="100%"
                    fill={`url(#tz-pat-paper-${event.id})`}
                  />
                </svg>

                <div className={styles.revealBg} aria-hidden="true">
                  <svg className={styles.revealPattern} aria-hidden="true">
                    <rect
                      width="100%"
                      height="100%"
                      fill={`url(#tz-pat-${identity.pattern})`}
                    />
                  </svg>
                </div>

                <div className={styles.showcase} aria-hidden="true">
                  <div className={styles.showcaseBody}>
                    <svg className={styles.showcasePattern} aria-hidden="true">
                      <rect
                        width="100%"
                        height="100%"
                        fill={`url(#tz-pat-${identity.pattern})`}
                      />
                    </svg>
                    <div className={styles.portraitWrap}>
                      <div className={styles.portraitFrame}>
                        <div
                          className={`${styles.portraitInner}${isEsports ? ` ${styles.portraitInnerEsports}` : ""}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            className={`${styles.portrait} ${posClass}`}
                            src={portraitSrc}
                            alt=""
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                      </div>
                    </div>
                    <span className={styles.kanji}>{identity.kanji}</span>
                  </div>
                </div>

                <svg
                  className={`${styles.cardAccent} ${accentAuraClass[event.id] ?? ""}`}
                  viewBox="0 0 160 200"
                  preserveAspectRatio="none"
                  fill="none"
                  aria-hidden="true"
                >
                  {accents[event.id]?.map((d) => (
                    <path key={d} d={d} pathLength={1} />
                  ))}
                </svg>

                <div className={styles.restStage} aria-hidden="true">
                  <span className={styles.restIndex}>{trackNumber}</span>
                  <div className={styles.restCopy}>
                    <div className={styles.restMeta}>
                      <span className={styles.catPill}>{categoryLabel}</span>
                      <span className={styles.jpName}>{identity.jp}</span>
                      {event.proposed && (
                        <span className={styles.restProposal}>Proposed</span>
                      )}
                    </div>
                    <div className={styles.characterName}>
                      {identity.character}
                    </div>
                    <span className={styles.hoverCue}>
                      <span className={styles.cueDot} />
                      <span className={styles.cueDesktop}>
                        Hover to reveal event
                      </span>
                      <span className={styles.cueTouch}>
                        Tap to reveal event
                      </span>
                      <span className={styles.cueArrow}>&rarr;</span>
                    </span>
                  </div>
                </div>

                <div id={detailsId} className={styles.reveal}>
                  <span className={styles.indexNum} aria-hidden="true">
                    {trackNumber}
                  </span>
                  <div className={styles.revealBody}>
                    <div className={styles.revealEyebrow}>
                      <small className={styles.category}>
                        {categoryLabel} / {event.branch}
                      </small>
                      {event.proposed && (
                        <span className={styles.proposal}>Proposed</span>
                      )}
                    </div>
                    <h3 className={styles.title}>{event.name}</h3>
                    <p className={styles.blurb}>{event.blurb}</p>
                    <div className={styles.eventMeta}>
                      <b>{event.team}</b>
                      {metaSecondary && <b>{metaSecondary}</b>}
                    </div>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
