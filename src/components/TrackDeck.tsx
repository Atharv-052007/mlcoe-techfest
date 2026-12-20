"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useState, type CSSProperties } from "react";
import { events } from "@/lib/site";
import Eagle from "./Eagle";
import styles from "./TrackDeck.module.css";

const filters = ["All", "Technical", "Esports", "Open"] as const;

const filterCounts: Record<(typeof filters)[number], number> = {
  All: events.length,
  Technical: events.filter((event) => event.category === "Technical").length,
  Esports: events.filter((event) => event.category === "Esports").length,
  Open: events.filter((event) => event.category === "Open").length,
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
  kanji: string;
  pattern: PatternId;
  bg: string;
  bgDeep: string;
  accent: string;
};

const eventIdentities: Record<string, EventIdentity> = {
  trivia: {
    kanji: "翼",
    pattern: "blades",
    bg: "#115852",
    bgDeep: "#0a3532",
    accent: "#5eead4",
  },
  genai: {
    kanji: "創",
    pattern: "rings",
    bg: "#0e4f8b",
    bgDeep: "#082f56",
    accent: "#38bdf8",
  },
  ce: {
    kanji: "電",
    pattern: "slashes",
    bg: "#3b1d7a",
    bgDeep: "#1e0d45",
    accent: "#7dd3fc",
  },
  aiml: {
    kanji: "晴",
    pattern: "waves",
    bg: "#1d4ed8",
    bgDeep: "#102a73",
    accent: "#f6bd33",
  },
  it: {
    kanji: "影",
    pattern: "hex",
    bg: "#311268",
    bgDeep: "#170738",
    accent: "#a78bfa",
  },
  entc: {
    kanji: "科",
    pattern: "circuit",
    bg: "#065f46",
    bgDeep: "#03392a",
    accent: "#34d399",
  },
  esports: {
    kanji: "巨",
    pattern: "spiral",
    bg: "#7f1d1d",
    bgDeep: "#3f0b12",
    accent: "#f6bd33",
  },
  eggverse: {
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
  trivia: ["M-10 201L170 0", "M-10 161L170 -12", "M170 170L-10 20"],
  genai: [
    "M16 178C14 78 144 38 148 106C152 162 46 176 38 110C30 44 128 8 168 48",
    "M-10 56C56 12 166 56 126 128C92 188 4 148 48 82C84 28 142 96 170 174",
  ],
  ce: [
    "M144 -6L94 44L112 46L58 104L80 102L26 164L46 160L4 208",
    "M42 -8L14 54L36 48L6 108L28 104L-6 158",
    "M166 58L122 114L142 110L96 172L116 168L78 208",
  ],
  aiml: [
    "M-10 172Q72 44 170 26",
    "M-10 198Q90 104 170 68",
    "M132 -10Q86 84 22 208",
  ],
  it: ["M-10 192Q128 158 166 -10", "M-10 164Q104 128 154 -10"],
  entc: [
    "M134 -6L92 42L108 42L60 98L78 98L28 158L46 156L8 208",
    "M52 -6L22 58L42 54L12 116",
    "M164 66L128 126L146 122L100 206",
  ],
  esports: [
    "M-10 30L64 88L52 96L170 182",
    "M170 18L92 92L106 100L-10 190",
    "M-10 124L74 104L170 68",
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
        Every competition is open to students of any year, from MLCOE and any other college.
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
            {key === "All" ? "All events" : key}{" "}
            <span>{filterCounts[key]}</span>
          </button>
        ))}
      </div>
      <p className={`${styles.feeLine} feeLine`} aria-live="polite">
        {filter === "Open"
          ? "Free entry for students of any year from any college."
          : "Registration fees per student will be announced once confirmed."}
      </p>
      <ul className={styles.grid}>
        {events.map((event, index) => {
          const isHidden = filter !== "All" && filter !== event.category;
          const isOpen = event.category === "Open";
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
          const categoryLabel = event.category;

          const cardThemeStyle = {
            "--row-bg": identity.bg,
            "--row-bg-deep": identity.bgDeep,
            "--row-accent": identity.accent,
          } as CSSProperties;

          return (
            <li key={event.id} hidden={isHidden} className={styles.item}>
              <article
                className={`${styles.card}${isOpen ? ` ${styles.internalCard}` : ""}`}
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
                        <div className={styles.portraitInner}>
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
                      <span className={styles.restBranch}>{event.branch}</span>
                      {event.proposed && (
                        <span className={styles.restProposal}>Proposed</span>
                      )}
                    </div>
                    <div className={styles.restTitle}>{event.name}</div>
                    <span className={styles.hoverCue}>
                      <span className={styles.cueDot} />
                      <span className={styles.cueDesktop}>
                        Hover for event details
                      </span>
                      <span className={styles.cueTouch}>
                        Tap for event details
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
