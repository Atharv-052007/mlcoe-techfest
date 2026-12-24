import Image from "next/image";
import trophy from "../../public/techzest-cup.webp";

export default function Awards() {
  return <section id="prizes" aria-labelledby="pool">
    <div className="label">03 / Prize pool</div>
    <div className="prizeSeal">
      <canvas aria-hidden="true" />
      <Image className="trophy" src={trophy} alt="Gold trophy with the MES crest and TechZest 2027 logo" unoptimized />
    </div>
    <h2 id="pool">To be announced</h2>
    <p>Prizes for the six technical competitions and two esports tournaments will be announced here. Drone Bebop is played for fun.</p>
  </section>;
}
