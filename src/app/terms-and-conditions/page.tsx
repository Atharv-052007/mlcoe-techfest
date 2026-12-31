import Link from "next/link";
import { FestivalInfoPage } from "@/components/Policies";

export const metadata = { title: "Terms & Conditions | TECHZEST" };

export default function Page() {
  return (
    <FestivalInfoPage title="Terms & Conditions">
      <article>
        <time dateTime="2026-01">Last updated: January 2026</time>

        <h2>Acceptance of Terms</h2>
        <p>By registering for and participating in TECHZEST 2027 (“the Festival”), you agree to be bound by these Terms and Conditions. If you do not agree with any part of these terms, you should not register for the event.</p>

        <h2>Eligibility</h2>
        <ul>
          <li>Participants must be currently enrolled students at a recognized university or college.</li>
          <li>Teams must consist of 3 to 4 members.</li>
          <li>All team members must provide valid student identification during verification.</li>
        </ul>

        <h2>Registration &amp; Fees</h2>
        <p>Registration must be completed through the <Link href="/register">official registration portal</Link>. Registration fees are non-refundable unless the organizers cancel the event indefinitely. In that case, the organizing committee may issue a full refund at its discretion under the <Link href="/refund-policy">Refund &amp; Cancellation Policy</Link>. Teams are responsible for ensuring that all details provided during registration are accurate.</p>

        <h2>Code of Conduct</h2>
        <p>All participants are expected to treat others with respect and maintain professional conduct. We have a zero-tolerance policy for harassment, discrimination, or offensive behavior. Violations may result in immediate disqualification and removal from the event.</p>

        <h2>Intellectual Property</h2>
        <p>Participants retain ownership of all intellectual property rights to their submissions. However, by participating, you grant the organizers and sponsors a non-exclusive license to use, display, and promote your project for marketing and educational purposes related to the Festival.</p>

        <h2>Liability</h2>
        <p>The organizers are not responsible for any personal injury, loss, or damage to property incurred during the event. Participants are responsible for their own belongings and safety.</p>

        <h2>Contact Information</h2>
        <p>For any queries regarding these terms, please <Link href="/contact">contact us</Link>.</p>
      </article>
    </FestivalInfoPage>
  );
}
