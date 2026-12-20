import { useState } from "react";
import { site } from "@/lib/site";

const topics = [
  {
    title: "General",
    items: [
      ["What is TechZest?", "MLCOE TechZest is MLCOE’s two-day technical festival. Six team competitions cover tech trivia, generative AI, full-stack development, UI design, code repair and circuit design. Esports and the free EggVerse activity are also open to all students."],
      ["When is the festival?", "Friday, 12 February and Saturday, 13 February 2027. We’ll share the venue and individual event times once they’re confirmed."],
      ["Can I compete on both days?", "The schedule and rules for entering multiple events are still being finalised. Check the time slots before choosing your events."],
      ["What can my team win?", "The prize pool and individual competition prizes will be announced here."],
    ],
  },
  {
    title: "Teams",
    items: [
      ["Can students from other colleges enter?", "Yes. Every competition, including Esports and EggVerse, is open to students of any year from MLCOE and any other college."],
      ["Is there any year restriction?", "No. All events are open to students of any year, from FE to BE, at MLCOE and other colleges."],
      ["How many people do I need on my team?", "That Time I Prompted a New World requires exactly two participants. The other five technical competitions take teams of two to four. The Last Titan (Esports) requires exactly four players."],
      ["Who can enter The Last Titan (Esports) and which game will we play?", "Any student from MLCOE or another college, of any year, can enter. Each squad needs exactly four players. The organisers will choose between BGMI and Garena Free Fire."],
      ["Who can join EggVerse?", "EggVerse is a proposed free smartboard activity open to students of any year from MLCOE and any other college. Teams would have two to four members."],
    ],
  },
  {
    title: "Registration",
    items: [
      ["Where do I register?", "Click Register in the top navigation bar or in the registration section below to open the MLCOE TechZest registration page."],
      ["How much does it cost?", "The fee per student for technical competitions and Esports is yet to be announced. The proposed EggVerse activity is free."],
      ["How do I save the dates?", "Use the calendar download below to add both festival days to your calendar. Saving the dates does not register your team."],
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
        <div className="faqPortrait" aria-hidden="true" />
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
