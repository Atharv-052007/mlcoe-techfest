import * as THREE from "three";

const wide = [[.13,.21],[.46,.16],[.91,.37],[.86,.78],[.38,.87]];
const narrow = [[.13,.18],[.83,.16],[.9,.43],[.72,.55],[.15,.48]];

function flatBlades(canvas: HTMLCanvasElement) {
  const layer = document.createElement("div");
  layer.className = "flatBlades";
  layer.setAttribute("aria-hidden", "true");
  const stars = wide.map((_, i) => {
    const star = document.createElement("i");
    star.style.animationDuration = (3 + i * .65) + "s";
    layer.append(star);
    return star;
  });
  canvas.after(layer);
  const resize = new ResizeObserver(() => {
    const anchors = canvas.clientWidth < canvas.clientHeight * 1.05 ? narrow : wide;
    anchors.forEach(([x,y],i) => {
      stars[i].style.left = x * 100 + "%";
      stars[i].style.top = y * 100 + "%";
    });
  });
  resize.observe(canvas);
  return () => { resize.disconnect(); layer.remove(); };
}

export function launchBlades(canvas: HTMLCanvasElement, motion: {progress:number}) {
  const context = canvas.getContext("webgl2", { alpha:true, antialias:true });
  if (!context) return flatBlades(canvas);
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
  const steel = new THREE.MeshPhongMaterial({color:0x847e9c,specular:0xffffff,shininess:15});
  const edge = new THREE.MeshPhongMaterial({color:0xf6bd33,emissive:0xd6a640});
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
  let cleared=false;
  function draw(ms:number){
    const t=ms/1000, p=motion.progress;
    if (p >= .9) {
      if (!cleared) renderer.clear();
      cleared=true;
      return;
    }
    cleared=false;
    blades.forEach((mesh,i)=>{
      const mobile=camera.aspect<1.05;
      const [x,y]=(mobile?narrow:wide)[i];
      const depth=6+i*.5;
      const halfHeight=depth*Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
      const angle=p*2.5+pointer*.07;
      const dx=(2*x-1)*camera.aspect, dy=1-2*y;
      const radius=halfHeight*(1-p*.86);
      mesh.position.set(
        (dx*Math.cos(angle)-dy*Math.sin(angle))*radius,
        (dy*Math.cos(angle)+dx*Math.sin(angle))*radius+.055*Math.sin(t+i),
        p*12-i*.5
      );
      mesh.rotation.set(.45*Math.cos(t+i),.45+pointer*.6,t*(1+i*.23)+p*9);
      mesh.scale.setScalar(halfHeight*(mobile ? .072 : .103)*(1+.12*(i%3)));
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
