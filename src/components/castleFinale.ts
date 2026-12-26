import * as THREE from "three";
import { textureCanvas, context2d } from "./textureCanvas";

const { smoothstep } = THREE.MathUtils;
const tau = 2 * Math.PI;
const gold = 0xf6bd33, timber = 0x853427, ink = 0x221a31;

// Static batches live in tower coordinates, independent of the camera path.
function batch(root: THREE.Group, geometry: THREE.BufferGeometry, name: string) {
  const matrices: THREE.Matrix4[] = [], colors: number[] = [];
  const part = new THREE.Object3D();
  return {
    put(x:number,y:number,z:number,w:number,h:number,d:number,color:number,yaw=0,roll=0) {
      part.position.set(x,y,z);
      part.rotation.set(0,yaw,roll,"YXZ");
      part.scale.set(w,h,d);
      part.updateMatrix();
      matrices.push(part.matrix.clone());
      colors.push(color);
    },
    finish() {
      const mesh = new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({roughness:.76}),matrices.length);
      mesh.name = name;
      const tint = new THREE.Color();
      matrices.forEach((matrix,i)=>{
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,tint.setHex(colors[i]));
      });
      root.add(mesh);
      return mesh;
    },
  };
}

function pennants(root: THREE.Group) {
  const canvas = textureCanvas();
  canvas.width=192; canvas.height=960;
  const ctx=context2d(canvas);
  ctx.fillStyle="#92252b"; ctx.fillRect(0,0,192,960);
  ctx.strokeStyle=ctx.fillStyle="#ffda83"; ctx.lineWidth=5;
  ctx.strokeRect(12,12,168,936);
  ctx.font="bold 92px sans-serif"; ctx.textAlign="center";
  Array.from("TECHZEST").forEach((letter,i)=>ctx.fillText(letter,96,136+i*105));
  const map=new THREE.CanvasTexture(canvas); map.colorSpace=THREE.SRGBColorSpace;
  const geometry=new THREE.PlaneGeometry(1.04,5.2,4,16);
  const cloth=new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,emissiveMap:map,emissive:0x674537});
  for(const side of [-1,1]) {
    const flag=new THREE.Mesh(geometry,cloth);
    flag.position.set(side*4.15,30.23,5.42);
    root.add(flag);
  }
  const p=geometry.attributes.position;
  return (t:number)=>{
    for(let i=0;i<p.count;i++) {
      const drop=2.6-p.getY(i);
      p.setZ(i,drop*.045*Math.sin(drop*2.4+p.getX(i)*3-t*3));
    }
    p.needsUpdate=true;
  };
}

