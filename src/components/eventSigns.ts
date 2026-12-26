import { events } from "../lib/site";
import { encounters } from "./encounters";

export type SignAtlas = ReturnType<typeof paintSigns>;
export type WorkerSigns = Omit<SignAtlas, "canvas"> & {canvas:ImageBitmap};

// One lacquered festival noticeboard per stop. Keep all content inside the
// same trim, including long titles and the rupee glyph in the fallback font.
export function paintSigns(maxTextureSize: number) {
  const canvas = document.createElement("canvas");
  const columns = 3, rows = Math.ceil(encounters.length / columns), gutter = 4;
  const size = Math.min(1024, Math.floor((maxTextureSize / rows - 2*gutter)/4)*4);
  const width = size * .75;
  canvas.width = columns * (width + gutter * 2);
  canvas.height = rows * (size + gutter * 2);
  const ctx = canvas.getContext("2d")!;
  const fonts = getComputedStyle(document.documentElement);
  const display = fonts.getPropertyValue("--font-space-grotesk").trim() || "system-ui";
  const body = fonts.getPropertyValue("--font-jakarta").trim() || "system-ui";
  const mono = fonts.getPropertyValue("--font-jetbrains").trim() || "monospace";
  const ink = "#0c0819", paper = "#fff1d6", gold = "#f6bd33", red = "#a93424";
  function rect(x:number,y:number,w:number,h:number,fill:string) {
    ctx.fillStyle=fill; ctx.fillRect(x,y,w,h);
  }
  function label(text:string,x:number,y:number,px:number,max:number,color:string,font=display) {
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.font=`700 ${px}px ${font}`;
    const fit=Math.min(px,Math.floor(px*max/ctx.measureText(text).width));
    ctx.font=`700 ${fit}px ${font}`;
    ctx.fillStyle=color;
    ctx.fillText(text,x,y);
  }
  const tiles = encounters.map(({icon},index) => {
    const left = (index % columns) * (width + gutter * 2) + gutter;
    const top = Math.floor(index / columns) * (size + gutter * 2) + gutter;
    ctx.setTransform(size/1024,0,0,size/1024,left,top);
    const event=events[index];
    rect(24,28,720,970,ink);
    rect(42,50,684,922,gold);
    rect(50,58,668,906,ink);
    rect(66,76,636,774,paper);
    // Upturned eaves and brass-capped posts echo the avenue gates.
    for(const y of [0,944]) {
      rect(0,y+14,768,58,ink);
      rect(10,y+29,748,26,red);
      for(const x of [34,682]) {
        rect(x,y,52,80,ink); rect(x+6,y+12,40,14,gold); rect(x+6,y+55,40,10,gold);
      }
    }
    rect(66,76,636,119,red);
    label(`TECHZEST  /  ${String(index+1).padStart(2,"0")}`,330,138,55,466,paper,mono);
    ctx.save(); ctx.translate(577,96); ctx.scale(3.25,3.25);
    ctx.strokeStyle=gold; ctx.lineWidth=2; ctx.lineJoin=ctx.lineCap="round";
    ctx.stroke(new Path2D(icon)); ctx.restore();
    label(event.branch,384,260,48,584,red,body);
    ctx.font=`700 84px ${display}`;
    const measure=(s:string)=>ctx.measureText(s).width;
    const words=event.name.split(" ");
    let lines=[event.name], best=measure(event.name);
    if(best>591) for(let i=1;i<words.length;i++) {
      const pair=[words.slice(0,i).join(" "),words.slice(i).join(" ")];
      const longest=Math.max(...pair.map(measure));
      if(longest<best) {best=longest; lines=pair;}
    }
    const titleSize=Math.min(84,Math.floor(84*591/best));
    lines.forEach((line,i)=>label(line,384,411+(i-(lines.length-1)/2)*(titleSize+12),titleSize,591,ink));
    rect(101,540,566,5,red); rect(381,584,5,162,"#d6b89a");
    const team=event.minTeam===event.maxTeam ? String(event.minTeam) : `${event.minTeam} to ${event.maxTeam}`;
    label(event.maxTeam===1?"ENTRY":"TEAM",237,608,41,250,red,mono);
    label(event.maxTeam===1?"Solo":team,237,701,68,255,ink);
    label(event.id==="drone"?"WHEN":"TIME",531,608,41,250,red,mono);
    label(event.duration,531,701,64,258,ink);
    rect(66,791,636,153,gold);
    label(event.fee==="Fee TBA"?"Fee pending":event.fee,384,867,68,582,ink,body);
    return { x:left / canvas.width, y:1 - (top + size) / canvas.height };
  });
  return {canvas,tiles,width,size};
}
