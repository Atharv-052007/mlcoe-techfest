import type { Metadata } from "next";
import RegistrationPage from "@/components/RegistrationPage";
import { site } from "@/lib/site";

const pageTitle = `Register | ${site.festName} ${site.edition} | ${site.college}`;
const pageDescription = `Explore ${site.college} ${site.festName} ${site.edition} registration for six technical events, Free Fire, BGMI and Drone Bebop. ${site.datesLabel}.`;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
  },
};

export default function RegisterPage() {
  return <RegistrationPage />;
}
