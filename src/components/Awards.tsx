import { prizes, site } from "@/lib/site";

function Trophy({ place }: { place: number }) {
  return (
    <svg className="trophy" viewBox="0 0 160 140" fill="none" aria-hidden="true">
      <circle cx="80" cy="65" r="57" stroke="currentColor" strokeDasharray="1 5" strokeWidth="4"/>
      <circle cx="80" cy="65" r="50" fill="currentColor" opacity=".1"/>
      {[1,-1].map(side => (
        <g key={side} transform={side===1 ? undefined : "translate(160 0) scale(-1 1)"}>
          <path d="M51 48 21 34Q26 73 62 79L57 70Q39 64 33 48L50 57Z" fill="currentColor"/>
          <path d="M18 94 58 114 30 106ZM24 110 61 120 42 121Z" fill="currentColor"/>
        </g>
      ))}
      <path d="M45 36H115L105 78 85 96V108L105 119H55L75 108V96L55 78Z" fill="currentColor"/>
      <path d="M80 41H109L100 75 80 92Z" fill="#150b1e" opacity=".26"/>
      <path d="M41 29H119M54 125H106" stroke="currentColor" strokeWidth="5"/>
      <text x="80" y="73" textAnchor="middle" fill="#1a1122" fontSize="32" fontFamily="var(--font-anton)">{place}</text>
    </svg>
  );
}

export default function Awards() {
  return (
    <section id="prizes" aria-labelledby="pool">
      <div className="label">03 / Prize pool</div>
      <h2 id="pool" data-pool={site.prizePoolValue}>{site.prizePoolLabel.split(" ")[0]}</h2>
      <div className="podium">
        {prizes.slice(0,3).map((p,i) => (
          <article key={p.rank}>
            <Trophy place={i+1}/>
            <div><h3>{p.rank}</h3><strong>{p.amount}</strong></div>
          </article>
        ))}
      </div>
      <div className="specials">
        {prizes.slice(3).map(p => (
          <article key={p.rank}><h3>{p.rank}</h3><strong>{p.amount}</strong></article>
        ))}
      </div>
      <p>Provisional awards. The full prize breakdown is pending confirmation.</p>
    </section>
  );
}
