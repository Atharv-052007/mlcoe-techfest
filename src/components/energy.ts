/** A scroll-driven plasma vortex. Render only while the transition is in view. */
export function energy(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  const portrait = canvas.parentElement?.querySelector(".heroPortrait");
  if (!ctx || !portrait) return;
  let palmX = 0, palmY = 0, imageScale = 0;
  let frame = 0;
  let progress = 0;
  const resize = new ResizeObserver(() => {
    const ratio = Math.min(1.5, devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    // Match the centered, contained 828 × 1357 portrait, including letterboxing.
    const box = portrait.getBoundingClientRect();
    const view = canvas.getBoundingClientRect();
    if (!view.width || !view.height) return;
    const scale = Math.min(box.width / 828, box.height / 1357);
    palmX = (box.left - view.left + box.width / 2 + (267 - 828 / 2) * scale) * canvas.width / view.width;
    palmY = (box.top - view.top + box.height / 2 + (378 - 1357 / 2) * scale) * canvas.height / view.height;
    imageScale = scale * ratio;
  });
  resize.observe(canvas);
  resize.observe(portrait);

  const tau = 2 * Math.PI;
  function draw(time: number) {
    if (!ctx) return;
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    frame = 0;
    if (progress <= 0 || progress >= 1 || !w || !h) return;
    const t = time / 1000;
    const size = Math.min(w, h);
    const smooth = (n:number) => {
      const x = Math.min(1, Math.max(0,n));
      return x*x*(3-2*x);
    };
    const charge = smooth(progress/.22);
    const travel = smooth((progress-.22)/.38);
    const burst = smooth((progress-.69)/.31);
    const cx = palmX + (w/2 - palmX)*travel;
    const cy = palmY + (h/2 - palmY)*travel + size*.09*Math.sin(travel*Math.PI);
    const core = imageScale*(15 + 27*charge);
    const radius = core*(1-travel) + size * (.025 + smooth(progress/.69)*.155 + burst*.92)*travel;
    ctx.save();
    ctx.translate(cx,cy);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, progress * 22, (1-progress)*6);
    const glow = ctx.createRadialGradient(0,0,0,0,0,radius*1.8);
    glow.addColorStop(0, "#e9ffff");
    glow.addColorStop(.23, "#5acbff");
    glow.addColorStop(.48, "#4246bbaa");
    glow.addColorStop(.7, "#7734bf55");
    glow.addColorStop(1, "#23116b00");
    ctx.fillStyle = glow;
    ctx.fillRect(-cx,-cy,w,h);

    // Curved filaments tighten around the core, then unfurl into the shockwave.
    ctx.save();
    ctx.globalAlpha *= 1-burst;
    const reach = radius*4*(1-travel) + Math.hypot(w,h)*travel;
    for(let i=0;i<6;i++){
      ctx.rotate(tau/6);
      const phase = t*1.9 + i*1.43 + travel*4;
      const span = reach*(.25+.16*Math.cos(phase));
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.bezierCurveTo(radius,-radius*2,span*.65,radius*Math.sin(phase)*3,span,0);
      const ribbon = ctx.createLinearGradient(0,0,span,0);
      ribbon.addColorStop(0,"#f2ffff");
      ribbon.addColorStop(.45,i%2?"#9b71ffba":"#4ebcffce");
      ribbon.addColorStop(1,"#649bff00");
      ctx.strokeStyle=ribbon;
      ctx.lineWidth=Math.min(size, radius*9)*(i%2 ? .004 : .008);
      ctx.stroke();
    }
    ctx.restore();

    for(let i=0;i<3;i++){
      const phase = (progress*3+i/3)%1;
      ctx.beginPath();
      ctx.ellipse(0,0,radius*(1+phase*2.5),radius*(1+phase*.9),t*.3+i,0,tau);
      ctx.strokeStyle="rgba(163,223,255,"+(.8*(1-phase))+")";
      ctx.lineWidth=1.5;
      ctx.stroke();
    }
    ctx.save();
    ctx.globalAlpha *= smooth((progress-.16)/.18);
    for(let i=0;i<120;i++){
      const angle=i*2.4+progress*.6;
      const phase=(i*.32719+t*.48+progress*1.7)%1;
      const d=radius+(1-phase)*Math.hypot(w,h)*.55;
      const length=(.08+.18*phase)*size;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle)*d, Math.sin(angle)*d);
      ctx.lineTo(Math.cos(angle+.03)*(d+length), Math.sin(angle+.03)*(d+length));
      ctx.strokeStyle=i%3?"#68bdff99":"#ecd6ffad";
      ctx.lineWidth=.6+i%3;
      ctx.stroke();
    }
    ctx.restore();
    for(let i=0;i<9;i++){
      ctx.beginPath();
      for(let j=0;j<=96;j++){
        const a=tau*j/96;
        const wave=Math.sin(a*5+t*3+i)*.08+Math.cos(a*9-t*4+i)*.06;
        const r=radius*(.85+i*.045+wave+.034*Math.sin(31*a+i+t*5));
        ctx.lineTo(r*Math.cos(a),r*Math.sin(a));
      }
      ctx.closePath();
      ctx.lineWidth=Math.min(radius*.09, i%3===0?2.5:1);
      ctx.strokeStyle=i%2?"#8deaffcc":"#b283ffbb";
      ctx.stroke();
    }
    ctx.restore();
    frame=requestAnimationFrame(draw);
  }
  return {
    set(value:number){
      progress=value;
      if (!frame) frame=requestAnimationFrame(draw);
    },
    dispose(){
      cancelAnimationFrame(frame);
      resize.disconnect();
      ctx.clearRect(0,0,canvas.width,canvas.height);
    }
  };
}
