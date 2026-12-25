import { events } from "../lib/site";
import { encounters } from "./encounters";

export type SignAtlas = ReturnType<typeof paintSigns>;
export type WorkerSigns = Omit<SignAtlas, "canvas"> & {canvas:ImageBitmap};

export function paintSigns(maxTextureSize: number) {
  const canvas = document.createElement("canvas");
  // One upload for the whole route. Only UV offsets change during a strike.
  const columns = 3, rows = Math.ceil(encounters.length / columns);
  const gutter = 4;
  const size = Math.min(896, Math.floor((maxTextureSize/rows - gutter*2)/4)*4);
  const width = size * .75;
  canvas.width = columns * (width + gutter * 2);
  canvas.height = rows * (size + gutter * 2);
  const ctx = canvas.getContext("2d")!;
  const fonts = getComputedStyle(document.documentElement);
  const display = fonts.getPropertyValue("--font-jakarta").trim() || "system-ui";
  const mono = fonts.getPropertyValue("--font-jetbrains").trim() || "monospace";
  const tiles = encounters.map(({accent:color, icon, shape},index) => {
    const left = (index % columns) * (width + gutter * 2) + gutter;
    const top = Math.floor(index / columns) * (size + gutter * 2) + gutter;
    ctx.setTransform(size/1024,0,0,size/1024,left,top);
    const event = events[index];
    const ink = "#0c0819", paper = "#efe8dc";

    function rect(x:number,y:number,w:number,h:number,fill:string) {
      ctx.fillStyle = fill;
      ctx.fillRect(x,y,w,h);
    }
    function label(text:string,y:number,size:number,fill:string,x=384,width=652,font=display) {
      ctx.textAlign = "center";
      ctx.font = "700 "+size+"px "+font;
      ctx.fillStyle = fill;
      ctx.fillText(text,x,y,width);
    }
    function polygon(fill:string,...points:number[]) {
      ctx.fillStyle=fill;
      ctx.beginPath();
      ctx.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
      ctx.fill();
    }
    // Each silhouette has a solid foot at pavement level and a centre for contact.
    const gold = "#f6bd33";
    const number = String(index+1).padStart(2,"0");
    function disc(x:number,y:number,r:number,fill:string) {
      ctx.fillStyle=fill;
      ctx.beginPath();
      ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fill();
    }
    if (shape==="shield") {
      rect(344,788,80,232,ink);
      rect(354,788,12,232,color);
      rect(210,986,348,38,ink);
      polygon(ink,0,92,384,8,768,92,768,792,384,984,0,792);
      polygon(color,20,110,384,30,748,110,748,777,384,958,20,777);
      polygon(ink,42,219,726,219,726,654,42,654);
      polygon(ink,172,813,596,813,384,920);
      label(number,194,107,ink,242,200,mono);
    } else if (shape==="flag") {
      rect(35,0,54,1024,ink);
      rect(4,982,205,42,ink);
      rect(0,26,768,40,ink);
      polygon(ink,74,62,754,62,754,962,414,854,74,962);
      polygon(color,98,64,730,64,730,923,414,822,98,923);
      polygon(ink,98,257,730,232,730,653,98,678);
      for(let i=0;i<5;i++) rect(142+i*121,16,32,90,ink);
      label(number,227,132,ink,245,240);
    } else {
      for(const x of [92,612]) rect(x,592,64,432,ink);
      rect(44,975,680,49,ink);
      polygon(ink,0,198,100,86,668,86,768,198,768,816,668,914,100,914,0,816);
      polygon(color,20,205,110,106,658,106,748,205,748,806,658,894,110,894,20,806);
      rect(42,230,684,424,ink);
      for(let x=128;x<=640;x+=64) disc(x,854,12,ink);
      label(number,211,99,ink,220,160);
      for(let i=0;i<3;i++) polygon(ink,495+48*i,211,526+48*i,135,555+48*i,135,524+48*i,211);
    }
    ctx.save();
    ctx.translate(shape==="flag" ? 505 : shape==="shield" ? 480 : 324,117);
    ctx.scale(4,4);
    ctx.strokeStyle=ink;
    ctx.lineWidth=2;
    ctx.lineJoin=ctx.lineCap="round";
    ctx.stroke(new Path2D(icon));
    ctx.restore();

    const x=shape==="flag" ? 414 : 384;
    // Balance the name across two lines rather than compressing a long last line.
    const words=event.name.split(" ");
    const breaks=words.slice(1).map((_,i)=>[
      words.slice(0,i+1).join(" "),words.slice(i+1).join(" ")
    ]);
    const longest=(pair:string[])=>Math.max(...pair.map(word=>word.length));
    const lines=event.name.length<=13 ? [event.name] :
      breaks.sort((a,b)=>longest(a)-longest(b))[0] ?? [event.name];
    label(event.branch,320,65,color,x,586);
    lines.forEach((line,i)=>label(line,lines.length===1 ? 448 : 408+i*74,
      lines.length===1 ? 100 : 76,paper,x,584));
    rect(x-285,506,570,4,color);
    rect(x-2,524,4,109,color);
    const team=event.minTeam===event.maxTeam ? String(event.minTeam)
      : event.minTeam+" to "+event.maxTeam;
    label(event.maxTeam===1 ? "Entry" : "Team size",562,43,color,x-146,265);
    label(event.maxTeam===1 ? "Solo" : team,628,65,paper,x-146,264);
    label(event.id==="drone" ? "When" : "Duration",562,43,color,x+146,265);
    label(event.duration,628,61,paper,x+146,264);
    polygon(ink,x-278,681,x+299,663,x+275,785,x-300,801);
    polygon(gold,x-265,693,x+283,675,x+262,773,x-284,789);
    label(event.fee==="Fee TBA" ? "Fee pending" : event.fee,757,77,ink,x,515);
    return { x:left / canvas.width, y:1 - (top + size) / canvas.height };
  });
  return { canvas, tiles, width, size };
}
