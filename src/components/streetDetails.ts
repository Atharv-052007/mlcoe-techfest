import * as THREE from "three";
import { streetFrame } from "./streetRoute";
import { surfaceLibrary } from "./summitSurfaces";

// The avenue export combines whole blocks by material. Project in metres so
// the same grain size continues across floors, end walls and rooftop faces.
export function textureStreet(root: THREE.Object3D, surface = surfaceLibrary()) {
  const walls = new Set(["814150", "344465", "51405c", "954b39", "344256", "39395a", "464561", "413958", "4e4059"]);
  root.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh) || !(mesh.material instanceof THREE.MeshStandardMaterial)) return;
    const name = mesh.material.name;
    const kind = walls.has(name) ? "masonry" : name === "807084" ? "stone" :
      name === "422639" ? "wood" : ["646080", "817893", "827492"].includes(name) ? "roof" : null;
    if (!kind || mesh.material.map) return;
    const { position, normal } = mesh.geometry.attributes;
    const uv = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      const nx = normal.getX(i), nz = normal.getZ(i);
      const horizontal = Math.abs(normal.getY(i)) > .7;
      uv[2 * i] = (horizontal ? x : x * nz - z * nx) / 2.9;
      uv[2 * i + 1] = (horizontal ? z : y) / 2.9;
    }
    mesh.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    mesh.material.map = surface(kind);
    mesh.material.needsUpdate = true;
  });
}

