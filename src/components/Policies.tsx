import Image from "next/image";
import Artwork from "@/components/Artwork";
import Link from "next/link";
import { site } from "@/lib/site";
import styles from "@/app/committees/page.module.css";

export function PolicyLinks() {
  return (
    <div className="policyLinks" role="group" aria-label="Contact and policies">
      <Link href="/contact">Contact Us</Link>
      <Link href="/privacy-policy">Privacy Policy</Link>
      <Link href="/refund-policy">Refund Policy</Link>
      <Link href="/terms-and-conditions">Terms and Conditions</Link>
    </div>
  );
}

export function FestivalInfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <header className={styles.bar}>
        <Link href="/" className="brand"><Image src={site.collegeLogo} alt={site.collegeFullName} width={1489} height={295} unoptimized className="brandLogo" /></Link>
        <Link href="/">&#8592; Back home</Link>
      </header>
      <main className={styles.page + " policyPage"}>
        <div className={styles.intro}>
          <div className={styles.banner} aria-hidden="true">
            {["Levi.webp", "Killua_Zoldyck.webp", "Sung_Jinwoo.webp"].map(file => (
              <i key={file}><Artwork file={file} sizes="max(28vw, 220px)" priority /></i>
            ))}
          </div>
          <div className="label">{site.college} / {site.festName} {site.edition}</div>
          <h1 className="policyTitle">{title}</h1>
          <p>{site.collegeFullName}, Pune</p>
        </div>
        {children}
      </main>
      <footer className={styles.end}>
        <PolicyLinks />
        <Link href="/">Back home &#8594;</Link>
      </footer>
    </>
  );
}

export function PolicyPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <FestivalInfoPage title={title}>
      <article>
        {children}
        <h2>Contact the organizers</h2>
        <p><Link href="/contact">Contact us</Link> for assistance. Include your event name and registration reference if you have one.</p>
      </article>
    </FestivalInfoPage>
  );
}
