import type { Metadata } from "next";
import Image from "next/image";
import Artwork from "@/components/Artwork";
import Link from "next/link";
import { site } from "@/lib/site";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Committees | TECHZEST 2027 | MLCOE",
  description: "Meet the faculty coordinator and student leads organising MLCOE TechZest 2027.",
};

type Member = { role: string; focus: string; name?: string; photo?: string };

const committees: Member[] = [
  { role: "Faculty Coordinator", focus: "Faculty guidance and coordination with the college." },
  { role: "Event Lead", focus: "Competition planning, schedules and event-day coordination." },
  { role: "Technical Lead", focus: "Technical setup, platforms and support during competitions." },
  { role: "Publicity Lead", focus: "Campus outreach and connections with other colleges." },
  { role: "Social Media Lead", focus: "Digital announcements, live updates and festival coverage." },
  { role: "Volunteer Lead", focus: "Volunteer assignments and on-site support for participants." },
  { role: "Decoration Lead", focus: "Stage design, venue decor and themed installations." },
  { role: "Registration Desk Lead", focus: "Team check-in, registration queries and participant assistance." },
];

function Portrait({role, name, photo}: Member) {
  return <div className={styles.portrait}>
      {photo ? <Image src={photo} alt={name || role} fill sizes="(max-width: 900px) 36vw, 230px"/> :
        <svg viewBox="0 0 240 280" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <path fill="currentColor" d="M0 280v-9q4-35 38-48l51-21 4-27q-14-12-17-32-8-3-9-18-1-11 6-9C62 67 88 48 120 48s58 19 47 68q7-2 6 9-1 15-9 18-3 20-17 32l4 27 51 21q34 13 38 48v9Z"/>
        </svg>}
    </div>;
}

export default function Committees() {
  return <>
    <header className={styles.bar}>
      <Link href="/" className="brand"><Image src={site.collegeLogo} alt={site.collegeFullName} width={593} height={115} unoptimized className="brandLogo" /></Link>
      <Link href="/">&#8592; Back home</Link>
    </header>
    <main className={styles.page}>
      <div className={styles.intro}>
        <div className={styles.banner} aria-hidden="true">
          {["Levi.webp", "Killua_Zoldyck.webp", "Sung_Jinwoo.webp"].map(file => (
            <i key={file}><Artwork file={file} sizes="max(28vw, 220px)" priority /></i>
          ))}
        </div>
        <div className="label">{site.college} / {site.festName} {site.edition}</div>
        <h1>Committees</h1>
        <p>{site.collegeFullName}, Pune</p>
      </div>
      <div className={styles.grid}>
        {committees.map((member,index) => (
          <section key={member.role} className={styles.panel} aria-labelledby={"lead-" + index}>
            <div className={styles.copy}>
              <div className={styles.index}>0{index+1} / {index === 0 ? "Faculty" : "Student committee"}</div>
              <h2 id={"lead-" + index}>{member.role}</h2>
              <p>{member.focus}</p>
              <div className={styles.name}>{member.name || "To be announced"}</div>
            </div>
            <Portrait {...member}/>
          </section>
        ))}
      </div>
      <div className={styles.end}><b>{site.college} / {site.festName} {site.edition}</b><Link href="/#events">Explore events &#8594;</Link></div>
    </main>
  </>;
}
