import { milestones } from "@/lib/site";

export default function Timeline3D() {
  return (
    <section id="timeline" aria-labelledby="timeline-title">
      <div className="eclipse">
        <div className="sky-temple" aria-hidden="true" />
        <canvas className="shrine" aria-hidden="true" />
        <div className="chapter">
          <div className="label">02 / Schedule</div>
          <h2 id="timeline-title">Timeline</h2>
        </div>
        <ol id="schedule">
          {milestones.map((step, i) => (
            <li key={step.title}>
              <span aria-hidden="true">Gate 0{i + 1}</span>
              <small>{step.date}</small>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </li>
          ))}
        </ol>
        <div className="gateSteps" role="group" aria-label="Jump to milestone">
          {milestones.map((step,i)=>
            <button key={step.title} aria-label={step.title} title={step.title}>0{i+1}</button>
          )}
        </div>
      </div>
    </section>
  );
}
