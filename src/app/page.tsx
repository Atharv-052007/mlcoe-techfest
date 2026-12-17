"use client";

import Awards from "@/components/Awards";
import Opening from "@/components/Opening";
import TrackDeck from "@/components/TrackDeck";
import Timeline from "@/components/Timeline";
import { useMotion } from "@/components/useMotion";
import { useState } from "react";
import { site } from "@/lib/site";
import ApplyButton from "@/components/ApplyButton";

const links = ["Tracks", "Timeline", "Prizes", "FAQ"];
function Star() {
  return <svg aria-hidden="true" viewBox="0 0 60 60" width="40" height="40">
    {[0,90,180,270].map(a=><path key={a} transform={`rotate(${a} 30 30)`} fill="currentColor" d="M30 0 42 21 31 26 22 21Z"/>)}
  </svg>;
}

export default function Home() {
  useMotion();
  const registrationReady = Boolean(site.devfolioSlug || String(site.applyUrl) !== "#register");
  const [menu, toggle] = useState(false);
  return <><main id="top">
    <div className="world" aria-hidden="true"><div className="scene"/><div className="sparks" aria-hidden="true">{Array.from({length:26},(_,i)=><i key={i} style={{left:(i*37%100)+"%",animationDelay:-i*1.7+"s",animationDuration:6+i%6+"s"}}/>)}</div></div>
    <svg width="0" height="0" aria-hidden="true" className="absolute">
      <symbol id="crest" viewBox="0 0 48 48">
        <path fill="currentColor" d="M24 1 47 43 30 35 24 22 18 35 1 43ZM24 31 29 41 24 47 19 41Z"/>
        <path fill="currentColor" d="M3 9 15 14 10 23ZM45 9 33 14 38 23Z"/>
      </symbol>
    </svg>
    <Opening/>
    <header onKeyDown={event=>{if(event.key==="Escape") toggle(false)}}>
      <a className="brand" href="#home" onClick={()=>toggle(false)}><svg aria-hidden="true" viewBox="0 0 48 48" width="40" height="40"><use href="#crest"/></svg>{site.festName}</a>
      <nav aria-label="Main" id="navigation" className={menu?"open":""}>{links.map(label=><a key={label} href={"#"+label.toLowerCase()} onClick={()=>toggle(false)}>{label}</a>)}</nav>
      <a className="cta" href="#register" onClick={()=>toggle(false)}>Register <span>↗</span></a>
      <button className="menu" aria-controls="navigation" aria-expanded={menu} aria-label="Toggle navigation" onClick={()=>toggle(!menu)}>{menu?"×":"☰"}</button>
    </header>
    <div className="opening"><section id="home">
      
      <div className="sigil" aria-hidden="true"><Star/></div>
      <a className="descend" href="#tracks">Scroll to explore <span>↓</span></a>
      <canvas className="blades" aria-hidden="true"/>
      <div className="cut" aria-hidden="true"/>
      <div className="impact" aria-hidden="true">24 HOURS<br/><em>8 TRACKS</em></div>
      
      <div className="intro">
        <div className="label">Student Hackathon &nbsp; / &nbsp; {site.edition}</div>
        <h1 aria-label={site.festName}>{site.festName.split("").map((letter,i)=><span key={i}>{letter}</span>)}</h1>
        <div className="facts">
          <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18"/></svg>{site.datesLabel}
          <b/>
          <svg viewBox="0 0 24 24"><path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>{site.city}
        </div>
        <div className="actions"><a className="cta" href="#register">{registrationReady ? "Register now" : "Registration info"} <span>↗</span></a><a href="#tracks">Explore tracks <span>↓</span></a></div>
      </div>
    </section></div>
    <div className="tape">{[0,1,2,3].map(i=><div key={i} aria-hidden={i!==0}><Star/>24 Hours<Star/>8 Tracks<Star/>{site.prizePoolLabel}<Star/>Teams of 2–5</div>)}</div>
    <TrackDeck/>

    <Timeline/>
    <Awards/>
    <section id="faq"><div className="label">04 / Before you arrive</div><h2>Event FAQs</h2>
      <details><summary>How many people can join a team?</summary><p>Bring a team of two to five students. Choose a track together before kickoff.</p></details>
      <details><summary>Can we bring our own idea?</summary><p>Yes. Choose Open Innovation for a project that falls outside the other seven tracks.</p></details>
      <details><summary>When and where do we meet?</summary><p>{site.city} · {site.datesLabel}. Kickoff is at {site.timeLabel}. The campus address will be announced here.</p></details>
    </section>
    <section id="register"><Star/><h2>Team registration</h2>
      {registrationReady ? <ApplyButton/>:<p>The registration link will appear here. In the meantime, form a team of two to five and choose a track.</p>}
    </section>
  </main>
  <footer className="siteFooter">
    <div className="footerRow">
      <a className="brand" href="#top"><svg aria-hidden="true" viewBox="0 0 48 48" width="40" height="40"><use href="#crest"/></svg>{site.festName}</a>
      <nav aria-label="Footer">
        {links.map(label => <a key={label} href={"#" + label.toLowerCase()}>{label}</a>)}
        <a href="#register">Register</a>
      </nav>
    </div>
    <div className="footerRow">
      <span>&copy; {site.edition} {site.festName} &middot; {site.city}</span>
      <a href="#top">Back to top &uarr;</a>
    </div>
  </footer></>;
}
