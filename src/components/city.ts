import * as THREE from "three";

export function createCity(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {alpha:true,antialias:true});
  if (!gl) return;
  const renderer = new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x170d26,.033);
  const camera = new THREE.PerspectiveCamera(72,1,.1,85);
  const city = new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),24000);
  const part = new THREE.Object3D();
  const group = new THREE.Object3D();
  const shade = new THREE.Color();
  let count = 0;
  function block(x:number,y:number,z:number,w:number,h:number,d:number,color:number,tilt=0){
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    part.rotation.z=tilt;
    part.updateMatrix();
    city.setMatrixAt(count,part.matrix.premultiply(group.matrix));
    city.setColorAt(count++,shade.setHex(color));
  }
  const gold=[0xf6bd33,0xf6bd33,0xffda8a,0x69edff,0xf6bd33];
  const lanterns:number[]=[];
  for(let ring=0;ring<23;ring++){
    for(let side=0;side<6;side++){
      const angle=side*Math.PI/3+ring*.21;
      const radius=8.2+Math.sin(ring*7+side)*1.4;
      group.position.set(Math.sin(angle)*radius,-Math.cos(angle)*radius,-ring*6);
      group.rotation.set(0,0,angle);
      group.updateMatrix();
      const light=gold[(Math.floor(ring/4)+side%2)%5];
      for(const x of [-1.6,1.6]){
        const bulb=new THREE.Vector3(x,2.05,2.82).applyMatrix4(group.matrix);
        lanterns.push(bulb.x,bulb.y,bulb.z);
        block(x,1.52,2.82,.045,.9,.045,0xd6a640);
        block(x,2.05,2.82,.26,.46,.26,0xffdf72);
      }
      for(let level=0;level<3;level++){
        const y=level*1.82-2.8;
        const w=6-level*.72;
        block(0,y,0,w,1.8,4,0x291627);
        block(0,y,2.04,w-.38,1.22,.06,light);
        for(let j=-5;j<=5;j++)block(j*(w-.38)/10,y,2.12,.085,1.38,.13,0x341020);
        for(const s of [-1,1]){
          block(0,y+s*.33,2.15,w,.06,.09,0x521829);
          block(s*(w/2-.12),y,2.16,.2,1.82,.24,0xb13223);
          block(s*(w/2+.42),y+.97,0,1.1,.19,5.25,0xa03631,s*.27);
        }
        block(0,y+.86,0,w+.52,.18,5.3,0x110e22);
        for(const edge of [-1,1]){
          block(0,y+.975,edge*2.58,w+.55,.045,.1,light);
          block(edge*w*.47,y+.975,0,.075,.045,5.1,0xbd4240);
        }
        block(0,y+.78,2.67,w+.66,.06,.08,0xf6bd33);
        block(0,y-.8,2.42,w+.3,.14,1,0x6e2031);
        block(0,y-.48,2.86,w+.25,.065,.07,light);
      }
    }
  }
  city.count=count;
  scene.add(city);
  const sprite=document.createElement("canvas");
  sprite.width=sprite.height=64;
  const ctx=sprite.getContext("2d")!;
  const halo=ctx.createRadialGradient(32,32,0,32,32,32);
  halo.addColorStop(0,"#fff2ac");
  halo.addColorStop(.2,"#f6bd33cc");
  halo.addColorStop(1,"#f6bd3300");
  ctx.fillStyle=halo;
  ctx.fillRect(0,0,64,64);
  const map=new THREE.CanvasTexture(sprite);
  const lamps=new THREE.BufferGeometry();
  lamps.setAttribute("position",new THREE.Float32BufferAttribute(lanterns,3));
  const glow=new THREE.PointsMaterial({size:2.7,map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  scene.add(new THREE.Points(lamps,glow));
  const dust = new THREE.BufferGeometry();
  const points = Array.from({length:4800},(_,i)=>i%3===2?-Math.random()*145:Math.random()*16-8);
  dust.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  const embers=new THREE.Points(dust,new THREE.PointsMaterial({color:0xffdf72,size:.055,transparent:true,blending:THREE.AdditiveBlending}));
  scene.add(embers);
  // Two independently rotating bands of ticks and inset diamonds per gateway.
  const gates = new THREE.Group();
  const brass = new THREE.MeshBasicMaterial({color:0xffdf86, fog:false});
  const rim = new THREE.TorusGeometry(3.8,.018,6,128);
  const marker = new THREE.BoxGeometry();
  const dials = [-2,-45,-94].map(z=>{
    const dial = new THREE.Group();
    dial.position.z=z;
    gates.add(dial);
    const bands = [1,.87].map((scale,band)=>{
      const wheel = new THREE.Group();
      wheel.scale.setScalar(scale);
      wheel.add(new THREE.Mesh(rim,brass));
      const ticks = new THREE.InstancedMesh(marker,brass,96);
      for(let i=0;i<96;i++){
        const angle=i*Math.PI/48;
        const major=i%8===0;
        const radius=band?3.65:4.02;
        part.position.set(-Math.sin(angle)*radius,Math.cos(angle)*radius,0);
        part.rotation.z=angle+(major?Math.PI/4:0);
        if(major) part.scale.setScalar(band ? .14 : .24);
        else part.scale.set(.025,i%2 ? .10 : .22,.025);
        part.updateMatrix();
        ticks.setMatrixAt(i,part.matrix);
      }
      wheel.add(ticks);
      dial.add(wheel);
      return {wheel,ticks};
    });
    return {dial,bands};
  });
  scene.add(gates);
  const rays = new THREE.BufferGeometry();
  const lines:number[]=[];
  for(let i=0;i<128;i++){
    const a=i*2.4, r=1.6+(i%11)*.32, z=-(i%23)*.78;
    const x=r*Math.cos(a), y=r*Math.sin(a);
    lines.push(x,y,z,x,y,z-.5-(i%7)*.45);
  }
  rays.setAttribute("position",new THREE.Float32BufferAttribute(lines,3));
  const streaks=new THREE.LineSegments(rays,new THREE.LineBasicMaterial({
    color:0xffebb8,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
  }));
  scene.add(streaks);
  const resize=new ResizeObserver(()=>{
    const width=canvas.clientWidth, height=canvas.clientHeight;
    if(!width || !height) return;
    // Bound the fill cost of the full-screen, multisampled scene on high-DPI displays.
    const ratio=Math.min(devicePixelRatio,1.5,Math.sqrt(2100000/(width*height)));
    renderer.setSize(Math.round(width*ratio),Math.round(height*ratio),false);
    camera.aspect=width/height;
  });
  resize.observe(canvas);
  let progress=0;
  function draw(ms:number){
    const t=ms*.0005;
    const beat=progress*Math.PI*2;
    const rush=Math.exp(-Math.pow((progress-.53)/.145,2));
    camera.fov=(camera.aspect<1?88:72)+rush*15;
    camera.updateProjectionMatrix();
    camera.position.set(1.15*Math.sin(beat),.6*Math.sin(beat*2),7-progress*92);
    camera.lookAt(0,0,camera.position.z-14);
    camera.rotateZ(-progress*3.7+.16*Math.sin(beat)+.025*Math.sin(t)+rush*.46);
    for(const {dial,bands} of dials){
      const distance=camera.position.z-dial.position.z;
      dial.visible=distance>0 && distance<24;
      if(!dial.visible) continue;
      dial.scale.setScalar(Math.min(1,camera.aspect*1.65)*THREE.MathUtils.smoothstep(24-distance,0,9));
      bands[0].wheel.rotation.z=t*.32+beat;
      bands[1].wheel.rotation.z=-t*.53-beat*1.5;
    }
    streaks.visible=rush>.025;
    streaks.position.z=camera.position.z;
    streaks.rotation.z=beat+t*.1;
    streaks.material.opacity=rush*.7;
    embers.rotation.z=t*.14;
    embers.position.y=Math.sin(t);
    renderer.render(scene,camera);
  }
  const observer=new IntersectionObserver(([entry])=>renderer.setAnimationLoop(entry.isIntersecting?draw:null));
  observer.observe(canvas);
  return {
    move(value:number){progress=value},
    dispose(){
      observer.disconnect();resize.disconnect();renderer.setAnimationLoop(null);
      city.dispose();city.geometry.dispose();city.material.dispose();
      for(const {bands} of dials) for(const {ticks} of bands) ticks.dispose();
      rim.dispose();marker.dispose();brass.dispose();rays.dispose();streaks.material.dispose();
      lamps.dispose();glow.dispose();map.dispose();
      dust.dispose();embers.material.dispose();renderer.dispose();
    }
  };
}
