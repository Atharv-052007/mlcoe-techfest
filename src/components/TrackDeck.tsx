import Eagle from "./Eagle";
import { useState } from "react";
import { tracks } from "@/lib/site";

const portraits = [0, 9, 6, 3, 1, 11, 14, 8];

export default function TrackDeck() {
  const [selected, select] = useState<number | null>(null);

  return (
    <section id="tracks" aria-labelledby="tracks-title">
      <Eagle />
      <div className="label">01 / Challenges</div>
      <h2 id="tracks-title">Choose your track</h2>
      <ul className="trackGrid">
        {tracks.map((track, i) => {
          const portrait = portraits[i];
          return (
            <li key={track.name}>
              <button
                className="trackCard"
                aria-pressed={selected === i}
                onClick={() => select(selected === i ? null : i)}
              >
                <small>Track 0{i + 1}</small>
                <strong>{track.name}</strong>
                <span className="trackCopy">{track.blurb}</span>
                <span className="trackArt" aria-hidden="true"
                  style={{ backgroundPosition: `${(portrait % 4) * 100 / 3}% ${Math.floor(portrait / 4) * 100 / 3}%` }}
                />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