// These fittings stay in the scene when the loading street swaps to Blender.
export function streetDetails(mobile: boolean) {
  const parts: THREE.Matrix4[] = [], colors: number[] = [];
  const iron = 0x292338, zinc = 0x928c9d, ivory = 0xe4d3ab, brass = 0xd69b52, cedar = 0x844737;
  const frame = new THREE.Matrix4();
  for (let row = 0; row < 18; row++) {
    streetFrame(row * 7 - 1, frame);
    for (const side of [-1, 1]) {
      function box(x: number, y: number, z: number, w: number, h: number, d: number, tint: number, tilt = 0) {
        parts.push(new THREE.Matrix4().makeRotationZ(side * tilt).scale(new THREE.Vector3(w, h, d))
          .setPosition(side * x, y, z).premultiply(frame));
        colors.push(tint);
      }
      const railway = row === 6 || row === 7;
      const floors = railway ? 1 : 2 + ((row * 3 + (side === 1 ? 2 : 0)) * 7 % 5);
      const roof = floors * 2.9;
      if (!railway && row % 2 === 0) {
        // Concrete socket, warning bands, conduit and a strapped junction box.
        box(4.25, .45, 0, .32, .9, .32, zinc);
        for (let i = 0; i < 6; i++) box(4.25, .98 + i * .15, 0, .21, .15, .21, i % 2 ? iron : brass);
        box(4.35, 3.45, 0, .055, 5.2, .06, zinc);
        box(4.45, 3.12, 0, .33, .64, .42, zinc);
        for (const y of [2.91, 3.33, 6.25, 7.84]) box(4.25, y, 0, .24, .08, .24, iron);
        for (const sign of [-1, 1]) box(4.25 + sign * .32, 8.1, 0, .08, .86, .09, zinc, -sign * .84);
        for (const x of [3.48, 3.98, 4.92]) {
          box(x, 8.57, 0, .07, .32, .07, iron);
          for (const y of [8.49, 8.59, 8.69]) box(x, y, 0, .17, .055, .17, ivory);
        }
        box(4.55, 6.8, 0, .51, .94, .54, 0x696778);
        for (const y of [6.32, 7.28]) box(4.55, y, 0, .6, .08, .64, zinc);
        for (let j = -2; j <= 2; j++) box(4.56, 6.8, j * .095, .55, .74, .038, iron);
      }
      // Street-facing joinery sits behind the shop curtains and lanterns.
      for (let j = -3; j <= 3; j++) box(5.79, 1.4, j * 1.1, .22, 2.55, .095, cedar);
      box(5.74, .34, 0, .29, .18, 6.65, iron);
      box(5.72, 2.51, 0, .29, .14, 6.65, brass);
      for (const end of [-1, 1]) {
        box(5.84, roof / 2, end * 3.29, .14, roof, .14, zinc);
        box(9, roof, end * 3.44, 6.14, .18, .27, iron);
        for (let level = 1; level < floors; level++) {
          const y = level * 2.9 + 1.5;
          box(5.83, y, end * 3.29, .21, .09, .21, iron);
          for (const x of [7.3, 9, 10.7]) {
            box(x, y - .65, end * 3.53, 1.32, .11, .22, zinc);
            if (!mobile) box(x, y, end * 3.52, .055, 1.23, .07, iron);
          }
        }
      }
      if (railway) continue;
      box(6.05, roof + .12, 0, .24, .28, 6.85, zinc);
      box(8.3, roof + 1.18, 0, 2.72, .14, 2.65, zinc);
      for (let level = 1; level < floors; level++) {
        const y = level * 2.9 + 1.55;
        for (let j = -2; j <= 2; j++) {
          box(5.81, y - .76, j * 1.23, .34, .11, 1.16, zinc);
          if (!mobile) box(5.84, y + .77, j * 1.23, .27, .085, 1.14, iron);
        }
        if ((row + level) % 2) continue;
        const z = side * 2.45;
        box(5.65, y - .98, z, .46, .46, .94, ivory);
        for (let j = -1; j <= 1; j++) box(5.41, y - .98 + j * .1, z, .045, .05, .74, iron);
      }
    }
  }
  // The Blender deck and the loading street both cross at station 44.5.
  // Use the existing culled fittings batch so the bridge needs no extra draw.
  streetFrame(44.5, frame);
  function bridge(x:number,y:number,z:number,w:number,h:number,d:number,color:number,angle=0) {
    parts.push(new THREE.Matrix4().makeRotationZ(angle).scale(new THREE.Vector3(w,h,d))
      .setPosition(x,y,z).premultiply(frame));
    colors.push(color);
  }
  const concrete=0x887e8a, steel=0x514960, amber=0xffac43;
  for (const side of [-1,1]) {
    const x=side*3.9;
    // Stepped plinth, recessed concrete panels and steel edge protectors.
    bridge(x,.24,0,.68,.48,1.82,steel);
    bridge(x,.51,0,.72,.08,1.86,zinc);
    for (let i=0;i<5;i++) {
      const y=1.04+i*.96;
      bridge(x,y,0,.465,.935,1.53,concrete);
      for (const z of [-.54,.54]) {
        for (const dy of [-.3,.3]) bridge(x-side*.237,y+dy,z,.017,.046,.046,steel);
      }
    }
    for (const end of [-1,1]) {
      bridge(x,2.99,end*.755,.5,4.9,.074,steel);
      // Inset warning plates on the traffic-facing ends of each pier.
      bridge(x,1.24,end*.8,.45,1.28,.045,iron);
      for (let j=0;j<4;j++) bridge(x,.81+j*.28,end*.83,.435,.13,.024,amber,side*end*.4);
      bridge(x,4.66,end*.8,.38,.58,.04,iron);
      bridge(x,4.66,end*.83,.27,.27,.025,brass,Math.PI/4);
      bridge(x,4.66,end*.85,.14,.14,.025,iron,Math.PI/4);
    }
    // Paired knee braces carry the load into the bearing cap.
    bridge(x,5.42,0,.62,.18,1.84,zinc);
    for (const dir of [-1,1]) bridge(x+dir*.46,5.62,0,1.05,.22,1.52,steel,dir*.53);
    bridge(x,5.9,0,2.1,.32,2.55,concrete);
    bridge(x,6.1,0,2.24,.16,2.72,steel);
    // Conduit, saddle clamps and service enclosure on the inner face.
    bridge(x-side*.28,3.01,-.32,.07,4.88,.07,zinc);
    for (const y of [1.45,2.87,4.15,5.12]) bridge(x-side*.28,y,-.32,.105,.06,.16,iron);
    bridge(x-side*.34,2.32,-.32,.22,.68,.54,steel);
    bridge(x-side*.46,2.32,-.32,.035,.55,.43,zinc);
    for (let i=0;i<4;i++) bridge(x-side*.484,2.16+i*.075,-.32,.02,.027,.3,iron);
  }
  // Longitudinal I-girders, transverse ribs and recessed underpass lights.
  for (const z of [-1.38,-.48,.48,1.38]) {
    bridge(0,6.04,z,32,.28,.08,steel);
    bridge(0,5.9,z,32,.065,.24,zinc);
  }
  for (let x=-15;x<=15;x+=1.5) bridge(x,6.07,0,.12,.22,3.3,steel);
  for (const end of [-1,1]) {
    bridge(0,6.23,end*1.71,32,.1,.08,steel);
    for (let x=-15;x<=15;x+=3) bridge(x,6.48,end*1.715,.075,.54,.06,zinc);
    for (const x of [-2.25,0,2.25]) {
      bridge(x,5.88,end*.94,1.42,.18,.36,iron);
      bridge(x,5.78,end*.94,1.22,.06,.26,0xffdf9c);
    }
  }
  // Close the open edge between the last right-hand pavement and the hill.
  // The last slab is centered at station 121, not tangent to 121.75.
  // Set the first shoe just inside its far corner. The mountain edge at
  // x=11.5 is z=-99.75; allow for the slope across the end shoe.
  const curb = new THREE.Vector3(4.28, 0, -.55).applyMatrix4(streetFrame(121, frame));
  const end = new THREE.Vector3(11.5, 0, -98.71);
  const bays = 2, span = curb.distanceTo(end) / bays;
  const angle = Math.atan2(curb.z - end.z, end.x - curb.x);
  for (let i = 0; i <= bays; i++) {
    frame.makeRotationY(angle).setPosition(new THREE.Vector3().lerpVectors(curb, end, i / bays));
    const fence = (x: number, y: number, w: number, h: number, d: number, tint: number) => {
      parts.push(new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, 0).premultiply(frame));
      colors.push(tint);
    };
    fence(0, .16, .32, .36, .32, 0x625970);
    fence(0, .34, .34, .07, .34, iron);
    fence(0, .79, .17, 1.04, .17, cedar);
    fence(0, 1.28, .21, .07, .21, brass);
    fence(0, 1.35, .27, .09, .27, iron);
    if (i === bays) break;
    fence(span / 2, .1, span, .24, .23, 0x50475e);
    fence(span / 2, .24, span, .06, .27, zinc);
    fence(span / 2, .4, span, .1, .11, cedar);
    fence(span / 2, 1.12, span, .13, .16, cedar);
    for (let j = 1; j < 6; j++) fence(span * j / 6, .76, .065, .66, .065, iron);
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ roughness: .76 }), parts.length);
  mesh.name = "Street utility hardware and architectural trim";
  const color = new THREE.Color();
  parts.forEach((matrix, i) => {
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.setHex(colors[i]));
  });
  const planting = fenceGarden(curb, angle, span * bays, mobile);
  return { mesh, planting };
}