export function castleFinale(tower: THREE.Group, mobile:boolean) {
  const root=new THREE.Group();
  root.name="Castle festival";
  tower.add(root);
  let seed=247;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const architecture=batch(root,new THREE.BoxGeometry(),"Castle joinery");
  const box=architecture.put;
  const garden=batch(root,new THREE.IcosahedronGeometry(1,0),"Stair gardens");
  const lamps: THREE.Vector3[]=[];
  // Match the five progressively smaller roofs and both two-storey towers.
  for(const cx of [-8.3,0,8.3]) {
    let y=cx ? 26.08 : 27.6, r=cx ? 3.4 : 8.25;
    for(let level=0;level<(cx?2:5);level++) {
      const width=r*1.1, height=r*.48;
      for(const side of [-1,1]) {
        const x=cx+side*width*.51;
        box(x,y+height*.5,width*.53,.16,height,.17,timber);
        for(const v of [.08,.85]) box(x,y+height*v,width*.53,.22,.085,.23,gold);
        box(x,y+height*.9,width*.58,r*.19,.15,.26,ink);
        lamps.push(new THREE.Vector3(x,y+height*.67,width*.61));
      }
      for(let j=-3;j<=3;j++) {
        const x=cx+j*width/8;
        for(const offset of [-.09,.09]) box(x,y+height*(.54+offset),width*.525+.04,width*.08,.04,.055,ink);
      }
      // Segmented eave caps follow the quartic upsweep of the source roof.
      const tiles=mobile?12:24;
      for(let j=0;j<tiles;j++) {
        const u=(j+.5)*2/tiles-1;
        box(cx+u*r,y+height+r*(.139*u**4-.017),r*1.003,r*1.94/tiles,r*.032,.075,
          j%3?0x494260:0x574c68,0,Math.atan(.556*u**3));
      }
      box(cx,y+.12,width*.59,width*1.17,.09,.14,gold);
      for(let j=-8;j<=8;j++) box(cx+j*width/15,y+height*.14,width*.585,.06,height*.28,.07,timber);
      y+=r*.688; r*=.82;
    }
  }
  for(const side of [-1,1]) {
    box(side*4.15,32.88,5.42,1.42,.09,.1,gold);
    for(let k=0;k<5;k++) {
      const x=side*(2.5+k*1.2);
      box(x,26.97,6.03,.12,.44,.12,ink);
      lamps.push(new THREE.Vector3(x,26.57,6.04));
    }
    for(let i=0;i<5;i++) {
      const x=side*(2.12+i*1.35);
      box(x,25.4,7.12,.16,.82,.16,timber);
      box(x,25.84,7.12,.23,.1,.23,gold);
      if(i<4) box(x+side*.675,25.68,7.12,1.35,.1,.1,timber);
    }
    for(let j=0;j<6;j++) for(let i=0;i<5;i++) {
      box(side*(2.14+i*1.05),25.057,6.65+j*.64,1.03,.022,.62,(i+j)%2?0x776b72:0x887c80);
    }
  }
  const path=(y:number)=>-5.5*Math.sin(y*Math.PI/12.5);
  for(let i=0;i<100;i++) {
    const y=i*.25, z=34.41-.94*y;
    for(const side of [-1,1]) {
      const x=path(y)+side*1.58;
      if(i%8===0) lamps.push(new THREE.Vector3(x,y+1.65,z));
      if(i%16===4) {
        const sx=x+side*.68;
        box(sx,y-.28,z,.68,1.12,.7,0x655f69);
        box(sx,y+.31,z,.82,.13,.8,0x958d87);
        garden.put(sx,y+.57,z,.31,.34,.31,0xa0998d);
        box(sx,y+.92,z,.22,.12,.22,gold);
      }
      garden.put(x+side*.19,y-.38,z,.42,.54,.36,0x605c62);
      garden.put(x+side*.12,y+.09,z,.28,.1,.22,0x54713b);
      for(let j=0;j<(mobile?2:4);j++) {
        const offset=rand();
        garden.put(path(y+.25*offset)+side*(1+rand()*.44),y+.118,z-offset*.235,.055,.014,.032,
          j%2?0xffc3cc:0xe68daa,rand()*tau);
      }
      if(i%3===0) {
        const bx=x+side*.66;
        garden.put(bx,y+.12,z,.53,.44,.45,0x395d3a);
        garden.put(bx,y+.39,z,.34,.24,.34,0x749649);
        garden.put(bx,y+.61,z,.087,.075,.08,0xffbdaa);
        garden.put(bx,y-.04,z,.68,.08,.09,0x51332e,side*.55);
      }
    }
  }
  architecture.finish();
  const greenery=garden.finish();
  const wave=pennants(root);
  const lights=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshBasicMaterial(),lamps.length);
  const part=new THREE.Object3D(), tint=new THREE.Color();
  lamps.forEach((p,i)=>{
    part.position.copy(p); part.scale.set(.215,.32,.215); part.updateMatrix();
    lights.setMatrixAt(i,part.matrix);
  });
  root.add(lights);
  // Shared soft-edged map for valley haze and the spray at each cascade.
  const mistCanvas=textureCanvas(); mistCanvas.width=mistCanvas.height=128;
  const ctx=context2d(mistCanvas), gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,"#fff"); gradient.addColorStop(1,"#ffffff00");
  ctx.fillStyle=gradient; ctx.fillRect(0,0,128,128);
  const mist=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(mistCanvas),transparent:true,depthWrite:false,opacity:.24,color:0xa7b3ed}),8);
  root.add(mist);
  const streams=batch(root,new THREE.BoxGeometry(),"Cascade ribbons");
  // Front contours sampled at one-metre intervals from Folded_mountain.
  const banks=[[29.09,26.55,24.43,22.69,21.26,20.28,19.45,18.81,18.33,17.87,17.39,16.85,16.21,15.49,14.66],
    [39.69,36.86,33.64,30.44,27.89,26.29,25.18,24.13,22.84,21.01,18.71,16.52,14.95,13.94,13.22]];
  banks.forEach((bank,k)=>{
    for(let i=0;i<14;i++) {
      const dz=bank[i+1]-bank[i];
      streams.put(k?11:-11,i+.5,bank[i]+dz*.5+.12,Math.hypot(1,dz)+.06,.075,.56,
        i%2?0x7292ac:0x82a4ba,Math.PI/2,Math.atan2(1,-dz));
    }
  });
  streams.finish();
  const lanternCount=mobile?100:220;
  const sky=new THREE.InstancedMesh(new THREE.CylinderGeometry(.78,.63,1.8,8),new THREE.MeshBasicMaterial(),lanternCount);
  const seeds=Array.from({length:lanternCount},(_,i)=>{
    sky.setColorAt(i,tint.setHex([0xffac44,0xffda89,0xff7951][i%3]));
    return [rand(),rand(),rand(),rand()];
  });
  sky.frustumCulled=false; root.add(sky);
  const sparks=new THREE.InstancedMesh(new THREE.OctahedronGeometry(),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),mobile?240:540);
  sparks.frustumCulled=false; root.add(sparks);
  const flakes=Array.from({length:sparks.count},(_,i)=>{
    sparks.setColorAt(i,tint.setHex([0xffce58,0xff94ac,0xfff3bd,0x87dafa][i%4]));
    return [rand(),rand(),rand()];
  });
  const warm=new THREE.Color(0xffdc87);
  let previousClimb=-1, previousCelebration=-1;
  for(const mesh of [mist, sky, sparks]) mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const windows = new Set<THREE.MeshStandardMaterial>();
  tower.traverse(node=>{
    if(node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial &&
      node.material.name==="Rice paper" && !node.material.map) windows.add(node.material);
  });
  return (journey:number,t:number)=>{
    root.visible=journey>.58;
    if(!root.visible) return;
    wave(t);
    greenery.visible=journey>.68;
    const climb=smoothstep(journey,.74,1), celebration=smoothstep(journey,1.085,1.15);
    if (celebration !== previousCelebration) {
      windows.forEach(material=>{ material.emissiveIntensity=1.05+celebration*.95; });
      previousCelebration=celebration;
    }
    if (climb !== previousClimb) {
      lamps.forEach((p,i)=>lights.setColorAt(i,tint.setHex(0xb75c2d).lerp(warm,smoothstep(climb,p.y/48-.12,p.y/48))));
      lights.instanceColor!.needsUpdate=true;
      previousClimb=climb;
    }
    part.rotation.set(0,0,0);
    for(let i=0;i<8;i++) {
      const spray=i<2;
      part.position.set((i%2?1:-1)*(spray?11:14)+Math.sin(t+i),spray?1:3+i*2,spray?banks[i][0]:26-i);
      part.scale.set(spray?6:24,spray?3:5,1); part.updateMatrix(); mist.setMatrixAt(i,part.matrix);
    }
    mist.instanceMatrix.needsUpdate=true;
    mist.frustumCulled=false;
    sky.visible=celebration>0;
    if(sky.visible) seeds.forEach(([a,b,c,d],i)=>{
      part.position.set((a<.5?-1:1)*(10+Math.abs(a-.5)*67)+Math.sin(t+d*20),3+celebration*(10+((b+t*.035)%1)*53),c*46-25);
      part.scale.setScalar((.13+d*.24)*celebration); part.updateMatrix(); sky.setMatrixAt(i,part.matrix);
    });
    if (sky.visible) sky.instanceMatrix.needsUpdate=true;
    sparks.visible=journey>.72;
    if(!sparks.visible) return;
    flakes.forEach(([a,b,c],i)=>{
      const phase=(a+t*.27)%1;
      part.rotation.z=0;
      if(i%5===0) {
        // Water droplets follow the same slope as the two ribbons.
        const y=13.99*(1-phase), j=Math.floor(y), bank=banks[i%2];
        part.position.set((i%2?1:-1)*(10.74+b*.52),y,THREE.MathUtils.lerp(bank[j],bank[j+1],y-j)+.2+c*.1);
        part.scale.set(.024,.1,.025);
      } else if((i%5===1 || i%5===3) && celebration>0) {
        const burst=i%4, u=(t*.84+burst*.37+journey*3)%1, angle=a*tau;
        const radius=(5+6*b)*Math.sqrt(u);
        part.position.set((burst%2?1:-1)*(13+burst*3)+Math.cos(angle)*radius,47+burst*3+Math.sin(angle)*radius-4*u*u,-12-c*3);
        part.rotation.z=angle;
        part.scale.set(.62*(1-u)*celebration,.14*(1-u)*celebration,.1*celebration);
      } else if(i%5===2 && journey>1) {
        const q=smoothstep(journey,1,1.08);
        part.position.set((a-.5)*(3+celebration*19)+.22*Math.sin(t*3+c*12),25.7+((b+t*.3)%1)*(4+celebration*12),8.1+c*2.3);
        part.scale.set(.035*q,.014*q,.026*q); part.rotation.z=t*2+a*20;
      } else {
        const y=a*25;
        part.position.set(path(y)+(b-.5)*8+Math.sin(t+c*20)*.45,y+.4+c*3,34.41-.94*y);
        part.scale.setScalar(.018+.022*phase);
      }
      part.updateMatrix(); sparks.setMatrixAt(i,part.matrix);
    });
    sparks.instanceMatrix.needsUpdate=true;
  };
}
