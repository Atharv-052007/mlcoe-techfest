import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useState } from "react";
import { events } from "@/lib/site";
import Eagle from "./Eagle";

const filters = ["All", "FY", "SY", "Common", "Internal"] as const;

// Abstract strokes in a common 160 × 200 frame. Keep the centre clear after the burst.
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

export default function TrackDeck() {
  const [filter, setFilter] = useState<typeof filters[number]>("All");
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [filter]);
  return (
    <section id="tracks" aria-labelledby="events-title">
      <span id="events" aria-hidden="true" />
      <Eagle />
      <div className="label">01 / Competition guide</div>
      <h2 id="events-title">Find your event</h2>
      <p className="eligibility">First- and second-year students from any college can enter all six technical competitions, across both FY and SY categories. Esports is for MLCOE students only.</p>
      <div className="lineupFilters" role="group" aria-label="Filter by event category">
        {filters.map(key => (
          <button key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)}>
            {key==="All" ? "All events" : key==="Common" ? "Esports" : key} <span>{events.filter(e=>key==="All" || key===e.category).length}</span>
          </button>
        ))}
      </div>
      <p className="feeLine" aria-live="polite">{filter==="Internal" ? "Free entry for MLCOE first-year students only." : "Registration fees per student will be announced once confirmed."}</p>
      <ul className={filter==="Common" || filter==="Internal" ? "trackGrid singleEvent" : "trackGrid"}>
        {events.map(event=>(
          <li key={event.id} hidden={filter!=="All" && filter!==event.category} className={event.category==="Internal"?"internalEvent":""}>
            <div className="trackCard" tabIndex={0}>
              <small>{event.category} / {event.branch}</small>
              <h3>{event.name}</h3>
              {event.proposed && <span className="proposal">Proposed</span>}
              <span className="trackCopy">{event.blurb}</span>
              <span className="eventMeta"><b>{event.team}</b><b>{event.duration ?? event.fee}</b></span>
              <span className={"trackArt art-" + event.id} aria-hidden="true" style={{
                backgroundImage: "url(/" + event.portrait + ")"
              }}>
                <svg className="cardAccent" viewBox="0 0 160 200" preserveAspectRatio="none" fill="none">
                  {accents[event.id]?.map(d => <path key={d} d={d} pathLength="1" />)}
                </svg>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
