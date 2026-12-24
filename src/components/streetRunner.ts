import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { events } from "../lib/site";
import { streetFrame } from "./streetRoute";

const { smoothstep, clamp } = THREE.MathUtils;
// Street-local X is negative on the left. Keep the turns at the metro and
// the market on one shoulder for two signs before crossing back.
const encounters = [
  { move:"Beam",     side:-1, accent:"#63e6ff" },
  { move:"Punch",    side: 1, accent:"#f7a1ff" },
  { move:"Kick",     side:-1, accent:"#ff895b" },
  { move:"Uppercut", side: 1, accent:"#82f3ca" },
  { move:"Beam",     side: 1, accent:"#aab5ff" },
  { move:"Sweep",    side:-1, accent:"#ffcf47" },
  { move:"Slam",     side:-1, accent:"#ff765f" },
  { move:"Kick",     side: 1, accent:"#82d6ff" },
  { move:"Beam",     side:-1, accent:"#d1f677" },
] as const;
const bannerWidth = 2.58, bannerHeight = 3.44, verge = 2.42;
const colors = { Beam: "#66eaff", Punch: "#ffbd36", Kick: "#ff755d", Uppercut:"#ff93cf", Sweep:"#80f7be", Slam:"#c7a1ff" };

function eventSign() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  let last = -1;
  function paint(index: number, color: string) {
    if (last === index) return;
    last = index;
    const event = events[index];
    const ink = "#120e25", paper = "#fff3da";
    ctx.clearRect(0,0,768,1024);
    function rect(x:number,y:number,w:number,h:number,fill:string) {
      ctx.fillStyle = fill;
      ctx.fillRect(x,y,w,h);
    }
    function label(text:string,y:number,size:number,fill:string,x=384,width=652) {
      ctx.textAlign = "center";
      ctx.font = "italic 900 "+size+"px Arial, sans-serif";
      ctx.fillStyle = fill;
      ctx.fillText(text.toUpperCase(),x,y,width);
    }
    function polygon(fill:string,...points:number[]) {
      ctx.fillStyle=fill;
      ctx.beginPath();
      ctx.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
      ctx.fill();
    }
    // The two legs, caps and foot plate stay on the pavement until impact.
    for (const x of [62,660]) {
      rect(x,0,46,1024,ink);
      rect(x+6,0,12,1024,color);
      rect(x-42,986,132,38,ink);
      rect(x-42,986,132,9,color);
    }
    // Clipped corners and an inset border keep the silhouette clear at night.
    polygon(ink,0,76,58,18,768,18,768,874,710,932,0,932);
    polygon(color,12,82,64,30,756,30,756,868,704,920,12,920);
    polygon(ink,28,90,72,46,740,46,740,860,696,904,28,904);
    ctx.save();
    ctx.beginPath();
    ctx.rect(28,170,712,480);
    ctx.clip();
    ctx.translate(index%2 ? 682 : 86,438);
    ctx.fillStyle = color;
    ctx.globalAlpha = .16;
    for (let i=0;i<40;i++) {
      ctx.rotate(Math.PI/20);
      ctx.beginPath();
      ctx.moveTo(0,0); ctx.lineTo(-17,680); ctx.lineTo(18,680); ctx.fill();
    }
    ctx.restore();
    polygon(color,12,82,64,30,756,30,756,149,12,175);
    polygon(ink,80,49,244,49,207,150,42,156);
    label(String(index+1).padStart(2,"0"),132,90,paper,140,134);
    label(event.category,123,68,ink,452,382);
    for(let i=0;i<3;i++) {
      const x=671+23*i;
      polygon(ink,x,125,x+23,58,x+37,58,x+14,125);
    }
    label(event.branch,257,65,color);
    // Reserve three lines for long titles and keep shorter names together.
    const lines: string[] = [];
    const words = event.name.split(" ");
    const limit = Math.max(12, Math.ceil(event.name.length/3));
    for (const word of words) {
      const prev = lines.length-1;
      if (prev < 0 || lines[prev].length+word.length+1>limit) lines.push(word);
      else lines[prev] += " "+word;
    }
    const size = Math.min(144,316/lines.length);
    lines.forEach((line,i)=>{
      const y=452+size*.35+(i-(lines.length-1)/2)*size;
      label(line,y+7,size,ink,390);
      label(line,y,size,paper);
    });
    polygon("#ffd156",28,640,740,615,740,755,28,780);
    ctx.save();
    ctx.translate(384,697);
    ctx.rotate(-.035);
    label(event.fee,34,94,ink,0);
    ctx.restore();
    const team = event.minTeam === event.maxTeam ? String(event.minTeam) : event.minTeam+" to "+event.maxTeam;
    label((event.maxTeam===1 ? "Solo" : "Team of "+team)+"   /   "+event.duration,850,56,paper);
    for(let i=0;i<events.length;i++) rect(55+i*72,874,61,10,i<=index?color:"#474159");
    texture.needsUpdate = true;
  }
  return { texture, paint };
}

