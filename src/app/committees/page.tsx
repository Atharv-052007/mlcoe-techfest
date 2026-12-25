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

type Member = { role: string; focus: string; name?: string; photo?: string; linkedin?: string };

const committees: Member[] = [
  {
    role: "Faculty Coordinator & IIC Convener",
    name: "Asst. Prof. Ketan V. Karandikar",
    focus: "Faculty guidance & overall co-ordination of the event",
    photo: "/faculty-coordinator.jpg",
    linkedin: "https://www.linkedin.com/in/ketankarandikar/",
  },
  {
    role: "Event Lead",
    name: "Prathamesh Bhujbal",
    focus: "Competition planning, schedules and event-day coordination.",
    photo: "/prathamesh-bhujbal.webp",
    linkedin: "https://www.linkedin.com/in/prathamesh-bhujbal-psb/",
  },
  {
    role: "Technical Head",
    name: "Atharv Chougule",
    focus: "Technical setup, platforms and support during competitions.",
    photo: "/technical-head.png",
    linkedin: "https://www.linkedin.com/in/atharv-chougule-626452393/",
  },
  {
    role: "Finance Head",
    name: "Ranveer Marne",
    focus: "Budgeting, payment tracking and financial coordination for the fest.",
    photo: "/ranveer-marne.webp",
    linkedin: "https://www.linkedin.com/in/ranveer-marne-74b597365",
  },
  {
    role: "Sponsorship Team Head",
    name: "Tanaya Rathi",
    focus: "Sponsorship outreach, partner communication and sponsor coordination for the fest.",
    photo: "/tanaya-rathi.webp",
    linkedin: "https://www.linkedin.com/in/tanaya-rathi42/",
  },
  { role: "Social Media Lead", focus: "Digital announcements, live updates and festival coverage." },
  {
    role: "Volunteer Head",
    name: "Yuvraj Kanade",
    focus: "Volunteer assignments and on-site support for participants.",
    photo: "/yuvraj-kanade.webp",
    linkedin: "https://www.linkedin.com/in/yuvraj-kanade-b3262839a",
  },
  {
    role: "Decoration Head",
    name: "Samruddhi Pawar",
    focus: "Stage design, venue decor and themed installations.",
    photo: "/samruddhi-pawar.webp",
    linkedin: "https://www.linkedin.com/in/samruddhi-pawar-3787443ab",
  },
  {
    role: "Registration & Hospitality Head",
    name: "Aditi Temghare",
    focus: "Team check-in, registration queries and hospitality for participants.",
    photo: "/aditi-temghare.webp",
    linkedin: "https://www.linkedin.com/in/aditee-temghare-4103103ab",
  },
];

function Portrait({role, name, photo}: Member) {
  return <div className={`${styles.portrait} ${role === "Faculty Coordinator" ? styles.faculty : ""}`}>
      {photo ? <Image src={photo} alt={name || role} fill unoptimized /> :
        <svg viewBox="0 0 240 280" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <path fill="currentColor" d="M0 280v-9q4-35 38-48l51-21 4-27q-14-12-17-32-8-3-9-18-1-11 6-9C62 67 88 48 120 48s58 19 47 68q7-2 6 9-1 15-9 18-3 20-17 32l4 27 51 21q34 13 38 48v9Z"/>
        </svg>}
    </div>;
}

export default function Committees() {
  return <>
    <header className={styles.bar}>
      <Link href="/" className="brand"><Image src={site.collegeLogo} alt={site.collegeFullName} width={1489} height={295} unoptimized className="brandLogo" /></Link>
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
              <div className={styles.name}>
                {member.name || "To be announced"}
                {member.linkedin && (
                  <a className={styles.linkedin}
                    href={member.linkedin}
                    aria-label={`View ${member.name || member.role} on LinkedIn`}
                    target="_blank" rel="noopener noreferrer">
                    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                      <rect width="24" height="24" rx="3" fill="currentColor"/>
                      <path fill="white" d="M4 9h3.4v11H4zm1.7-5.5a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM10 9h3.2v1.5c.6-1.1 1.8-1.8 3.4-1.8 3.1 0 3.9 2 3.9 5V20H17v-5.6c0-1.5-.3-2.7-1.7-2.7-1.6 0-1.9 1.3-1.9 2.7V20H10z"/>
                    </svg>
                  </a>
                )}
              </div>
            </div>
            <Portrait {...member}/>
          </section>
        ))}
      </div>
      <div className={styles.end}><b>{site.college} / {site.festName} {site.edition}</b><Link href="/#events">Explore events &#8594;</Link></div>
    </main>
  </>;
}
