import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useState } from "react";
import { events } from "@/lib/site";
import Eagle from "./Eagle";

const filters = ["All", "FY", "SY", "Internal"] as const;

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
      <p className="eligibility">First- and second-year students from any college can enter all six technical competitions, across both FY and SY categories.</p>
      <div className="lineupFilters" role="group" aria-label="Filter by event category">
        {filters.map(key => (
          <button key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)}>
            {key==="All" ? "All events" : key} <span>{events.filter(e=>key==="All" || key===e.category).length}</span>
          </button>
        ))}
      </div>
      <p className="feeLine" aria-live="polite">{filter==="Internal" ? "Free entry for MLCOE first-year students only." : "Technical competitions · Registration fees per student to be announced."}</p>
      <ul className="trackGrid">
        {events.map(event=>(
          <li key={event.id} hidden={filter!=="All" && filter!==event.category} className={event.category==="Internal"?"internalEvent":""}>
            <div className="trackCard" tabIndex={0}>
              <small>{event.category} / {event.branch}</small>
              <h3>{event.name}</h3>
              {event.proposed && <span className="proposal">Proposed</span>}
              <span className="trackCopy">{event.blurb}</span>
              <span className="eventMeta"><b>{event.team}</b><b>{event.duration}</b></span>
              <span className={"trackArt art-" + event.id} aria-hidden="true" style={{
                backgroundImage: "url(/" + event.portrait + ")"
              }}/>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
