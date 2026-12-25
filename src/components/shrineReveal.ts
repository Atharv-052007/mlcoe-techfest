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
  const opening = new THREE.Mesh(panel,new THREE.MeshBasicMaterial({color:0xffdf85}));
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

  // Keep the original crest and wordmark legible under the night lighting.
  cup.traverse(obj=>{
    if (!(obj instanceof THREE.Mesh)) return;
    const mat = obj.material as THREE.MeshStandardMaterial;
    mat.fog=false;
    if (mat.map) {
      mat.emissiveMap=mat.map;
      mat.emissive.setScalar(.8);
      mat.alphaTest=.18;
    } else {
      mat.metalness=.42;
      mat.emissive.copy(mat.color).multiplyScalar(.41);
    }
  });
  const key = new THREE.PointLight(0xffe6b4,0,5);
  key.position.set(1.1,3.4,3.8);
  stage.add(key);
  function update(journey:number,aspect:number) {
    stage.visible=journey>.82;
    if (!stage.visible) return;
    const open=smoothstep(journey,.994,1.037);
    const lift=smoothstep(journey,1.01,1.082);
    // Bring the cup past the overhanging roof before lifting it above the lintel.
    const forward=smoothstep(journey,1.01,1.046);
    const settle=smoothstep(journey,1.098,1.15);
    const intensity=open*(1-.8*settle);
    panels.forEach((leaf,i)=>{leaf.position.x=(i?1:-1)*(.67+open*1.34);});
    cup.visible=lift>0;
    cup.scale.setScalar(.42*lift*Math.min(1,aspect*2.2));
    cup.position.set(0,-.56+1.96*lift,.15+2.75*forward);
    cup.rotation.y=-1.15*(1-lift)+.12+settle*.4;
    key.intensity=lift*11;
    rays.position.set(0,.1+2.13*lift,.08+2.12*forward);
    rays.rotation.z=lift*.48+settle*.27;
    halo.scale.setScalar(4+lift*1.65);
    halo.material.opacity=intensity*.83;
    shafts.material.opacity=intensity*.85;
  }
  return {stage,update};
}