// Positive local Z faces away from the road. Overlapping low mounds fill
// the gap beneath the foliage without putting a flat wall behind the rails.
function fenceGarden(curb: THREE.Vector3, angle: number, length: number, mobile: boolean) {
  const blades = mobile ? 96 : 180;
  const garden = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), 5 + 12 * 4 + blades);
  garden.name = "Mountain approach planting";
  garden.position.copy(curb);
  garden.rotation.y = angle;
  const part = new THREE.Object3D(), tint = new THREE.Color();
  let seed = 51, count = 0;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  function plant(x: number, y: number, z: number, w: number, h: number, d: number, color: number, lean = 0) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.set(0, random() * Math.PI * 2, lean);
    part.updateMatrix();
    garden.setMatrixAt(count, part.matrix);
    garden.setColorAt(count++, tint.setHex(color));
  }
  for (let i = 0; i < 5; i++) {
    plant(.55 + i * .86, -.21, 1.6, 1.72, .75, 1.72, 0x415e40);
  }
  for (let i = 0; i < 12; i++) {
    const x = .18 + i * length / 10, z = .78 + random() * .38;
    const h = .44 + random() * .44;
    plant(x, h * .76, z, .65, h, .65, i % 2 ? 0x315844 : 0x45673d);
    for (let j = 0; j < 3; j++) {
      plant(x + random() * .48 - .24, h * 1.42, z - random() * .33, .32, .23 + random() * .18, .32,
        j === 0 ? 0x789549 : 0x557e44);
    }
  }
  for (let i = 0; i < blades; i++) {
    const x = random() * (length + .45), z = i % 3 ? -.21 - random() * .24 : .21 + random() * .24;
    const h = .09 + random() * .2;
    plant(x, h * .62, z, .042, h, .026, i % 3 ? 0x779548 : 0xabc35e, random() - .5);
  }
  return garden;
}
