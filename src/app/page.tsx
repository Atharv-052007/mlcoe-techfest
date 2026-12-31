"use client";

import ContactDetails from "./contact/ContactDetails";
import { PolicyLinks } from "@/components/Policies";
import Artwork from "@/components/Artwork";
import Image from "next/image";
import Link from "next/link";
import FestivalFAQ from "@/components/FestivalFAQ";
import HeroSeal from "@/components/HeroSeal";
import Awards from "@/components/Awards";
import Opening from "@/components/Opening";
import TrackDeck from "@/components/TrackDeck";
import Eagle from "@/components/Eagle";
import Timeline from "@/components/Timeline";
import { useRegistrationIntent } from "@/components/useRegistrationIntent";
import { useMotion } from "@/components/useMotion";
import { useState, type CSSProperties } from "react";
import { eventCount, site } from "@/lib/site";
import { usePageTransition } from "@/components/PageTransition";

const navItems = ["Events", "Timeline", "Prizes", "FAQ"].map((label) => ({
  label,
  href: "#" + label.toLowerCase(),
}));
const starAngles = [0, 90, 180, 270] as const;
const tapeCopies = [0, 1, 2, 3] as const;
const festLetters = site.festName.split("");
const sparkStyles: CSSProperties[] = Array.from({ length: 12 }, (_, i) => ({
  left: `${4 + ((i * 5) % 12) * 8}%`,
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
  useRegistrationIntent();
  const [sceneReady, setSceneReady] = useState(false);
  const [menu, toggle] = useState(false);
  const { navigate } = usePageTransition();
  const openCommittees = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    toggle(false);
    navigate("/committees", {label:"COMMITTEES", sublabel:site.festName});
  };
  return <>
    <Opening sceneReady={sceneReady} />
    <header onKeyDown={event=>{if(event.key==="Escape") toggle(false)}}>
      <a className="brand" href="#top" onClick={()=>toggle(false)}><Image src={site.collegeLogo} alt={site.collegeFullName + ", Pune"} width={1489} height={295} unoptimized className="brandLogo" /></a>
      <nav aria-label="Main" id="navigation" className={menu?"open":""}>
        {navItems.map(({label, href})=><a key={label} href={href} onClick={()=>toggle(false)}>{label}</a>)}
        <Link href="/contact" onClick={() => toggle(false)}>Contact</Link>
        <Link href="/committees" onNavigate={openCommittees}>Committees</Link>
      </nav>
      <a className="cta" href="#events" onClick={() => toggle(false)}>Register <span aria-hidden="true">&rarr;</span></a>
      <button type="button" className="menu" aria-controls="navigation" aria-expanded={menu} aria-label="Toggle navigation" onClick={()=>toggle(!menu)}>{menu?"×":"☰"}</button>
    </header>
    <main id="top">
    <div className="world" aria-hidden="true"><div className="scene"/><div className="sparks" aria-hidden="true">{sparkStyles.map((style, i) => <i key={i} style={style}/>)}</div></div>
    <div className="opening"><section id="home">
      <div key="heroPortrait" className="heroPortrait" aria-hidden="true">
        <Artwork file="goku.webp" sizes="(orientation: portrait) min(88vw, 55vh), min(47vw, 61vh)" priority />
      </div>
      
      <div key="veil" className="veil" aria-hidden="true"/>
      <a key="descend" className="descend" href="#events"><span aria-hidden="true"/>Scroll to explore</a>
      <canvas key="blades" className="blades" aria-hidden="true"/>
      <canvas key="energy" className="energy" aria-hidden="true" />
      <HeroSeal key="seal" />
      
      <div key="intro" className="intro">
        <h1 aria-label={`${site.festName} ${site.edition}`}>
          {festLetters.map((letter,i)=><span key={i} aria-hidden="true"><b>{letter}</b></span>)}
          <small className="heroYear">{site.edition}</small>
        </h1>
        <div className="facts">
          <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18"/></svg>{site.datesLabel}
          <b aria-hidden="true"/>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>{site.collegeFullName}
        </div>
      </div>
    </section></div>
    <div className="tape">{tapeCopies.map(i=><div key={i} aria-hidden={i!==0}><Star/>2 Days<Star/>{eventCount} Events<Star/>MLCOE TechZest<Star/>{site.datesLabel}</div>)}</div>
    <TrackDeck/>
    <Eagle/>
    <Timeline onReady={setSceneReady} />
    <Awards/>
    <FestivalFAQ/>
    <section id="contact" aria-labelledby="contact-title">
      <div className="contactHeading">
        <h2 id="contact-title">Contact Us</h2>
        <Link href="/contact">Open contact page &#8599;</Link>
      </div>
      <ContactDetails />
    </section>
  </main>
  <footer className="siteFooter">
    <div className="footerPoster">
      <div className="footerMark">
        <Image src="/techzest-2027-v2.svg" width={3264} height={1130} alt={site.festName + " " + site.edition} unoptimized />
      </div>
      <div className="footerPanels" aria-hidden="true"><i/><i/><i/></div>
    </div>
    <div className="footerInfo">
      <div className="footerIdentity">
        <small>Organised by</small>
        <div className="footerCollege">
          <Image src="/mes-crest.png" alt="MES" width={76} height={76} />
          <strong>{site.collegeFullName}</strong>
        </div>
        <p>Maharashtra Education Society, Pune</p>
        <div className="footerSocial" role="group" aria-label="MLCOE website and social media">
          {[
            ["College website", "https://mlcoe.mespune.in/"],
            ["Instagram", "https://www.instagram.com/mesmlcoe/"],
            ["LinkedIn", "https://www.linkedin.com/company/109157017/"],
            ["YouTube", "https://www.youtube.com/@mesmlcoe"],
            ["Facebook", "https://www.facebook.com/mesmlcoe"],
          ].map(([platform, url]) => (
            <a key={platform} href={url} target="_blank" rel="noopener noreferrer" aria-label={platform} title={platform}>
              <svg viewBox="0 0 24 24" width="23" height="23" fill="currentColor" aria-hidden="true">
                {platform === "College website" && <g fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/></g>}
                {platform === "Instagram" && <g fill="none" stroke="url(#footerInstagram)" strokeWidth="2"><defs><linearGradient id="footerInstagram" gradientUnits="userSpaceOnUse" x1="3" y1="23" x2="19" y2="1"><stop stopColor="#ff9a00"/><stop offset=".5" stopColor="#e1306c"/><stop offset="1" stopColor="#833ab4"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="6"/><circle cx="12" cy="12" r="4.6"/><circle cx="17.6" cy="6.4" r=".5"/></g>}
                {platform === "LinkedIn" && <path d="M2 8h4v14H2zM4 1.5a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 1 0 0-4.6M9 8h4v2c1-1.6 2.5-2.4 4.4-2.4 3.5 0 4.6 2.3 4.6 6V22h-4.2v-7.7c0-2-.5-3.1-2.2-3.1-1.8 0-2.5 1.3-2.5 3.2V22H9z"/>}
                {platform === "YouTube" && <path fillRule="evenodd" d="M12 4C2 4 1 4.4 1 12s1 8 11 8 11-.4 11-8-1-8-11-8M10 8.5v7l6-3.5z"/>}
                {platform === "Facebook" && <path d="M14 22V13h3.1l.6-3.6H14V7c0-1 .5-1.9 2.1-1.9H18V2a20 20 0 0 0-3-.3c-3.1 0-5 1.9-5 5.1v2.6H6.6V13H10v9Z"/>}
              </svg>
            </a>
          ))}
        </div>
      </div>
      <nav aria-label="Footer">
        <small>Explore</small>
        {navItems.map(({label, href}) => <a key={label} href={href}>{label}</a>)}
        <a href="#contact">Contact</a>
        <Link href="/committees" onNavigate={openCommittees}>Committees</Link>
        <a href="#events">Register &#8599;</a>
      </nav>
      <div className="footerDates">
        <small>Festival dates</small>
        <strong>{site.datesLabel}</strong>
        <small className="venueLabel">Venue</small>
        <address>
          <a href="https://www.google.com/maps/search/?api=1&query=MES+Mukunddas+Lohia+College+of+Engineering+Karve+Road+Pune+411004" target="_blank" rel="noopener noreferrer">
            MLCOE, Abasaheb Garware Campus<br/>Karve Road, Pune 411004
            <span aria-hidden="true">&#8599;</span>
          </a>
        </address>
      </div>
    </div>
    <div className="footerBase">
      <span>&copy; {site.edition} {site.festName} &middot; {site.college}</span>
      <PolicyLinks />
      <a href="#top">Back to top <span aria-hidden="true">&uarr;</span></a>
    </div>
  </footer></>;
}
