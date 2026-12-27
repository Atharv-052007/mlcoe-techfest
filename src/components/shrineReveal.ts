import { textureCanvas } from "./textureCanvas";
import * as THREE from "three";

const { smoothstep } = THREE.MathUtils;

// The gatehouse and its steps share the tower's Blender-local coordinate system.
export function shrineReveal(cup: THREE.Group) {
  const stage = new THREE.Group();
  stage.position.set(0,26.36,7.48);
  stage.visible = false;
  const panel = new THREE.PlaneGeometry(1,1);
  const door = new THREE.MeshBasicMaterial({ color:0x4d1627 });
  const gold = new THREE.MeshBasicMaterial({ color:0xffbb45 });
  const panels = [-1,1].map(side=>{
    const leaf = new THREE.Group();
    const wood = new THREE.Mesh(panel,door);
    wood.scale.set(1.34,2.66,1);
    leaf.add(wood);
    // One textured lattice per door.
    const tile = textureCanvas();
    tile.width=192; tile.height=384;
    const pen = tile.getContext("2d")!;
    pen.fillStyle="#e8a644";
    for(let i=0;i<7;i++) pen.fillRect(8+i*29,14,3,356);
    for(let i=0;i<9;i++) pen.fillRect(8,14+i*44,177,3);
    pen.fillStyle="#290f22";
    pen.fillRect(0,135,192,114);
    pen.fillStyle="#e8a644";
    pen.fillRect(0,137,192,4);
    pen.fillRect(0,243,192,4);
    pen.save();
    pen.translate(96,192);
    pen.rotate(Math.PI/4);
    pen.fillRect(-28,-28,56,56);
    pen.fillStyle="#851e28";
    pen.fillRect(-17,-17,34,34);
    pen.restore();
    pen.strokeStyle="#f9c66c"; pen.lineWidth=4;
    pen.strokeRect(4,5,184,374);
    for(const y of [30,112,268,350]) {
      const x=side<0?24:168;
      pen.fillStyle="#b67736"; pen.fillRect(x-19,y-8,38,16);
      pen.fillStyle="#ffe2a1"; pen.beginPath(); pen.arc(x,y,5,0,Math.PI*2); pen.fill();
    }
    pen.lineWidth=6; pen.beginPath(); pen.arc(side<0?154:38,192,15,0,Math.PI*2); pen.stroke();
    const map = new THREE.CanvasTexture(tile);
    map.colorSpace = THREE.SRGBColorSpace;
    const lattice = new THREE.Mesh(panel,new THREE.MeshBasicMaterial({map,alphaTest:.4}));
    lattice.scale.copy(wood.scale);
    lattice.position.z=.012;
    const trim = new THREE.Mesh(panel,gold);
    trim.position.set(-side*.65,0,.018);
    trim.scale.set(.04,2.66,1);
    leaf.add(lattice,trim);
    stage.add(leaf);
    return leaf;
  });
  // A recessed hall painted in perspective on the existing solid gatehouse.
  const hall=textureCanvas(); hall.width=hall.height=512;
  const pen=hall.getContext("2d")!;
  const light=pen.createRadialGradient(256,240,10,256,240,320);
  light.addColorStop(0,"#fff7bc"); light.addColorStop(.52,"#b74920"); light.addColorStop(1,"#201224");
  pen.fillStyle=light; pen.fillRect(0,0,512,512);
  for(let i=0;i<5;i++) {
    const edge=215-i*48;
    pen.strokeStyle="#371326"; pen.lineWidth=8+3*i;
    pen.strokeRect(edge,edge,512-edge*2,512-edge*2);
    pen.strokeStyle="#ffb440"; pen.lineWidth=2;
    pen.strokeRect(edge+9,edge+9,494-edge*2,494-edge*2);
    for(const x of [edge+19,493-edge]) {
      pen.fillStyle="#ffda75"; pen.beginPath(); pen.ellipse(x,edge+40,10,17,0,0,Math.PI*2); pen.fill();
    }
  }
  const interior=new THREE.CanvasTexture(hall); interior.colorSpace=THREE.SRGBColorSpace;
  const opening = new THREE.Mesh(panel,new THREE.MeshBasicMaterial({map:interior}));
  opening.scale.set(2.65,2.65,1);
  opening.position.z=-.012;
  const glowCanvas = textureCanvas();
  glowCanvas.width=glowCanvas.height=256;
  const ctx = glowCanvas.getContext("2d")!;
  const glow = ctx.createRadialGradient(128,128,0,128,128,128);
  glow.addColorStop(0,"#fffddc");
  glow.addColorStop(.33,"#ffbf44ae");
  glow.addColorStop(1,"#ff852000");
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,256,256);
  const halo = new THREE.Mesh(panel,new THREE.MeshBasicMaterial({
    map:new THREE.CanvasTexture(glowCanvas),blending:THREE.AdditiveBlending,
    transparent:true,depthWrite:false,
  }));
  const rays = new THREE.Group();
  const vertices:number[] = [], colors:number[] = [];
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16, r=1.2+.65*Math.sin(i*7.1);
    vertices.push(0,0,0,r*Math.cos(a),r*Math.sin(a),0,r*Math.cos(a+.055),r*Math.sin(a+.055),0);
    colors.push(1,.67,.24,0,0,0,0,0,0);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const shafts = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
    vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
  }));
  rays.add(halo,shafts);
  stage.add(opening,rays,cup);
  const dais=new THREE.Group();
  dais.position.set(0,-.65,2.65);
  stage.add(dais);
  for(const [radius,y,height,color] of [[.91,-.28,.48,0x221a32],[1.02,0,.14,0x312838],[.92,.1,.06,0xe5a43b],[.83,.26,.29,0x171525],[.86,.43,.05,0xffcb62]]) {
    const tier=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,48),
      new THREE.MeshStandardMaterial({color,roughness:.36,metalness:.42,emissive:color,emissiveIntensity:.23}));
    tier.position.y=y; dais.add(tier);
  }
  const ripple=new THREE.Mesh(new THREE.RingGeometry(.965,1,72),new THREE.MeshBasicMaterial({
    color:0xffd578,side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  }));
  ripple.rotation.x=-Math.PI/2; ripple.position.set(0,-.51,2.45); stage.add(ripple);
  const seal=new THREE.Mesh(new THREE.RingGeometry(.48,.71,48,1,0,Math.PI*2),
    new THREE.MeshBasicMaterial({color:0xffda75,wireframe:true,transparent:true,depthWrite:false}));
  seal.rotation.x=-Math.PI/2; seal.position.y=.47; dais.add(seal);

  // Reuse the supplied crest on the front of the pedestal.
  const grain=textureCanvas(); grain.width=grain.height=128;
  const brush=grain.getContext("2d")!;
  for(let i=0;i<128;i++) {
    const gray=202+Math.floor(42*(.5+.5*Math.sin(i*71.29)));
    brush.fillStyle=`rgb(${gray},${gray},${gray})`; brush.fillRect(0,i,128,1);
  }
  const brushed=new THREE.CanvasTexture(grain);
  brushed.wrapS=brushed.wrapT=THREE.RepeatWrapping;
  brushed.repeat.set(2,4);
  // Keep the original crest and wordmark legible under the night lighting.
  cup.traverse(obj=>{
    if (!(obj instanceof THREE.Mesh)) return;
    const mat = obj.material as THREE.MeshStandardMaterial;
    mat.fog=false;
    if (mat.map) {
      mat.emissiveMap=mat.map;
      mat.emissive.setScalar(.8);
      mat.alphaTest=.18;
      if(mat.name==="MES crest") {
        const badge=new THREE.Mesh(panel,new THREE.MeshBasicMaterial({map:mat.map,alphaTest:.18,side:THREE.DoubleSide}));
        badge.position.set(0,-.25,.92); badge.scale.setScalar(.39); dais.add(badge);
      }
    } else {
      const enamel=mat.name==="Midnight enamel";
      if (!enamel && obj.geometry.hasAttribute("uv")) mat.roughnessMap=brushed;
      mat.metalness=enamel ? .24 : .56;
      mat.roughness=mat.name==="Polished trim"?.21:.38;
      mat.emissive.copy(mat.color).multiplyScalar(enamel?.22:.37);
    }
  });
  const key = { position: new THREE.Vector3(), color: new THREE.Color(0xffe6b4), intensity: 0 };
  function update(journey:number,aspect:number,t:number) {
    stage.visible=journey>.82;
    if (!stage.visible) {
      key.intensity = 0;
      return;
    }
    const open=.025*smoothstep(journey,.997,1.008)+.975*smoothstep(journey,1.008,1.037);
    const lift=smoothstep(journey,1.01,1.082);
    // Bring the cup past the overhanging roof before lifting it above the lintel.
    const forward=smoothstep(journey,1.01,1.046);
    const settle=smoothstep(journey,1.098,1.15);
    const intensity=open*(1-.8*settle);
    panels.forEach((leaf,i)=>{leaf.position.x=(i?1:-1)*(.67+open*1.34);});
    cup.visible=lift>0;
    cup.scale.setScalar(.42*lift*Math.min(1,aspect*2.2));
    cup.position.set(0,-.56+1.96*lift,.15+2.75*forward);
    cup.rotation.y=-1.15*(1-lift)+.12+settle*.18;
    cup.position.y+=.026*Math.sin(t*3)*lift;
    const pulse=smoothstep(journey,1.055,1.106);
    dais.visible=forward>0;
    dais.scale.setScalar(forward*Math.min(1,aspect*2.2));
    seal.rotation.z=t*.36; seal.material.opacity=.54+.15*Math.sin(t*4);
    ripple.visible=pulse>0 && pulse<1;
    ripple.scale.setScalar(.8+pulse*6); ripple.material.opacity=.78*(1-pulse);
    key.intensity=open*3+lift*8;
    if (key.intensity > 0) {
      // The shared light stays in world space as the gatehouse appears and hides.
      const x=THREE.MathUtils.lerp(-1.8,1.5,smoothstep(journey,1.052,1.103));
      stage.localToWorld(key.position.set(x,3.4,3.8));
    }
    rays.position.set(0,.1+2.13*lift,.08+2.12*forward);
    rays.rotation.z=lift*.48+settle*.27;
    halo.scale.setScalar(4+lift*1.65);
    halo.material.opacity=intensity*.83;
    shafts.material.opacity=intensity*.85;
  }
  return {stage, key, update, dispose:()=>brushed.dispose()};
}