// The last shops end at station 118. Continue around the corner to the
// staircase, using the same local coordinates and yaw as lanternTower.py.
const summit = new THREE.Matrix4().makeRotationY(-.19).setPosition(13,0,-138);
const stairStart = 128, stairEnd = 168, finish = 171;
const turn = new THREE.CatmullRomCurve3([
  ...[118,120].map(d=>new THREE.Vector3(0,.045,0).applyMatrix4(streetFrame(d,new THREE.Matrix4()))),
  new THREE.Vector3(8.7,.045,-100),
  new THREE.Vector3(7.8,.09,-102.5),
  new THREE.Vector3(0,.14,34.41).applyMatrix4(summit),
]);

function route(d:number, out:THREE.Vector3, matrix:THREE.Matrix4) {
  if (d<=118) return out.set(0,.045,0).applyMatrix4(streetFrame(d,matrix));
  if (d<stairStart) return turn.getPointAt((d-118)/(stairStart-118),out);
  if (d<stairEnd) {
    const h = (d-stairStart)*25/(stairEnd-stairStart);
    return out.set(-5.5*Math.sin(h*Math.PI/12.5),h+.14,34.41-.94*h).applyMatrix4(summit);
  }
  const u = clamp((d-stairEnd)/(finish-stairEnd),0,1);
  return out.set(0,25.14+.41*u,10.91-2.96*u).applyMatrix4(summit);
}

