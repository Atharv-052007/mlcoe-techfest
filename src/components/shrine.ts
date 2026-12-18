import { getLenisInstance } from "@/lib/scroll";
﻿import * as THREE from "three";

export function shrine(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", {alpha:true, antialias:true});
  if (!context) return;
  const renderer = new THREE.WebGLRenderer({canvas, context, alpha:true, antialias:true});
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x170e29, .043);
  const camera = new THREE.PerspectiveCamera(67,1,.08,85);
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.54}),1200);
  const model = new THREE.Object3D();
  let count=0;
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,roll=0){
    model.position.set(x,y,z);
    model.scale.set(w,h,d);
    model.rotation.z=roll;
    model.updateMatrix();
    blocks.setMatrixAt(count,model.matrix);
    blocks.setColorAt(count++,new THREE.Color(color));
  }
  const glow=document.createElement("canvas");
  glow.width=glow.height=64;
  const brush=glow.getContext("2d")!;
  const halo=brush.createRadialGradient(32,32,0,32,32,32);
  halo.addColorStop(0,"#fff4ab");
  halo.addColorStop(.22,"#f6bd3399");
  halo.addColorStop(1,"#f6bd3300");
  brush.fillStyle=halo;
  brush.fillRect(0,0,64,64);
  const map=new THREE.CanvasTexture(glow);
  const amber=new THREE.SpriteMaterial({map,blending:THREE.AdditiveBlending,depthWrite:false});
  const ochre=0xd6a640, black=0x171328, gold=0xf6bd33;
  for(let i=0;i<15;i++){
    const z=-i*8;
    for(const side of [-1,1]){
      box(side*3,3,z,.48,6,.52,ochre,-side*.035);
      box(side*3.08,.55,z,.62,1.1,.65,black);
      box(side*3,4.7,z,.56,.14,.63,gold);
      box(side*4.8,6.21,z,1.8,.32,.93,black,side*.17);
      box(side*2.22,4.25,z,.045,.96,.045,gold);
      const lamp=new THREE.Sprite(amber);
      lamp.position.set(side*2.22,3.66,z+.3);
      lamp.scale.setScalar(2.5);
      scene.add(lamp);
      box(side*2.22,3.66,z,.44,.78,.44,0xf6bd33);
      for(const y of [3.22,4.1]) box(side*2.22,y,z,.55,.11,.55,black);
      box(side*2.52,.78,z,.17,.17,8,ochre);
      box(side*2.52,.9,z,.055,.045,8,gold);
      for(let j=0;j<4;j++) box(side*2.52,.43,z-2*j,.16,.98,.16,black);
      for(let j=0;j<7;j++){
        const h=2+9*Math.abs(Math.sin(i*33+j*17));
        box(side*(7+j*1.35),h/2-2,z-j,1.65,h,2.7,0x26203b);
        box(side*(7+j*1.35),h-2,z-j,2,.18,3,ochre);
      }
    }
    box(0,5.95,z,9,.36,.74,ochre);
    box(0,6.1,z,8.1,.34,.95,black);
    box(0,4.98,z,8,.26,.38,ochre);
    box(0,5.44,z,.62,1,.45,gold);
    box(0,5.44,z+.04,.52,.88,.46,black);
    for(let j=0;j<10;j++) box(0,-.12,z-j*.8,5.5,.2,.77,j%2?0x332438:0x281d34);
  }
  blocks.count=count;
  const sun=new THREE.DirectionalLight(0xffdf72,3.4);
  sun.position.set(6,10,6);
  const rim=new THREE.PointLight(0x35ffff,42,16);
  scene.add(blocks,sun,rim,new THREE.HemisphereLight(0xffcccc,0x635cff,1.5));
  const sparks=new THREE.BufferGeometry();
  const positions=Array.from({length:1800},(_,i)=>Math.random()*[17,11,-130][i%3]-(i%3===0?8.5:0));
  sparks.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  const fire=new THREE.Points(sparks,new THREE.PointsMaterial({color:0xf6bd33,size:.047,transparent:true,blending:THREE.AdditiveBlending}));
  scene.add(fire);
  const resize=new ResizeObserver(()=>{
    camera.aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    camera.fov=camera.aspect<.8?86:67;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  });
  resize.observe(canvas);
  const area=canvas.closest("section")!;
  const cards = Array.from(area.querySelectorAll<HTMLElement>("#schedule li"));
  area.classList.add("flying");
  const steps=Array.from(area.querySelectorAll<HTMLButtonElement>(".gateSteps button"));
  const events=new AbortController();
  steps.forEach((step,i)=>step.addEventListener("click",()=>{
    const rect=area.getBoundingClientRect();
    const target=window.scrollY+rect.top+(rect.height-canvas.clientHeight)*i/(steps.length-1);
    const lenis=getLenisInstance();
    if(lenis) lenis.scrollTo(target,{duration:1.15});
    else window.scrollTo({top:target,behavior:"smooth"});
  },{signal:events.signal}));
  let progress=0;
  function update(){
    const rect=area.getBoundingClientRect();
    progress=THREE.MathUtils.clamp(-rect.top/Math.max(1,rect.height-canvas.clientHeight),0,1);
  }
  function draw(ms:number){
    const t=ms*.001;
    const position=progress*(cards.length-1);
    const active=Math.round(position);
    const fraction=position-Math.floor(position);
    const travel=Math.floor(position)+THREE.MathUtils.smoothstep(fraction,0,1);
    const z=8-travel*24;
    const swing=Math.sin(travel*Math.PI*2);
    canvas.style.opacity=String(1-.86*THREE.MathUtils.smoothstep(progress,.91,1));
    area.style.setProperty("--travel",progress*100+"%");
    cards.forEach((card,i)=>{
      const delta=i-position;
      const visible=i===active;
      const lift=THREE.MathUtils.smoothstep(Math.abs(delta),.27,.5);
      card.style.opacity=visible?String(1-.24*lift):"0";
      card.style.transform="perspective(900px) translateZ("+(-110*lift)+"px) rotateY("+(delta*lift*17)+"deg)";
      steps[i].setAttribute("aria-current",visible?"step":"false");
    });
    camera.position.set(swing*.75,2.18+.36*Math.cos(travel*Math.PI*2)+.06*Math.sin(t),z);
    camera.lookAt(0,3.12,z-10);
    camera.rotateZ(.04*swing);
    amber.opacity=.9+.1*Math.sin(t*3);
    rim.position.set(-2,3,z-4);
    fire.position.set(Math.sin(t)*.55,Math.sin(t*.7),0);
    renderer.render(scene,camera);
  }
  const observer=new IntersectionObserver(([entry])=>{
    update();
    renderer.setAnimationLoop(entry.isIntersecting?draw:null);
  });
  observer.observe(area);
  window.addEventListener("scroll",update,{passive:true});
  window.addEventListener("resize",update);
  return ()=>{
    window.removeEventListener("scroll",update);
    window.removeEventListener("resize",update);
    area.classList.remove("flying");
    events.abort();
    map.dispose();amber.dispose();
    area.style.removeProperty("--travel");
    cards.forEach(card=>card.removeAttribute("style"));
    observer.disconnect();resize.disconnect();renderer.setAnimationLoop(null);
    blocks.dispose();blocks.geometry.dispose();blocks.material.dispose();
    sparks.dispose();fire.material.dispose();renderer.dispose();
  };
}


