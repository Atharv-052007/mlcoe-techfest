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
    const query=matchMedia("(prefers-reduced-motion:no-preference)");
    let city:ReturnType<typeof createCity>;
    let ready=false;
    let lastProgress=-1;
    function update(){
      if(!ready) return;
      const rect=section.getBoundingClientRect();
      const p=Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height-canvas.clientHeight)));
      if(p===lastProgress) return;
      lastProgress=p;
      const smooth=(v:number)=>{
        const x=Math.max(0,Math.min(1,v));
        return x*x*(3-2*x);
      };
      // Slow at the gate, then accelerate through it as the second day opens.
      const approach=smooth((p-.09)/.38);
      const exit=smooth((p-.5)/.41);
      const travel=(approach+exit)/2;
      city?.move(travel);
      if(!city) section.style.setProperty("--travel",String(travel));
      setActive(Math.round(p*(milestones.length-1)));
      const wipe=smooth((p-.31)/.15);
      const reveal=smooth((p-.54)/.15);
      section.style.setProperty("--cut",(wipe-reveal).toString());
      section.style.setProperty("--night",smooth((p-.43)/.12)*-186+"deg");
      section.style.setProperty("--seal",String(smooth((p-.39)/.07)-smooth((p-.53)/.07)));
      section.style.setProperty("--progress",p*100+"%");
    }
    // Reserve the sticky section immediately, but build its geometry only on approach.
    const approachObserver=new IntersectionObserver(([entry])=>{
      if(!query.matches || !entry.isIntersecting || ready) return;
      approachObserver.disconnect();
      city=createCity(canvas);
      ready=true;
      section.classList.toggle("flatFlight",!city);
      update();
    },{rootMargin:"100% 0px"});
    function setup(){
      approachObserver.disconnect();
      city?.dispose();
      city=undefined;
      ready=false;
      section.classList.remove("flatFlight");
      lastProgress=-1;
      section.classList.toggle("immersive",query.matches);
      if(query.matches) approachObserver.observe(section);
    }
    setup();
    const size = new ResizeObserver(update);
    size.observe(document.body);
    size.observe(canvas);
    query.addEventListener("change",setup);
    window.addEventListener("scroll",update,{passive:true});
    window.addEventListener("resize",update);
    return ()=>{
      approachObserver.disconnect();
      size.disconnect();
      query.removeEventListener("change",setup);
      window.removeEventListener("scroll",update);
      window.removeEventListener("resize",update);
      city?.dispose();
      section.classList.remove("immersive","flatFlight");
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
      <svg className="gateCrest" viewBox="0 0 48 48" aria-hidden="true"><use href="#crest"/></svg>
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
