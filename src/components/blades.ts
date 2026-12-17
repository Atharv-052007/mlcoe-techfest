import * as THREE from "three";

export function launchBlades(canvas: HTMLCanvasElement, motion: {progress:number}) {
  const context = canvas.getContext("webgl2", { alpha:true, antialias:true });
  if (!context) return;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha:true, antialias:true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50,1,.05,25);
  camera.position.z = 6;
  const shape = new THREE.Shape();
  for (let i=0;i<4;i++) {
    const a = i*Math.PI/2;
    if (!i) shape.moveTo(1,0);
    shape.lineTo(.27*Math.cos(a+.55),.27*Math.sin(a+.55));
    shape.lineTo(Math.cos(a+Math.PI/2),Math.sin(a+Math.PI/2));
  }
  const hole = new THREE.Path();
  hole.absarc(0,0,.11,0,Math.PI*2,true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape,{depth:.045,bevelThickness:.03,bevelSize:.04,bevelSegments:1});
  const steel = new THREE.MeshPhongMaterial({color:0x51476d,specular:0xffffff,shininess:15});
  const edge = new THREE.MeshPhongMaterial({color:0xff7733,emissive:0xa72509});
  const blades = Array.from({length:5},()=>{
    const mesh = new THREE.Mesh(geo,[steel,edge]);
    scene.add(mesh);
    return mesh;
  });
  const light = new THREE.DirectionalLight(0xffebce,4);
  light.position.set(3,5,4);
  scene.add(light,new THREE.AmbientLight(0xe2cfff,1.2));
  const resize = new ResizeObserver(()=>{
    camera.aspect = canvas.clientWidth / Math.max(canvas.clientHeight,1);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  });
  resize.observe(canvas);
  let pointer = 0;
  const steer = (e:PointerEvent)=>{pointer=e.clientX/innerWidth-.5};
  window.addEventListener("pointermove",steer);
  const visible = new IntersectionObserver(([entry])=>{
    renderer.setAnimationLoop(entry.isIntersecting ? draw : null);
  });
  function draw(ms:number){
    const t=ms/1000, p=motion.progress;
    blades.forEach((mesh,i)=>{
      const angle=i*2*Math.PI/5+.45+p*3+pointer*.18;
      const r=1-p*.86;
      mesh.position.set(Math.cos(angle)*2.55*camera.aspect*r,Math.sin(angle)*2.36*r+.08*Math.sin(t+i),p*12-i*.5);
      mesh.rotation.set(.55*Math.cos(t+i),.65+pointer,t*(1+i*.23)+p*9);
      mesh.scale.setScalar(.31+i*.035);
    });
    renderer.render(scene,camera);
  }
  visible.observe(canvas);
  return ()=>{
    visible.disconnect();resize.disconnect();
    window.removeEventListener("pointermove",steer);
    renderer.setAnimationLoop(null);
    geo.dispose();steel.dispose();edge.dispose();renderer.dispose();
  };
}
