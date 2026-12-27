import { context2d, textureCanvas } from "./textureCanvas";
import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { paintSigns, type SignAtlas, type WorkerSigns } from "./eventSigns";
import { streetFrame } from "./streetRoute";
import { encounterIndex, encounters } from "./encounters";

const { smoothstep, clamp } = THREE.MathUtils;
const colors = { Beam: "#66eaff", Punch: "#ffbd36", Kick: "#ff755d", Uppercut:"#ff93cf", Sweep:"#80f7be", Slam:"#c7a1ff" };

function eventSign(atlas: SignAtlas | WorkerSigns, maxTextureSize: number) {
  let surface: HTMLCanvasElement | OffscreenCanvas | ImageBitmap = atlas.canvas;
  // The atlas is painted at a fixed 4k-friendly size on the main thread;
  // shrink it uniformly on the rare device with a smaller texture limit.
  // Tile offsets and repeats are fractions, so they stay valid.
  const repeat = new THREE.Vector2(atlas.width / surface.width, atlas.size / surface.height);
  const scale = Math.min(1,maxTextureSize/surface.width,maxTextureSize/surface.height);
  if (scale < 1) {
    const shrunk = new OffscreenCanvas(Math.round(surface.width*scale),Math.round(surface.height*scale));
    context2d(shrunk).drawImage(surface,0,0,shrunk.width,shrunk.height);
    if (typeof ImageBitmap !== "undefined" && surface instanceof ImageBitmap) surface.close();
    surface = shrunk;
  }
  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  let tiles = atlas.tiles;
  if (typeof ImageBitmap !== "undefined" && surface instanceof ImageBitmap) {
    // WebGL ignores flipY for ImageBitmap. Flip the tile UVs instead of
    // copying a 2328 x 3096 atlas into a second worker canvas.
    texture.flipY = false;
    repeat.y *= -1;
    tiles = tiles.map(({x, y}) => ({x, y: 1 - y}));
    // The worker rebuilds the whole scene on context loss. Once the static
    // texture is uploaded, only the tile offset changes during the journey.
    const bitmap = surface;
    texture.onUpdate = () => bitmap.close();
  }
  texture.repeat.copy(repeat);
  return { texture, tiles };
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
  let intact = true;
  function scatter(offset: number, origin: THREE.Vector3) {
    const spread = smoothstep(offset,0,.23);
    cracks.visible = offset>0 && offset<.52;
    if (offset <= 0) {
      if (!intact) {
        position.array.set(original.array);
        position.needsUpdate = true;
        intact = true;
      }
      return;
    }
    intact = false;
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

// The source trousers fold back into a long, narrow fan at the pelvis.
// Round the back in bind space and blend the duplicated UV-edge normals.
function smoothTrouserBack(geometry: THREE.BufferGeometry) {
  const {position, normal} = geometry.attributes;
  for (let i=0; i<position.count; i++) {
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
    if (z>=0 || Math.abs(x)>.085 || y<.89 || y>1.13) continue;
    const blend=(1-smoothstep(Math.abs(x),.015,.085))*smoothstep(y,.89,.93)*(1-smoothstep(y,1.08,1.13));
    const back=-.093+.019*smoothstep(y,1,1.09)+x*x*1.25;
    position.setZ(i,THREE.MathUtils.lerp(z,Math.min(z,back),blend));
    const n=new THREE.Vector3().fromBufferAttribute(normal,i);
    n.lerp(new THREE.Vector3(x*2.5,(y-1)*2,-1),blend).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
  }
}

export function streetRunner(model: GLTF, maxTextureSize = 4096, atlas?: SignAtlas | WorkerSigns) {
  const group = new THREE.Group();
  const hero = model.scene;
  const mixer = new THREE.AnimationMixer(hero);
  const actions = new Map(model.animations.map(clip => {
    const action = mixer.clipAction(clip).play();
    action.paused = true;
    return [clip.name, action] as const;
  }));
  const hand = hero.getObjectByName("bone_035")!;
  const textures = new Set<THREE.Texture>();
  const clothMaps = new Set(["Material.001", "Material.004", "Material.008"]);
  const skeletons = new Set<THREE.Skeleton>();
  hero.traverse(obj => {
    if (!(obj instanceof THREE.SkinnedMesh)) return;
    obj.frustumCulled = false;
    skeletons.add(obj.skeleton);
    const material = obj.material as THREE.MeshStandardMaterial;
    const map = material.map;
    if (material.name === "Material.008") smoothTrouserBack(obj.geometry);
    const cloth = clothMaps.has(material.name);
    if (map && !textures.has(map)) {
      textures.add(map);
      map.anisotropy = 4;
      if (material.name === "Material.008") {
        // The rear fold samples a dark strip in the 256px trouser atlas.
        // Copy clean orange cloth over it, leaving the other ink details intact.
        const source = map.image as HTMLImageElement | ImageBitmap;
        const canvas = textureCanvas();
        canvas.width = source.width;
        canvas.height = source.height;
        const ctx = context2d(canvas);
        ctx.drawImage(source, 0, 0);
        ctx.scale(source.width / 256, source.height / 256);
        ctx.drawImage(source, 112, 150, 32, 24, 111, 0, 33, 134);
        map.image = canvas;
      }
      map.needsUpdate = true;
    }
    material.emissiveMap = map;
    material.emissive.setScalar(cloth ? .32 : .30);
    material.roughness = material.name === "Material.003" ? .68 : .95;
  });
  const sign = eventSign(atlas ?? paintSigns(maxTextureSize), maxTextureSize);
  const shards = fracture();
  const card = new THREE.Mesh(shards.geometry, new THREE.MeshBasicMaterial({
    map:sign.texture, transparent:true, depthWrite:false, side:THREE.DoubleSide, fog:false,
  }));
  card.frustumCulled = false;
  card.renderOrder=1;
  card.material.alphaTest=.01;
  // A shallow bronze-edged timber sill and two stone feet stay behind when
  // the paper face breaks. All six parts share a single instanced draw.
  const standBase = new THREE.InstancedMesh(new THREE.BoxGeometry(),
    new THREE.MeshLambertMaterial({transparent:true}),6);
  const foot = new THREE.Matrix4();
  const baseParts = [
    [-.84,.08,0,.43,.16,.66,0x514757],[.84,.08,0,.43,.16,.66,0x514757],
    [-.84,.17,0,.32,.07,.49,0xd59743],[.84,.17,0,.32,.07,.49,0xd59743],
    [0,.24,0,2.34,.13,.26,0x56282b],[0,.31,0,2.4,.045,.29,0xe1a245],
  ];
  baseParts.forEach(([x,y,z,w,h,d,tint],i)=>{
    standBase.setMatrixAt(i,foot.makeScale(w,h,d).setPosition(x,y,z));
    standBase.setColorAt(i,new THREE.Color(tint));
  });
  group.add(standBase);
  card.material.forceSinglePass = true;
  shards.cracks.material.forceSinglePass = true;
  card.add(shards.cracks);

  const luminous = (color: number) => new THREE.MeshBasicMaterial({
    color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,
  });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1,20,12), luminous(0xffffff));
  const light = textureCanvas();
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
  // The same soft falloff darkens the contact patch without a hard disc.
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 2.45),
    new THREE.MeshBasicMaterial({map:glow.material.map, color:0x08031a, transparent:true, depthWrite:false}));
  shadow.rotation.x = -Math.PI/2;
  glow.scale.setScalar(7);
  orb.add(glow);
  // All layers begin at the palm, rather than forming a wide cap behind it.
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.3,0,1,16), luminous(0x39dfff));
  const core = new THREE.Mesh(new THREE.CylinderGeometry(.52,0,1,12), luminous(0xffffff));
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
  const aura = new THREE.Mesh(new THREE.CylinderGeometry(2.1,0,1,20),luminous(0x269eff));
  beam.add(aura);
  // Two counter-wound filaments stretch with the beam from the palms to the sign.
  const coils = [-1,1].map(side=>{
    const path = Array.from({length:65},(_,i)=>{
      const u=i/64, angle=side*u*Math.PI*5;
      const radius=(.7+.84*Math.sin(u*Math.PI))*Math.sin(u*Math.PI);
      return new THREE.Vector3(radius*Math.cos(angle),u-.5,radius*Math.sin(angle));
    });
    const geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),64,.034,5);
    // TubeGeometry rounds its endpoints beyond the path. Clip the mesh so no
    // filament is drawn behind the palm or past the beam's leading edge.
    const positions = geometry.getAttribute("position");
    for (let i=0;i<positions.count;i++) positions.setY(i,clamp(positions.getY(i),-.5,.5));
    const coil = new THREE.Mesh(geometry,luminous(0xbeffff));
    beam.add(coil);
    return coil;
  });
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(),luminous(0x9dfaff),24);
  sparks.frustumCulled = false;
  const lightPulse = { position: new THREE.Vector3(), color: new THREE.Color(), intensity: 0 };
  group.add(...rings,sparks);
  // The fading board and cracks draw at 1 and 2. Composite the additive
  // layers afterwards while retaining depth tests against the runner and city.
  for (const effect of [orb, glow, beam, core, aura, ...coils, ...rings, sparks, ring, burst]) {
    effect.renderOrder = 3;
  }
  const impactPoint = new THREE.Vector3();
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
  let previous = -1, aspect = -1, fov = -1;
  let cameraJourney = NaN, cameraHasCup = false;
  const boardCenter = new THREE.Vector3();


  function update(camera: THREE.PerspectiveCamera, journey: number, hasCup=false) {
    // Ambient particles still animate while reading, but the runner and camera
    // are scroll-driven. Keep journey separate from the capped running distance.
    if (cameraJourney === journey && cameraHasCup === hasCup &&
        aspect === camera.aspect && fov === camera.fov) return;
    cameraJourney = journey;
    cameraHasCup = hasCup;
    const raw = Math.min(finish,4+journey*167);
    const landing = smoothstep(raw,stairEnd,finish);
    const distance = raw + (finish-raw)*landing;
    const index = Math.min(lastEvent,encounterIndex(distance));
    const {move,side,hit} = encounters[index];
    const color = colors[move];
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
    // Use the same pair of landmarks throughout a crossing, including on rewind.
    const from = encounters[Math.max(0,travel < 0 ? index-1 : index)];
    const to = encounters[Math.min(lastEvent,travel < 0 ? index : index+1)];
    const shoulder = from === to ? side : THREE.MathUtils.lerp(
      from.side,to.side,smoothstep(distance,from.hit+1.25,to.hit-2.75)
    );
    const lane = THREE.MathUtils.lerp(.12*shoulder,side*(firing ? .24 : strikeLane),approach);
    // Hold the supporting foot through contact and ease back into the run.
    const plant = firing ? 0 : smoothstep(offset,-3.6,-.6)*(1-smoothstep(offset,.35,3));
    // Leave room for the guard hand before driving the final step into the strike.
    const drive = move==="Uppercut" ? .49 : move==="Slam" ? .32 : .16;
    const windup = move==="Slam" ? clamp(-offset/.36,0,1) : 1-smoothstep(offset,-.55,0);
    const station = hit+offset*(1-plant)-drive*plant*windup;
    const profile = firing ? 0 : approach;
    const climb = smoothstep(distance,115,130);
    const arrival = smoothstep(distance,169.2,finish);
    const vista = smoothstep(journey,hasCup ? 1.099 : 1,hasCup ? 1.155 : 1.09);
    // Keep the verge and the runner in frame together on narrow screens.
    const portrait = 1-smoothstep(camera.aspect,.55,1);
    const lead = clamp(2.65/camera.aspect,3.8,8.6);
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
    // The fighter plants a foot and accelerates out of a strike. Keep the
    // camera on a continuous track, independent of the animation's timing.
    streetFrame(Math.min(distance,118),frame);
    camera.position.set(shoulder*1.38,1.85,lead+.45).applyMatrix4(frame);
    target.set(shoulder*(1.36+.24*profile+.62*portrait),1.66,-.65).applyMatrix4(frame);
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
      const arc=Math.sin(Math.PI*vista);
      camera.position.lerp(chase.set(-6.23-arc*7,40.65+portrait*6,-75.05+portrait*17),vista);
      target.lerp(ahead.set(13,29,-138),vista);
    }
    // The noticeboard is bolted to the street, not the camera. Fit the shot
    // by turning the camera toward it, never by moving the board on screen.
    // The first two beam stops precede gates at 16 m and 62 m. Leave
    // clearance for the full width of the feet, not just the board centre.
    streetFrame(hit+(firing ? 1.55 : 0),frame);
    const point = contacts.get(index);
    // Keep the inner edge within striking reach and the outer edge inside the curb.
    const x = side*(firing ? 2.36 : 2.66);
    const z = point ? point.z-side*(point.x-x)*Math.tan(bannerYaw) : 0;
    boardCenter.set(x,1.82,z).applyMatrix4(frame);
    const read = smoothstep(offset,-7,-2)*(1-smoothstep(offset,.1,2.8));
    // Push in along the road for a larger reading area without scaling the prop.
    camera.position.addScaledVector(ahead.set(0,0,-1).transformDirection(frame),
      read*(.42+portrait*.7+(firing ? .72 : 0)));
    target.lerp(boardCenter,read*(.52+.25*portrait));
    camera.lookAt(target);
    if (previous===distance && aspect===camera.aspect && fov===camera.fov) return;
    fov=camera.fov;
    previous=distance;
    aspect=camera.aspect;
    shadow.position.copy(hero.position);
    shadow.material.opacity = .94*(1-climb);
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
    if (firing) {
      // Anchor the effect to the animated hand, not the empty space between
      // the two wrist bones when the pose opens up during the transition.
      hand.getWorldPosition(tip);
    }

    // On a narrow screen let the camera finish crossing before revealing the sign.
    const appear = smoothstep(offset,-7.5+portrait*1.35,-6.3+portrait*1.35);
    if (point) tip.copy(point).applyMatrix4(frame);
    card.position.copy(boardCenter);
    card.quaternion.setFromRotationMatrix(frame);
    card.rotateY(-side*(firing ? .18 : bannerYaw));
    card.scale.set(2.25,3,2.25);
    standBase.position.copy(boardCenter).y=.01;
    standBase.quaternion.copy(card.quaternion);
    standBase.material.opacity=appear*(1-smoothstep(offset,2.45,3));
    standBase.visible=standBase.material.opacity>0;
    card.material.opacity = appear*(1-smoothstep(offset,1.45,2.96));
    card.visible = card.material.opacity>0;
    if (card.visible) {
      sign.texture.offset.copy(sign.tiles[index]);
      fractureOrigin.set(0,0,0);
      if (!firing) {
        fractureOrigin.subVectors(tip,card.position)
          .applyQuaternion(inverseBanner.copy(card.quaternion).invert()).divide(card.scale).clampScalar(-.46,.46);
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
    // Local +Z is the printed side, including on bends in the avenue.
    impactPoint.set(0,0,.035).applyQuaternion(card.quaternion).add(card.position);
    delta.subVectors(impactPoint,tip);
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
      hoop.lookAt(impactPoint);
      hoop.rotateY(charge*Math.sin(offset*3+i)*1.35);
      hoop.rotateX(charge*i*.87);
      hoop.scale.setScalar(power*(.32+.33*phase));
      hoop.material.opacity=power*(1-phase*.6);
    });
    burst.visible = flash > 0;
    ring.visible = firing && burst.visible;
    if (!burst.visible) return;
    ring.position.copy(firing ? impactPoint : tip);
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
    standBase.dispose();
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
  return { group, update, dispose, signs:sign.texture, lightPulse };
}
