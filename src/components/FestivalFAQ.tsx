import Artwork from "@/components/Artwork";
import { useState } from "react";
import { eligibility, events, site } from "@/lib/site";

const topics = [
  {
    title: "General",
    items: [
      ["What can I do at TechZest?", "Take a tech quiz, create with generative AI, build an app, design an interface, repair an app or design a circuit. You can also play Free Fire or BGMI with a squad, or fly a drone solo."],
      ["When is TechZest?", "Friday, 12 February and Saturday, 13 February 2027. Drone Bebop runs on both days. The six technical events are still awaiting dates, times and venues."],
      ["When are Free Fire and BGMI?", "The Last Titan (Free Fire) is planned for Friday and The Last Shinobi (BGMI) for Saturday. Each game lasts four hours. Both dates are tentative."],
      ["Can I enter more than one event?", "The organisers are still finalising the timetable and the rules for multiple entries."],
      ["What prizes can I win?", "The prize pool and individual awards are still to be announced. Drone Bebop is a fun activity outside the competition programme."],
    ],
  },
  {
    title: "Teams",
    items: [
      ["Can I enter an event run by another branch?", eligibility],
      ["Which events need exactly two people?", "Attack on Trivia (Tech Quiz), That Time I Prompted a New World (Gen AI Arena) and Weathering with Pixel (UI design) each require a pair."],
      ["Where can I enter with three or four people?", "Code X Code, From Legacy to Legendary and Dr. Volt accept teams of two, three or four. Free Fire and BGMI each require exactly four players."],
      ["Can I take part on my own?", "Yes. Drone Bebop is a solo drone obstacle course. Fly on either day and try to beat the high score."],
    ],
  },
  {
    title: "Registration",
    items: [
      ["How do I choose an event?", "Tap an event card or hover over it, then select Register to open that event’s form. The form currently checks your details on this device only. It does not reserve a place."],
      ["How much does each event cost?", events.map(event => (
        <span className="eventFeeRow" key={event.id}>
          <span>{event.name} ({event.branch})</span>
          <b>{event.fee === "Fee TBA" ? "To be announced" : event.fee}</b>
        </span>
      ))],
      ["Do I pay per team or per person?", "Each technical or esports fee covers one team in one event. Free Fire and BGMI have separate entries. Drone Bebop costs ₹50 per person."],
    ],
  },
] as const;

export default function FestivalFAQ() {
  const [selected, setSelected] = useState(0);
  const topic = topics[selected];
  return (
    <section id="faq" aria-labelledby="faq-title">
      <div className="faqIntro">
        <div className="label">04 / {site.festName} FAQ</div>
        <h2 id="faq-title">Got <em>questions?</em></h2>
        <div className="faqPortrait" aria-hidden="true">
          <Artwork file="Spike_Spiegel.webp" sizes="(max-width: 850px) 28vw, min(36vw, 560px)" />
        </div>
      </div>
      <div className="faqBody">
        <div className="faqTopics" role="group" aria-label="Question topics">
          {topics.map(({title}, index) => (
            <button key={title} type="button" aria-pressed={selected === index} aria-controls="questions"
              onClick={() => setSelected(index)}>{title}</button>
          ))}
        </div>
        <div id="questions" key={topic.title}>
          {topic.items.map(([question, answer]) => (
            <details key={question} name="festival-faq">
              <summary>
                {question}
                <svg className="faqToggle" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14" />
                  <path className="faqVertical" d="M12 5v14" />
                </svg>
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
