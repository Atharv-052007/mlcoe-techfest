"use client";

import FestivalFAQ from "@/components/FestivalFAQ";
import Awards from "@/components/Awards";
import Opening from "@/components/Opening";
import TrackDeck from "@/components/TrackDeck";
import Timeline from "@/components/Timeline";
import { useMotion } from "@/components/useMotion";
import { useState, type CSSProperties } from "react";
import { competitionCount, site } from "@/lib/site";
import ApplyButton from "@/components/ApplyButton";

const navItems = ["Events", "Timeline", "Prizes", "FAQ"].map((label) => ({
  label,
  href: "#" + label.toLowerCase(),
}));
const starAngles = [0, 90, 180, 270] as const;
const tapeCopies = [0, 1, 2, 3] as const;
const festLetters = site.festName.split("");
const registrationReady = Boolean(site.devfolioSlug || String(site.applyUrl) !== "#register");
const sparkStyles: CSSProperties[] = Array.from({ length: 18 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  animationDelay: `${-i * 1.7}s`,
  animationDuration: `${6 + (i % 6)}s`,
}));

function Star() {
  return <svg aria-hidden="true" viewBox="0 0 60 60" width="40" height="40">
    {starAngles.map((a) => <path key={a} transform={`rotate(${a} 30 30)`} fill="currentColor" d="M30 0 42 21 31 26 22 21Z"/>)}
  </svg>;
}

export default function Home() {
  useMotion();
  const [menu, toggle] = useState(false);
  return <>
    <svg width="0" height="0" aria-hidden="true" className="absolute">
      <symbol id="crest" viewBox="0 0 48 48">
        <path fill="currentColor" d="M24 1 47 43 30 35 24 22 18 35 1 43ZM24 31 29 41 24 47 19 41Z"/>
        <path fill="currentColor" d="M3 9 15 14 10 23ZM45 9 33 14 38 23Z"/>
      </symbol>
    </svg>
    <header onKeyDown={event=>{if(event.key==="Escape") toggle(false)}}>
      <a className="brand" href="#top" onClick={()=>toggle(false)}><svg aria-hidden="true" viewBox="0 0 48 48" width="40" height="40"><use href="#crest"/></svg>{site.festName}</a>
      <nav aria-label="Main" id="navigation" className={menu?"open":""}>{navItems.map(({label, href})=><a key={label} href={href} onClick={()=>toggle(false)}>{label}</a>)}</nav>
      <a className="cta" href="#register" onClick={()=>toggle(false)}>Entry info <span aria-hidden="true">&darr;</span></a>
      <button type="button" className="menu" aria-controls="navigation" aria-expanded={menu} aria-label="Toggle navigation" onClick={()=>toggle(!menu)}>{menu?"×":"☰"}</button>
    </header>
    <main id="top">
    <div className="world" aria-hidden="true"><div className="scene"/><div className="sparks" aria-hidden="true">{sparkStyles.map((style, i) => <i key={i} style={style}/>)}</div></div>
    <Opening/>
    <div className="opening"><section id="home">
      <div key="heroPortrait" className="heroPortrait" aria-hidden="true"/>
      
      <div key="veil" className="veil" aria-hidden="true"/>
      <a key="descend" className="descend" href="#events">Scroll to explore <span aria-hidden="true">↓</span></a>
      <canvas key="blades" className="blades" aria-hidden="true"/>
      <canvas key="energy" className="energy" aria-hidden="true" />
      <div key="seal" className="seal" aria-hidden="true">
        <div className="sigil"><Star/></div>
        <div className="impact"><span>2 DAYS</span><em>{competitionCount} COMPETITIONS</em></div>
      </div>
      
      <div key="intro" className="intro">
        <div className="label">MLCOE TechZest &nbsp; / &nbsp; {site.edition}</div>
        <h1 aria-label={site.festName}>{festLetters.map((letter,i)=><span key={i} aria-hidden="true"><b>{letter}</b></span>)}</h1>
        <div className="facts">
          <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18"/></svg>{site.datesLabel}
          <b aria-hidden="true"/>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>{site.college}
        </div>
        <div className="actions"><a className="cta" href="#events">Explore events <span aria-hidden="true">&darr;</span></a><a href="#register">{registrationReady ? "Register now" : "Entry info"} <span aria-hidden="true">&darr;</span></a></div>
      </div>
    </section></div>
    <div className="tape">{tapeCopies.map(i=><div key={i} aria-hidden={i!==0}><Star/>2 Days<Star/>{competitionCount} Competitions<Star/>MLCOE TechZest<Star/>{site.datesLabel}</div>)}</div>
    <TrackDeck/>

    <Timeline/>
    <Awards/>
    <FestivalFAQ/>
    <section id="register" aria-labelledby="registration-title">
      <div>
        <h2 id="registration-title">Registration</h2>
        {registrationReady ? <ApplyButton/> : <p>Registration is not open yet. We’ll post the entry link and fees here.</p>}
      </div>
      <a className="calendar" download href="/techzest-2027.ics">Save both dates <span aria-hidden="true">&darr;</span></a>
    </section>
  </main>
  <footer className="siteFooter">
    <div className="footerInfo">
      <div className="footerIdentity">
        <svg aria-hidden="true" viewBox="0 0 48 48" width="54" height="54"><use href="#crest"/></svg>
        <div><strong>{site.college} TechZest</strong><p>{site.datesLabel}</p></div>
      </div>
      <nav aria-label="Footer">
        {navItems.map(({label, href}) => <a key={label} href={href}>{label}</a>)}
        <a href="#register">Registration</a>
      </nav>
    </div>
    <div className="footerMark" data-name={site.festName} aria-hidden="true">{site.festName}</div>
    <div className="footerBase">
      <span>&copy; {site.edition} {site.festName} &middot; {site.college}</span>
      <a href="#top">Back to top <span aria-hidden="true">&uarr;</span></a>
    </div>
  </footer></>;
}
