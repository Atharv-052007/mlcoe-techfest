import { useEffect, useRef, useState } from "react";
import { milestones } from "@/lib/site";
import { getLenisInstance } from "@/lib/scroll";
import { createCity } from "./city";

export default function Timeline() {
  const area = useRef<HTMLElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const [active,setActive] = useState(0);

  useEffect(()=>{
    const section=area.current!;
    const canvas=view.current!;
    const query=matchMedia("(prefers-reduced-motion:no-preference) and (min-height:540px)");
    let city:ReturnType<typeof createCity>;
    function update(){
      if(!city) return;
      const rect=section.getBoundingClientRect();
      const p=Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height-canvas.clientHeight)));
      const chapter=p*(milestones.length-1);
      const fraction=chapter%1;
      city.move(Math.floor(chapter)+fraction*fraction*(3-2*fraction));
      setActive(Math.round(chapter));
      section.style.setProperty("--progress",p*100+"%");
    }
    function setup(){
      city?.dispose();
      city=query.matches?createCity(canvas):undefined;
      section.classList.toggle("immersive",!!city);
      update();
    }
    setup();
    const size = new ResizeObserver(update);
    size.observe(document.body);
    size.observe(canvas);
    query.addEventListener("change",setup);
    window.addEventListener("scroll",update,{passive:true});
    window.addEventListener("resize",update);
    return ()=>{
      size.disconnect();
      query.removeEventListener("change",setup);
      window.removeEventListener("scroll",update);
      window.removeEventListener("resize",update);
      city?.dispose();
      section.classList.remove("immersive");
    };
  },[]);

  function jump(i:number){
    const rect=area.current!.getBoundingClientRect();
    const top=window.scrollY+rect.top+(rect.height-view.current!.clientHeight)*i/(milestones.length-1);
    const lenis=getLenisInstance();
    if(lenis) lenis.scrollTo(top,{duration:1.15});
    else window.scrollTo({top,behavior:"smooth"});
  }

  return <section id="timeline" ref={area} aria-labelledby="timeline-title">
    <div className="flight">
      <canvas ref={view} aria-hidden="true"/>
      <div className="cityTitle">
        <div className="label">02 / Techfest 2027</div>
        <h2 id="timeline-title">Timeline</h2>
      </div>
      <ol id="schedule">
        {milestones.map((m,i)=><li key={m.title} className={i===active?"current":""}>
          <small>{m.date}</small><h3>{m.title}</h3><p>{m.desc}</p>
        </li>)}
      </ol>
      <div className="cityNav" role="group" aria-label="Jump to festival day">
        {milestones.map((m,i)=><button key={m.title} aria-label={`Day ${i+1}: ${m.title}`} aria-current={active===i?"step":undefined} onClick={()=>jump(i)}>Day {i+1}</button>)}
      </div>
    </div>
  </section>;
}