// Duplicate triangle vertices so each fragment carries its part of the lettering.
function fracture() {
  const grid = new THREE.PlaneGeometry(1, 1, 6, 8);
  const {position:points,uv} = grid.attributes;
  // Perturb shared corners before splitting, keeping the artwork seamless.
  for (let i=0;i<points.count;i++) {
    const x=points.getX(i), y=points.getY(i);
    const u=x+(Math.abs(x)<.5 ? .047*Math.sin(i*19.7) : 0);
    const v=y+(Math.abs(y)<.5 ? .038*Math.cos(i*13.2) : 0);
    points.setXY(i,u,v);
    uv.setXY(i,u+.5,v+.5);
  }
  const geometry = grid.toNonIndexed();
  grid.dispose();
  const position = geometry.getAttribute("position");
  const original = position.clone();
  const cuts = new THREE.BufferGeometry();
  const lines = new THREE.BufferAttribute(new Float32Array(12*6*6*3),3);
  cuts.setAttribute("position",lines);
  const cracks = new THREE.Mesh(cuts,new THREE.MeshBasicMaterial({
    color:0xffedab,transparent:true,depthWrite:false,side:THREE.DoubleSide,
  }));
  cracks.frustumCulled=false;
  cracks.renderOrder=2;
  function scatter(offset: number, origin: THREE.Vector3) {
    const spread = smoothstep(offset,0,.23);
    cracks.visible = offset>0 && offset<.52;
    if (cracks.visible) {
      cracks.material.opacity = 1-smoothstep(offset,.2,.52);
      let n=0;
      for(let ray=0;ray<12;ray++){
        let x=origin.x,y=origin.y;
        for(let j=1;j<=6;j++){
          const a=ray*2.4+.12*Math.sin(ray*11+j*7);
          const r=spread*j*(.073+.023*Math.cos(ray*8));
          const u=clamp(origin.x+Math.cos(a)*r,-.45,.45);
          const v=clamp(origin.y+Math.sin(a)*r,-.37,.44);
          const w=.006*(1-j/7), dx=w*Math.sin(a),dy=w*Math.cos(a);
          lines.setXYZ(n++,x-dx,y+dy,.005);
          lines.setXYZ(n++,x+dx,y-dy,.005);
          lines.setXYZ(n++,u-dx,v+dy,.005);
          lines.setXYZ(n++,u-dx,v+dy,.005);
          lines.setXYZ(n++,x+dx,y-dy,.005);
          lines.setXYZ(n++,u+dx,v-dy,.005);
          x=u; y=v;
        }
      }
      lines.needsUpdate=true;
    }
    // Sample ballistic motion directly from scroll distance, including on rewind.
    for (let i=0; i<position.count; i+=3) {
      const x = (original.getX(i)+original.getX(i+1)+original.getX(i+2))/3;
      const y = (original.getY(i)+original.getY(i+1)+original.getY(i+2))/3;
      const delay=.15+.23*Math.hypot(x-origin.x,y-origin.y);
      const t=clamp((offset-delay)/2.3,0,1);
      const lift=.34+.32*Math.sin(i*7.9);
      const fall=2.25;
      const landing=(lift+Math.sqrt(lift*lift+4*fall*(y+.49)))/(2*fall);
      const flight=Math.min(t,landing);
      const angle = flight*8*Math.sin(i*7);
      const c = Math.cos(angle), s = Math.sin(angle);
      const fold=flight*(4+Math.cos(i*1.26)*3);
      const height=y+lift*flight-fall*flight*flight;
      for (let j=i; j<i+3; j++) {
        const u = original.getX(j)-x, v = original.getY(j)-y;
        const tilt=v*c+u*s*.75;
        position.setXYZ(j,x+flight*((x-origin.x)*1.65+.26*Math.sin(i))+u*c-v*s*4/3,
          Math.max(-.5,height+tilt*Math.cos(fold)),
          -flight*(.98+.54*Math.sin(i*17))+tilt*Math.sin(fold)*4/3);
      }
    }
    position.needsUpdate = true;
  }
  return { geometry, scatter, cracks };
}

