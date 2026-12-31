import Link from "next/link";
import { site } from "@/lib/site";
import styles from "./page.module.css";

const contacts = [
  { name: "Prathamesh Bhujbal", role: "Event Lead", phone: "7709230679" },
  { name: "Atharv Chougule", role: "Technical Head", phone: "7410182252" },
  { name: "Ranveer Marne", role: "Finance Head", phone: "8806506006" },
];

export default function ContactDetails() {
  return (
    <div className={styles.grid}>
      <div className={styles.office}>
        <div className={styles.label}>01 / Contact numbers</div>
        <h2>Festival enquiries</h2>
        {contacts.map(({ name, role, phone }) => (
          <a key={phone} href={`tel:+91${phone}`}>
            <span>{name}<span className={styles.role}>{role}</span></span>
            <span className={styles.number}>+91 {phone.slice(0, 5)} {phone.slice(5)}</span>
          </a>
        ))}
      </div>
      <div className={styles.venue}>
        <div className={styles.label}>02 / Venue</div>
        <h2>{site.datesLabel}</h2>
        <p>{site.collegeFullName}<br />Abasaheb Garware Campus<br />Karve Road, Pune 411004</p>
        <a href="https://www.google.com/maps/search/?api=1&query=MES+Mukunddas+Lohia+College+of+Engineering+Karve+Road+Pune+411004">Get directions &#8599;</a>
      </div>
      <div className={styles.team}>
        <Link href="/committees">Meet the organizers &#8594;</Link>
        <a href="https://www.instagram.com/mesmlcoe/">MLCOE on Instagram &#8599;</a>
      </div>
    </div>
  );
}
