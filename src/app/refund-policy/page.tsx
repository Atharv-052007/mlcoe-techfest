import Link from "next/link";
import { FestivalInfoPage } from "@/components/Policies";

export const metadata = { title: "Refund & Cancellation Policy | TECHZEST" };

export default function Page() {
  return (
    <FestivalInfoPage title="Refund & Cancellation Policy">
      <article>
        <time dateTime="2026-01">Last updated: January 2026</time>

        <h2>Strict No-Refund Policy</h2>
        <p>All registration fees for TECHZEST 2027 are non-refundable and non-transferable under any circumstances.</p>
        <p>By registering for the event, you acknowledge and agree that:</p>
        <ul>
          <li>No refunds will be issued for cancellations, withdrawals, or no-shows by participants or teams.</li>
          <li>No refunds will be provided in the event of disqualification due to a violation of the Code of Conduct or event rules.</li>
          <li>The registration fee covers the costs of organizing the event, logistics, and amenities, which are incurred in advance.</li>
        </ul>

        <h2>Event Cancellation or Postponement</h2>
        <p>If the organizers cancel or postpone TECHZEST 2027, the following terms apply:</p>
        <ul>
          <li><b>Cancellation:</b> If the event is cancelled indefinitely, a full refund of the registration fee may be processed at the sole discretion of the organizing committee.</li>
          <li><b>Postponement:</b> Your registration will automatically carry forward to the new dates. No refunds will be issued in case of postponement.</li>
        </ul>

        <h2>Team Modifications</h2>
        <p>Please ensure all team details are correct before submitting your registration. Once submitted, team details cannot be changed under any circumstances.</p>
        <p>This includes:</p>
        <ul>
          <li>Adding new members to the team.</li>
          <li>Removing existing members from the team.</li>
          <li>Swapping or substituting team members.</li>
        </ul>

        <h2>Contact Us</h2>
        <p>For any questions about this policy, please <Link href="/contact">contact the TECHZEST organizing committee</Link>.</p>
      </article>
    </FestivalInfoPage>
  );
}
