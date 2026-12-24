import Artwork from "@/components/Artwork";
import { useState } from "react";
import { eligibility, events, site } from "@/lib/site";

const topics = [
  {
    title: "General",
    items: [
      ["What is TechZest?", "MLCOE TechZest is MLCOE’s two-day technical festival. Six team competitions cover tech trivia, generative AI, full-stack development, UI design, code repair and circuit design. You can also enter Free Fire or BGMI, or fly a drone for fun."],
      ["When is the festival?", "Friday, 12 February and Saturday, 13 February 2027. We’ll share the venue and individual event times once they’re confirmed."],
      ["Can I compete on both days?", "The schedule and rules for entering multiple events are still being finalised. Check the time slots before choosing your events."],
      ["What can my team win?", "The prize pool and individual competition prizes will be announced here."],
    ],
  },
  {
    title: "Teams",
    items: [
      ["Who can enter?", eligibility],
      ["How many people do I need on my team?", "Tech Quiz, Gen AI Arena and AI & ML require exactly two members. CE, IT and ENTC accept teams of two to four. Each esports game requires four players. Drone Bebop is solo."],
      ["When are the esports events?", "The Last Titan (Free Fire) is planned for Day 1 and The Last Shinobi (BGMI) for Day 2. Each runs for four hours. The days are tentative."],
      ["How does Drone Bebop work?", "Fly solo through a drone obstacle course and try to beat the high score. This is a fun activity on both days. Entry is ₹50 per person."],
    ],
  },
  {
    title: "Registration",
    items: [
      ["Where do I register?", "Click Register in the top navigation bar or in the registration section below to open the MLCOE TechZest registration page."],
      ["How much does it cost?", events.map((event) => event.name + ": " + event.fee).join(". ") + "."],
      ["How do I save the dates?", "Use the calendar download below to add both festival days to your calendar. Saving the dates does not register you."],
    ],
  },
];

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
          {topic.items.map(([question, answer], index) => (
            <details key={question} name="festival-faq" open={index === 0}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
