"use client";

import Awards from "@/components/Awards";
import Opening from "@/components/Opening";
import TrackDeck from "@/components/TrackDeck";
import Timeline from "@/components/Timeline";
import { useMotion } from "@/components/useMotion";
import { useState } from "react";
import { site } from "@/lib/site";
import ApplyButton from "@/components/ApplyButton";

const links = ["Events", "Timeline", "Prizes", "FAQ"];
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
      <a className="brand" href="#top" onClick={()=>toggle(false)}><svg aria-hidden="true" viewBox="0 0 48 48" width="40" height="40"><use href="#crest"/></svg>{site.festName}</a>
      <nav aria-label="Main" id="navigation" className={menu?"open":""}>{links.map(label=><a key={label} href={"#"+label.toLowerCase()} onClick={()=>toggle(false)}>{label}</a>)}</nav>
      <a className="cta" href="#register" onClick={()=>toggle(false)}>Entry info <span>&darr;</span></a>
      <button className="menu" aria-controls="navigation" aria-expanded={menu} aria-label="Toggle navigation" onClick={()=>toggle(!menu)}>{menu?"×":"☰"}</button>
    </header>
    <div className="opening"><section id="home">
      <div key="heroPortrait" className="heroPortrait" aria-hidden="true"/>
      
      <div key="veil" className="veil" aria-hidden="true"/>
      <a key="descend" className="descend" href="#events">Scroll to explore <span>↓</span></a>
      <canvas key="blades" className="blades" aria-hidden="true"/>
      <canvas key="energy" className="energy" aria-hidden="true" />
      <div key="seal" className="seal" aria-hidden="true">
        <div className="sigil"><Star/></div>
        <div className="impact"><span>2 DAYS</span><em>6 COMPETITIONS</em></div>
      </div>
      
      <div key="intro" className="intro">
        <div className="label">MLCOE Techfest &nbsp; / &nbsp; {site.edition}</div>
        <h1 aria-label={site.festName}>{site.festName.split("").map((letter,i)=><span key={i}><b>{letter}</b></span>)}</h1>
        <div className="facts">
          <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18"/></svg>{site.datesLabel}
          <b/>
          <svg viewBox="0 0 24 24"><path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>{site.college}
        </div>
        <div className="actions"><a className="cta" href="#events">Explore events <span>&darr;</span></a><a href="#register">{registrationReady ? "Register now" : "Entry info"} <span>&darr;</span></a></div>
      </div>
    </section></div>
    <div className="tape">{[0,1,2,3].map(i=><div key={i} aria-hidden={i!==0}><Star/>2 Days<Star/>6 Competitions<Star/>MLCOE Techfest<Star/>{site.datesLabel}</div>)}</div>
    <TrackDeck/>

    <Timeline/>
    <Awards/>
    <section id="faq"><div className="faqPortrait" aria-hidden="true"/><div className="label">04 / Before you arrive</div><h2>Event FAQs</h2>
      <details><summary>Can I enter a competition in the other year&rsquo;s category?</summary><p>Yes. First- and second-year students from any college can enter both FY and SY technical competitions. EggVerse is a separate activity for first-year MLCOE students only.</p></details>
      <details><summary>How many people should be on my team?</summary><p>GenAI Arena requires exactly two participants. All other competitions and the proposed EggVerse activity take teams of two to four.</p></details>
      <details><summary>What does registration cost?</summary><p>Fees per student for the technical competitions are still being finalised. The proposed EggVerse activity is free.</p></details>
      <details><summary>Can I take part on both days?</summary><p>The fest runs on 12 and 13 February 2027. Check the final time slots and participation rules before choosing multiple events.</p></details>
    </section>
    <section id="register"><Star/><h2>Registration</h2>
      {registrationReady ? <ApplyButton/>:<p>Registration is not open yet. Entry links and fees per student will be posted here once confirmed.</p>}
      <a className="calendar" download href="/akatsukhi-2027.ics">Save both dates to calendar &darr;</a>
    </section>
  </main>
  <footer className="siteFooter">
    <div className="footerRow">
      <a className="brand" href="#top"><svg aria-hidden="true" viewBox="0 0 48 48" width="40" height="40"><use href="#crest"/></svg>{site.festName}</a>
      <nav aria-label="Footer">
        {links.map(label => <a key={label} href={"#" + label.toLowerCase()}>{label}</a>)}
        <a href="#register">Registration</a>
      </nav>
    </div>
    <div className="footerRow">
      <span>&copy; {site.edition} {site.festName} &middot; {site.college}</span>
      <a href="#top">Back to top &uarr;</a>
    </div>
  </footer></>;
}
