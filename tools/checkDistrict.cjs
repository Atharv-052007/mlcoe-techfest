const fs=require('fs'),ts=require('typescript'),T=require('three');
const src=['streetRoute','mountainRange','festivalDistrict'].map(n=>fs.readFileSync('src/components/'+n+'.ts','utf8').replace(/^.*import .*$/gm,'').replaceAll('export function','function')).join('\n');
const create=new Function('THREE','document',ts.transpile(src,{target:ts.ScriptTarget.ES2022})+';return festivalDistrict')(T,{createElement:()=>({getContext:()=>({fillRect(){},createRadialGradient:()=>({addColorStop(){}})})})});
global.fetch = async path => new Response(fs.readFileSync('public'+path));
(async () => {
console.time('setup')
const scene=new T.Scene(),d=create(scene,Array.from({length:4},()=>new T.MeshBasicMaterial()));
console.timeEnd('setup'); await new Promise(resolve=>setImmediate(resolve));
const data=require('./avenue.json'),v=new T.Vector3(),m=new T.Matrix4(),boxes=[];
function add(matrix){const size=new T.Vector3().setFromMatrixScale(matrix);boxes.push([matrix.clone().invert(),size])}
for(const [matrix] of data.city)add(m.fromArray(matrix));
for(const mesh of scene.children[0].children)if(mesh.isInstancedMesh){
 console.log(mesh.geometry.type,mesh.count,mesh.instanceMatrix.count);
 if(mesh.count>mesh.instanceMatrix.count)throw Error('capacity');
 if([338,650,3900].includes(mesh.count))for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,m);add(m)}
}
function smooth(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
let min=100;
for(let i=0;i<=500;i++){
 const p=i/500,q=.78*smooth((p-.06)/.88)+.22*smooth((p-.39)/.22),rise=smooth((p-.78)/.145);
 d.update(p*10,q*92,smooth((p-.32)/.36),rise);
 const pos=new T.Vector3(...data.path[Math.round(q*300)][0]);pos.y+=rise*39;
 for(const [inv,size] of boxes){
 v.copy(pos).applyMatrix4(inv);
 min=Math.min(min,Math.max((Math.abs(v.x)-.5)*size.x,(Math.abs(v.y)-.5)*size.y,(Math.abs(v.z)-.5)*size.z))
 }
}
console.log('minimum clearance',min)
const [,crowns,flowers]=scene.children[0].children, inverses=[];
for(let j=0;j<crowns.count;j++){crowns.getMatrixAt(j,m);inverses.push(m.clone().invert())}
let clipped=0;
for(let j=0;j<flowers.count;j++){
 flowers.getMatrixAt(j,m);
 const c=new T.Vector3().setFromMatrixPosition(m);
 const near=inverses.filter(a=>v.copy(c).applyMatrix4(a).length()<1.7);
 const pos=flowers.geometry.attributes.position;
 for(let k=0;k<pos.count;k++){
 const w=new T.Vector3().fromBufferAttribute(pos,k).applyMatrix4(m);
 if(near.some(a=>v.copy(w).applyMatrix4(a).length()<1)){clipped++;break}
 }
}
console.log('clipped',clipped)


const {GLTFLoader}=await import("three/examples/jsm/loaders/GLTFLoader.js");
const {MeshoptDecoder}=await import("three/examples/jsm/libs/meshopt_decoder.module.js");
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const load=async n=>loader.parseAsync(new Uint8Array(fs.readFileSync('public/'+n+'.glb')).buffer,'');
const g=await load('avenue'),tower=(await load('lantern-tower')).scene;
tower.position.set(13,0,-138);tower.rotation.y=-.19;tower.updateMatrixWorld();
const mixer=new T.AnimationMixer(g.scene);
for(const a of g.animations)mixer.clipAction(a).play();
mixer.setTime(10.03332);g.scene.updateMatrixWorld(true);
const pos=g.cameras[0].getWorldPosition(new T.Vector3());pos.y+=39;
const ray=new T.Raycaster();
console.log('animations',g.animations.length);
const ranges=scene.children[0].children.filter(x=>x.material.fog===false);
for(const [w,h] of [[1440,900],[390,844],[768,1024],[360,640],[1920,1080]]) {
 const cam=new T.PerspectiveCamera(w/h<.7?67:59,w/h,.1,240);cam.position.copy(pos);cam.lookAt(13,23,-138);cam.updateMatrixWorld();
 let hits=0;
 for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){
 const r=Math.min(.065*h,.105*w);
 ray.setFromCamera(new T.Vector2(.46+2*dx*r/w,.6+2*dy*r/h),cam);
 if(ray.intersectObjects([...ranges,tower,g.scene]).length)hits++;
 }
 console.log(w,h,'moon obstruction samples',hits);
}
d.dispose();
if(!flowers.count||clipped||min<1||g.animations.length!==2)throw Error('Scene validation failed');
})();
