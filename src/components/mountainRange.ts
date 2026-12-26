import * as THREE from "three";

// Concentric ridges with a saddle to the right of the keep for the rising moon.
export function mountainRange(layer: number) {
  const positions: number[] = [], shades: number[] = [];
  const summit = layer === 0;
  const rock = new THREE.Color();
  const snow = new THREE.Color();
  const u = new THREE.Vector3(), v = new THREE.Vector3();
  const sun = new THREE.Vector3(-.8,.5,.32).normalize();
  const count = 576;
  const steps = 15;
  function point(i:number, j:number) {
    const a = 2*Math.PI*(i%count)/count;
    const f = j/steps;
    const saddle = 1 - THREE.MathUtils.smoothstep(Math.abs(a-2.74),.15,.33);
    const crag = Math.abs(Math.sin(12*a+layer+Math.sin(19*a)*.4));
    const height = (summit ? 63 : 47) - saddle*(summit ? 28 : 20) - crag*10
      + 4*Math.sin(a*7+layer) + 2.6*Math.cos(39*a) + 1.1*Math.sin(a*133);
    const fold = Math.sin(41*a+2*f)+.38*Math.sin(86*a-3*f)+.22*Math.cos(137*a+4*f);
    // Strata and narrow gullies add rock detail to the existing silhouette.
    // They are baked into the ridge mesh, not extra objects or draw calls.
    const gullies = Math.pow(Math.abs(Math.sin(73*a+1.8*f+layer)), 8);
    const strata = Math.sin(101*a+f*17+layer)*Math.sin(f*45+a*9);
    const detail = (gullies*1.15+strata*.34)*Math.sin(Math.PI*f);
    const radius = (summit?145:115)-(1-f)*24 + fold*3.2 + 4*Math.sin(7*a) + detail;
    const p = new THREE.Vector3(8+radius*Math.sin(a),-6+(height+6)*f,-52+radius*Math.cos(a));
    const cap = summit && f > .83+.09*Math.sin(33*a)+.05*Math.sin(79*a)+crag*.05;
    return { p, cap, f };
  }
  type Vertex = ReturnType<typeof point>;
  function triangle(a:Vertex,b:Vertex,c:Vertex) {
    const normal = u.subVectors(b.p,a.p).cross(v.subVectors(c.p,a.p)).normalize();
    const illumination = THREE.MathUtils.clamp(.45+normal.dot(sun)*.52,0,1);
    const grain = .88 + .12*Math.sin(a.p.x*.83+a.p.z*.37)*Math.sin(a.p.y*.65+b.p.y*.28);
    rock.setRGB((.15+.33*illumination)*grain,(.14+.32*illumination)*grain,(.3+.45*illumination)*grain);
    snow.setRGB(.55+.45*illumination,.58+.42*illumination,.73+.27*illumination);
    for(const vert of [a,b,c]) {
      positions.push(vert.p.x,vert.p.y,vert.p.z);
      const color = vert.cap ? snow : rock;
      const fade = .52 + vert.f*.48;
      shades.push(color.r*fade,color.g*fade,color.b*fade);
    }
  }
  let previous = Array.from({length:steps+1},(_,j)=>point(0,j));
  for(let i=1;i<=count;i++) {
    const next = Array.from({length:steps+1},(_,j)=>point(i,j));
    for(let j=0;j<steps;j++) {
      triangle(previous[j],previous[j+1],next[j]);
      triangle(next[j],previous[j+1],next[j+1]);
    }
    previous = next;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  return new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
    side:THREE.DoubleSide,vertexColors:true,fog:false
  }));
}
