const fs=require('fs'),ts=require('typescript'),THREE=require('three');
const source=fs.readFileSync('src/components/city.ts','utf8');
const route=fs.readFileSync('src/components/streetRoute.ts','utf8').replace(/^.*import .*$/gm,'').replaceAll('export function','function');
const code=route+'\n'+source.slice(source.indexOf('const BLOCK_COUNT'),source.indexOf('export function createCity'))+source.slice(source.indexOf('  const fogDay'),source.indexOf('  const sprite'))+'\nreturn {city,train,viaduct,wires,profile,lanterns,scene,panels,streetFrame};';
const {city,train,viaduct,wires,profile,lanterns,scene,panels,streetFrame}=new Function('THREE','document',ts.transpile(code,{target:ts.ScriptTarget.ES2022}))(THREE,{createElement:()=>({getContext:()=>({strokeRect(){},fillText(){},fillRect(){}})})});
function boxes(mesh){return Array.from({length:mesh.count},(_,i)=>{const m=new THREE.Matrix4(),c=new THREE.Color();mesh.getMatrixAt(i,m);mesh.getColorAt(i,c);return [m.elements,c.getHexString()]})}
const frames=Array.from({length:22},(_,i)=>streetFrame(i*7-1,new THREE.Matrix4()).elements)
const path=Array.from({length:301},(_,i)=>{let p=i/300,d=p*92,r=Math.exp(-(((p-.5)/.17)**2)),h=1.65+1.46*Math.sin(Math.PI*p)-.74*r;return [[d,.38*Math.sin(2*Math.PI*p),h],[d+7,0,h+.58+.62*r]].map(([s,x,y])=>new THREE.Vector3(x,y,0).applyMatrix4(streetFrame(s,new THREE.Matrix4())).toArray())})
fs.writeFileSync('tools/avenue.json',JSON.stringify({city:boxes(city),train:boxes(train),bridge:viaduct.matrix.elements,wires,profile,lanterns,frames,path,signs:scene.children.filter(o=>panels.includes(o.material)).map(o=>[o.position.toArray(),o.rotation.y,panels.indexOf(o.material)])}))

require("./sakura.cjs")(THREE, streetFrame, boxes(city));