export function streetRunner(model: GLTF) {
  const group = new THREE.Group();
  const hero = model.scene;
  const mixer = new THREE.AnimationMixer(hero);
  const actions = new Map(model.animations.map(clip => {
    const action = mixer.clipAction(clip).play();
    action.paused = true;
    return [clip.name, action] as const;
  }));
  const hand = hero.getObjectByName("bone_035")!;
  const other = hero.getObjectByName("bone_021")!;
  const textures = new Set<THREE.Texture>();
  const skeletons = new Set<THREE.Skeleton>();
  hero.traverse(obj => {
    if (!(obj instanceof THREE.SkinnedMesh)) return;
    obj.frustumCulled = false;
    skeletons.add(obj.skeleton);
    const material = obj.material as THREE.MeshStandardMaterial;
    if (material.map) textures.add(material.map);
    material.emissiveMap = material.map;
    material.emissive.setScalar(.35);
    material.roughness = 1;
  });
  const sign = eventSign();
  const shards = fracture();
  const card = new THREE.Mesh(shards.geometry, new THREE.MeshBasicMaterial({
    map:sign.texture, transparent:true, depthWrite:false, side:THREE.DoubleSide, fog:false,
  }));
  card.frustumCulled = false;
  card.add(shards.cracks);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1,32),
    new THREE.MeshBasicMaterial({color:0x0c061b, transparent:true, opacity:.55, depthWrite:false}));
  shadow.rotation.x = -Math.PI/2;
  shadow.scale.set(.42,.68,1);
  const luminous = (color: number) => new THREE.MeshBasicMaterial({
    color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,
  });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1,20,12), luminous(0xffffff));
  const light = document.createElement("canvas");
  light.width = light.height = 128;
  const pen = light.getContext("2d")!;
  const halo = pen.createRadialGradient(64,64,0,64,64,64);
  halo.addColorStop(0,"white");
  halo.addColorStop(.22,"#ffffffa0");
  halo.addColorStop(.5,"#ffffff36");
  halo.addColorStop(1,"#ffffff00");
  pen.fillStyle = halo;
  pen.fillRect(0,0,128,128);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map:new THREE.CanvasTexture(light), blending:THREE.AdditiveBlending, depthWrite:false,
  }));
  glow.scale.setScalar(7);
  orb.add(glow);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.3,.6,1,16), luminous(0x39dfff));
  const core = new THREE.Mesh(new THREE.CylinderGeometry(.52,.26,1,12), luminous(0xffffff));
  beam.add(core);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.93,1,48),luminous(0xffffff));
  const burst = new THREE.InstancedMesh(new THREE.BoxGeometry(),luminous(0xffffff),36);
  burst.frustumCulled = false;
  const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1),
    new THREE.MeshBasicMaterial({color:0xffdaa4,transparent:true,depthWrite:false}),16);
  dust.frustumCulled=false;
  group.add(hero, shadow, card, orb, beam, ring, burst, dust);
  const frame = new THREE.Matrix4(), part = new THREE.Object3D();
  const target = new THREE.Vector3(), tip = new THREE.Vector3(), delta = new THREE.Vector3();
  const rings = Array.from({length:4},()=>new THREE.Mesh(new THREE.TorusGeometry(1,.039,6,40),luminous(0x7ceaff)));
  const aura = new THREE.Mesh(new THREE.CylinderGeometry(2.1,1.65,1,20),luminous(0x269eff));
  beam.add(aura);
  // Two counter-wound filaments stretch with the beam from the palms to the sign.
  const coils = [-1,1].map(side=>{
    const path = Array.from({length:65},(_,i)=>{
      const u=i/64, angle=side*u*Math.PI*5;
      const radius=.7+.84*Math.sin(u*Math.PI);
      return new THREE.Vector3(radius*Math.cos(angle),u-.5,radius*Math.sin(angle));
    });
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),64,.034,5),luminous(0xbeffff));
    beam.add(coil);
    return coil;
  });
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(),luminous(0x9dfaff),24);
  sparks.frustumCulled = false;
  const lightPulse = new THREE.PointLight(0x52dfff,0,5,2);
  group.add(...rings,sparks,lightPulse);
  const ahead = new THREE.Vector3(), chase = new THREE.Vector3(), direction = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const up = new THREE.Vector3(0,1,0);
  const stand = actions.get("Stand")!;
  const run = actions.get("Run")!;
  const lastEvent = encounters.length-1;
  const strikeLane = 1.48, facing = .9, bannerYaw = .52;
  // Find the leading surface of the glove or boot at frame 12. Store the
  // contact in road coordinates so a scroll jump can't move the hit mark.
  const contacts = new Map<number,THREE.Vector3>();
  const fractureOrigin = new THREE.Vector3();
  const inverseBanner = new THREE.Quaternion();
  const vertex = new THREE.Vector3();
  for (const action of actions.values()) action.weight = 0;
  for (const [index,{move,side}] of encounters.entries()) {
    if (move==="Beam") continue;
    const normal = new THREE.Vector3(-side*Math.sin(bannerYaw),0,Math.cos(bannerYaw));
    const action = actions.get(move)!;
    action.weight = 1;
    action.time = action.getClip().duration/2;
    mixer.update(0);
    hero.updateMatrixWorld(true);
    const contact = new THREE.Vector3();
    let nearest = Infinity;
    hero.traverse(obj=>{
      if (!(obj instanceof THREE.SkinnedMesh)) return;
      for (let i=0; i<obj.geometry.attributes.position.count; i++) {
        obj.getVertexPosition(i,vertex).applyMatrix4(obj.matrixWorld).applyAxisAngle(up,Math.PI-side*facing);
        vertex.x += side*strikeLane;
        vertex.y += .045;
        if (vertex.y < .4) continue;
        const depth = vertex.dot(normal);
        if (depth < nearest) {
          contact.copy(vertex);
          nearest = depth;
        }
      }
    });
    contacts.set(index,contact);
    action.weight = 0;
  }
  let previous = -1, aspect = -1;

  function update(camera: THREE.PerspectiveCamera, journey: number, hasCup=false) {
    const distance = Math.min(finish,4+journey*167);
    const index = clamp(Math.floor((distance-5)/12),0,lastEvent);
    const {move,side,accent} = encounters[index];
    const color = colors[move];
    const hit = 14 + index*12;
    const firing = move === "Beam";
    // Give the contact frames more scroll space without changing the route.
    const travel = distance-hit;
    const offset = firing ? travel : travel*(.2+.8*smoothstep(Math.abs(travel),0,3));
    const strike = firing
      ? smoothstep(offset,-2.2,-.12)*(1-smoothstep(offset,.36,1.56))
      : smoothstep(offset,-3.5,-2)*(1-smoothstep(offset,1.55,2.95));
    const charge = firing ? smoothstep(offset,-5,-2.4)*(1-strike)*(1-smoothstep(offset,0,.35)) : 0;
    const impact = smoothstep(offset,0,firing ? 2.55 : 1.8);
    const flash = smoothstep(offset,0,.08)*(1-smoothstep(offset,.08,firing ? 1.85 : .85));
    const approach = smoothstep(offset,-5,-1.4)*(1-smoothstep(offset,.55,3));
    const previousSide = encounters[Math.max(0,index-1)].side;
    const nextSide = encounters[Math.min(lastEvent,index+1)].side;
    // Blend across the index boundary at +3 / -9 metres, even on rewind.
    const shoulder = travel < 0
      ? THREE.MathUtils.lerp(previousSide,side,smoothstep(travel,-10,-5.8))
      : THREE.MathUtils.lerp(side,nextSide,smoothstep(travel,2,6.2));
    const lane = THREE.MathUtils.lerp(.12*shoulder,side*(firing ? .24 : strikeLane),approach);
    // Hold the supporting foot through contact and ease back into the run.
    const plant = firing ? 0 : smoothstep(offset,-3.6,-.6)*(1-smoothstep(offset,.35,3));
    // Leave room for the guard hand before driving the final step into the strike.
    const drive = move==="Uppercut" ? .49 : move==="Slam" ? .32 : .16;
    const windup = move==="Slam" ? clamp(-offset/.36,0,1) : 1-smoothstep(offset,-.55,0);
    const station = hit+offset*(1-plant)-drive*plant*windup;
    const profile = firing ? 0 : approach;
    const anticipation=smoothstep(offset,-2.7,-.35)*(1-smoothstep(offset,0,1.65));
    const climb = smoothstep(distance,115,130);
    const arrival = smoothstep(distance,169.2,finish);
    const vista = smoothstep(journey,hasCup ? 1.105 : 1,hasCup ? 1.157 : 1.09);
    const lead = clamp(2.65/camera.aspect,3.8,7.4);
    route(distance,hero.position,frame);
    route(distance+.06,ahead,frame);
    if (distance>=finish-.06) route(distance-.06,ahead,frame);
    direction.subVectors(ahead,hero.position);
    if (distance>=finish-.06) direction.negate();
    direction.y = 0;
    direction.normalize();
    hero.rotation.set(0,Math.atan2(direction.x,direction.z),0);
    if (distance<118) {
      streetFrame(station,frame);
      hero.position.set(lane,.045,0).applyMatrix4(frame);
      hero.rotation.setFromRotationMatrix(frame);
      hero.rotateY(Math.PI-side*(firing ? .56 : facing)*strike);
    }
    // Track the active shoulder without moving the signs.
    streetFrame(Math.min(station,118),frame);
    const push = (firing ? .65 : .2)*anticipation;
    camera.position.set(shoulder*(1.9+.92*profile+.16*anticipation),
      1.78-.32*profile+flash*.025*Math.sin(offset*24),lead-.16*profile-push+.13*flash).applyMatrix4(frame);
    target.set(shoulder*(1.53+.42*profile),1.62+.05*profile,-.65).applyMatrix4(frame);
    if (climb>0) {
      route(distance-lead,chase,matrix);
      chase.y = hero.position.y+2.25;
      camera.position.lerp(chase,climb);
      target.lerp(ahead.copy(hero.position).addScaledVector(up,1.44),climb);
    }
    if (hasCup && journey>.985) {
      const focus = smoothstep(journey,.985,1.08);
      const pan = smoothstep(journey,.985,1.026);
      // Leave room for both handles at the narrowest portrait field of view.
      const pullback = Math.max(0,.72-camera.aspect)*5;
      camera.position.lerp(chase.set(1.36*(1-focus),28.55+focus*.55,13.3+pullback).applyMatrix4(summit),pan);
      target.lerp(ahead.set(0,26.95+1.65*focus,7.55+2.83*focus).applyMatrix4(summit),pan);
    }
    if (vista>0) {
      camera.position.lerp(chase.set(-6.23,40.65,-75.05),vista);
      target.lerp(ahead.set(13,23,-138),vista);
    }
    camera.lookAt(target);
    camera.rotateZ(side*.029*anticipation);
    if (previous===distance && aspect===camera.aspect) return;
    previous=distance;
    aspect=camera.aspect;
    shadow.position.copy(hero.position);
    shadow.material.opacity = .52*(1-climb);
    for (const [name,action] of actions) {
      action.weight = name===move ? strike : name==="Charge" ? charge : 0;
      if (name===move && !firing) {
        const phase = offset<0 ? .5+offset/4 : .5+offset/3.1;
        action.time = clamp(phase,0,1)*action.getClip().duration;
      }
    }
    stand.weight=arrival;
    run.weight=1-strike-charge-arrival;
    // The FBX moves 3.7 metres per cycle. Strip its forward translation and
    // use the same stride along the avenue, then shorten it on the stairs.
    const stride = station/3.7 + Math.max(0,distance-stairStart)*.18;
    run.time = (stride%1)*run.getClip().duration;
    mixer.update(0);
    hero.updateMatrixWorld(true);
    if (firing) {
      hand.getWorldPosition(tip);
      tip.lerp(other.getWorldPosition(delta),.5);
    }

    const appear = smoothstep(offset,-7.5,-6.3);
    streetFrame(hit+(firing ? 3.5 : 0),frame);
    card.position.set(side*verge,.045+bannerHeight/2,0);
    if (!firing) {
      const point = contacts.get(index)!;
      card.position.z = point.z - side*(point.x-card.position.x)*Math.tan(bannerYaw);
      tip.copy(point).applyMatrix4(frame);
    }
    card.position.applyMatrix4(frame);
    card.quaternion.setFromRotationMatrix(frame);
    card.rotateY(-side*(firing ? .12 : bannerYaw));
    card.scale.set(bannerWidth,bannerHeight,bannerWidth);
    card.material.opacity = appear*(1-smoothstep(offset,1.45,2.96));
    card.visible = card.material.opacity>0;
    if (card.visible) {
      sign.paint(index,accent);
      fractureOrigin.set(0,0,0);
      if (!firing) {
        fractureOrigin.subVectors(tip,card.position)
          .applyQuaternion(inverseBanner.copy(card.quaternion).invert()).divide(card.scale);
      }
      shards.scatter(offset,fractureOrigin);
    }
    dust.visible=offset>.48 && offset<2.98;
    if (dust.visible) {
      const age=(offset-.48)/2.5;
      dust.position.copy(card.position);
      dust.position.y=.06;
      dust.quaternion.copy(card.quaternion);
      dust.material.opacity=.28*Math.sin(age*Math.PI);
      for(let i=0;i<dust.count;i++) {
        const r=age*(.9+.45*Math.sin(i*9));
        part.position.set((i%2 ? -1 : 1)*(.08*i+r),r*.28,-r*(1+Math.cos(i)));
        part.rotation.set(i,age+i,age*2);
        part.scale.set(.56,.32,.42).multiplyScalar(r);
        part.updateMatrix();
        dust.setMatrixAt(i,part.matrix);
      }
      dust.instanceMatrix.needsUpdate=true;
    }
    orb.position.copy(tip);
    orb.scale.setScalar(charge*.32+strike*.25);
    orb.visible = firing && strike+charge > 0;
    glow.material.color.set(color);
    const power = firing ? charge+strike : 0;
    lightPulse.position.copy(tip);
    lightPulse.intensity = firing ? power*7+flash*9 : 0;
    lightPulse.color.set(color);
    sparks.visible = power>0;
    if (sparks.visible) {
      sparks.position.copy(tip);
      for (let i=0;i<sparks.count;i++) {
        const a=i*2.4+offset*2.2;
        const r=.24+((i*.618-offset*.45)%1+1)%1*.86;
        part.position.set(r*Math.cos(a),r*Math.sin(a),.32*Math.sin(i+offset*5));
        part.rotation.set(0,0,a);
        part.scale.set(.14*power,.025,.025);
        part.updateMatrix();
        sparks.setMatrixAt(i,part.matrix);
      }
      sparks.instanceMatrix.needsUpdate=true;
    }
    beam.visible = firing && strike>0 && offset> -1.15;
    delta.subVectors(card.position,tip);
    const length = delta.length()*smoothstep(offset,-1.15,0);
    delta.normalize();
    if (beam.visible) {
      beam.quaternion.setFromUnitVectors(up,delta);
      beam.position.copy(tip).addScaledVector(delta,length/2);
      beam.scale.set(.26*strike,length,.26*strike);
      aura.material.opacity=.24*strike;
      coils[0].rotation.y=offset*6;
      coils[1].rotation.y=-offset*6;
    }
    rings.forEach((hoop,i)=>{
      hoop.visible=power>0;
      if (!hoop.visible) return;
      const phase=(i*.25+offset*.76+10)%1;
      hoop.position.copy(tip).addScaledVector(delta,phase*length);
      hoop.lookAt(card.position);
      hoop.rotateY(charge*Math.sin(offset*3+i)*1.35);
      hoop.rotateX(charge*i*.87);
      hoop.scale.setScalar(power*(.32+.33*phase));
      hoop.material.opacity=power*(1-phase*.6);
    });
    burst.visible = flash > 0;
    ring.visible = firing && burst.visible;
    if (!burst.visible) return;
    ring.position.copy(firing ? card.position : tip);
    ring.quaternion.copy(camera.quaternion);
    ring.scale.setScalar(.12+impact*2.4);
    ring.material.opacity = flash;
    ring.material.color.set(color);
    burst.position.copy(ring.position);
    burst.quaternion.copy(camera.quaternion);
    burst.material.color.set(firing ? color : "#ffe3a1");
    burst.count = firing ? 36 : 12;
    burst.material.opacity = flash;
    for(let i=0;i<burst.count;i++){
      const a = i*2.4;
      const radius = (firing ? .24+impact*2.6 : .1+impact*1.35)*(.8+.35*Math.sin(i*11));
      part.position.set(radius*Math.cos(a),radius*Math.sin(a),firing ? impact*Math.sin(i)*.85 : .045);
      part.rotation.set(0,0,a);
      part.scale.set((.42+.25*Math.sin(i*6))*flash,.028,.03).multiplyScalar(firing ? 1 : .42);
      part.updateMatrix();
      burst.setMatrixAt(i,part.matrix);
    }
    burst.instanceMatrix.needsUpdate = true;
  }
  function dispose() {
    mixer.stopAllAction();
    mixer.uncacheRoot(hero);
    textures.forEach(texture => texture.dispose());
    skeletons.forEach(skeleton => skeleton.dispose());
    sign.texture.dispose();
    glow.material.map?.dispose();
    glow.material.dispose();
    burst.dispose();
    dust.dispose();
    sparks.dispose();
    group.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
    group.removeFromParent();
  }
  return { group, update, dispose };
}
