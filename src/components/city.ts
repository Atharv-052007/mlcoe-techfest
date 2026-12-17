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
  const gold=[0xffb048,0xff6041,0xffda8a,0x69edff,0xff8c40];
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
        block(x,1.52,2.82,.045,.9,.045,0xf97029);
        block(x,2.05,2.82,.26,.46,.26,0xffbf53);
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
        block(0,y+.78,2.67,w+.66,.06,.08,0xff6335);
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
  halo.addColorStop(.2,"#ff822acc");
  halo.addColorStop(1,"#ff351000");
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
  const embers=new THREE.Points(dust,new THREE.PointsMaterial({color:0xffc576,size:.055,transparent:true,blending:THREE.AdditiveBlending}));
  scene.add(embers);
  const resize=new ResizeObserver(()=>{
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    camera.aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    camera.fov=camera.aspect<1?88:72;
    camera.updateProjectionMatrix();
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  resize.observe(canvas);
  let progress=0;
  function draw(ms:number){
    const t=ms*.0005;
    const beat=progress*Math.PI*2;
    camera.position.set(1.35*Math.sin(beat),.8*Math.sin(beat*.5),7-progress*30);
    camera.lookAt(0,0,camera.position.z-14);
    camera.rotateZ(-progress*1.36+.16*Math.sin(beat)+.025*Math.sin(t));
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
      lamps.dispose();glow.dispose();map.dispose();
      dust.dispose();embers.material.dispose();renderer.dispose();
    }
  };
}
