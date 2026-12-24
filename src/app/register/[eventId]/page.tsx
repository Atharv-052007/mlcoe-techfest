import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import RegistrationPage from "@/components/RegistrationPage";
import { events, site } from "@/lib/site";

type Props = { params: Promise<{ eventId: string }> };

export function generateStaticParams() {
  return events.map(({ id }) => ({ eventId: id }));
}

async function getEvent(params: Props["params"]) {
  const { eventId } = await params;
  return events.find(({ id }) => id === eventId) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEvent(params);
  const title = `Register for ${event.name} | ${site.festName} ${site.edition}`;
  const description = [event.branch, event.team, event.duration, event.fee].join(" · ");
  return { title, description, openGraph: { title, description }, twitter: { title, description } };
}

async function EventForm({ params }: Props) {
  const event = await getEvent(params);
  return <RegistrationPage key={event.id} event={event} />;
}

export default function EventRegistration({ params }: Props) {
  return (
    <Suspense fallback={<div role="status" style={{ padding: "12vh var(--side)" }}>Loading registration…</div>}>
      <EventForm params={params} />
    </Suspense>
  );
}
