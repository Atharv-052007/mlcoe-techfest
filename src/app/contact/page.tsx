import ContactDetails from "./ContactDetails";
import { FestivalInfoPage } from "@/components/Policies";

export const metadata = {
  title: "Contact Us | TECHZEST",
  description: "Call the TECHZEST committee, find the festival venue or meet the organizing team.",
};

export default function ContactPage() {
  return (
    <FestivalInfoPage title="Contact Us">
      <ContactDetails />
    </FestivalInfoPage>
  );
}
