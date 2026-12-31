import { FestivalInfoPage } from "@/components/Policies";
import Link from "next/link";

export const metadata = { title: "Privacy Policy | TECHZEST" };

export default function Page() {
  return (
    <FestivalInfoPage title="Privacy Policy">
      <article>
        <time dateTime="2026-01">Last updated: January 2026</time>

        <h2>Introduction</h2>
        <p>Welcome to TECHZEST 2027 (“we,” “our,” or “us”). We are committed to protecting your privacy and ensuring you have a positive experience on our website. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website or participate in our festival.</p>

        <h2>Information We Collect</h2>
        <p>We may collect personal information that you voluntarily provide when you register for the festival, request information about our events or services, participate in activities on the website, or <Link href="/contact">contact us</Link>.</p>
        <ul>
          <li><b>Personal data:</b> Name, email address, phone number, university or college name, and other similar contact data.</li>
          <li><b>Team details:</b> Team name, members’ information, and project ideas.</li>
        </ul>

        <h2>Use of Your Information</h2>
        <p>We use the information we collect or receive to:</p>
        <ul>
          <li>Facilitate account creation and sign-in.</li>
          <li>Send you administrative information, such as event updates, rule changes, and schedules.</li>
          <li>Respond to your inquiries and offer support.</li>
          <li>Request feedback and contact you about your use of our platforms.</li>
        </ul>

        <h2>Sharing Your Information</h2>
        <p>We may share your information in the following situations:</p>
        <ul>
          <li><b>With sponsors:</b> We may share participant data with our authorized sponsors for recruiting or promotional purposes, as permitted by the festival terms.</li>
          <li><b>For legal reasons:</b> We may share information if we believe it is necessary to respond to legal process, investigate or remedy potential violations of our policies, or protect the rights, property, and safety of others.</li>
        </ul>

        <h2>Security of Your Information</h2>
        <p>We use administrative, technical, and physical security measures to help protect your personal information. While we have taken reasonable steps to secure the personal information you provide to us, please be aware that despite our efforts, no security measures are perfect or impenetrable, and no method of data transmission can be guaranteed against any interception or other type of misuse.</p>
      </article>
    </FestivalInfoPage>
  );
}
