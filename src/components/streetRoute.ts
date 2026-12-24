import * as THREE from "three";

// Distance along the street is independent of the camera's heading.
const heading = (s: number) => .83 * Math.sin(s * Math.PI / 46);
const step = .25;
const start = -16;
const route = [new THREE.Vector3(0, 0, 16)];
for (let s = start; s < 176; s += step) {
  const angle = heading(s + step / 2);
  const last = route[route.length - 1];
  route.push(new THREE.Vector3(last.x + step * Math.sin(angle), 0, last.z - step * Math.cos(angle)));
}

// A shared local frame keeps the storefronts, crosswalks and camera on the same curve.
export function streetFrame(s: number, frame: THREE.Matrix4) {
  const index = (s - start) / step;
  const i = Math.floor(index);
  const a = route[i], b = route[i + 1];
  return frame.makeRotationY(-heading(s)).setPosition(
    a.x + (b.x - a.x) * (index - i), 0, a.z + (b.z - a.z) * (index - i)
  );
}

export function commuterTrain() {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), 96);
  const transform = new THREE.Matrix4();
  const color = new THREE.Color();
  let n = 0;
  const size = new THREE.Vector3();
  function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,angle=0) {
    mesh.setMatrixAt(n, transform.makeRotationZ(angle).scale(size.set(w,h,d)).setPosition(x,y,z));
    mesh.setColorAt(n++, color.setHex(tint));
  }
  for (let car = -1; car <= 1; car++) {
    const x = car * 12;
    box(x,0,0,11.8,2.6,2.4,0xe8dfd0);
    box(x,1.4,0,11.4,.22,2.2,0x414059);
    box(x,-1.38,0,10.6,.28,1.95,0x181627);
    for (const side of [-1,1]) {
      box(x,-.66,side*1.22,11.8,.36,.05,0xe44b33);
      for (let window = -4; window <= 4; window++) {
        box(x+window*1.25,.32,side*1.22,.99,1.04,.08,window%3 ? 0xffdc91 : 0x363951);
      }
    }
  }
  // Match the collector on the Blender train while the model is loading.
  for (const z of [-.46,.46]) {
    box(0,1.96,z,1.52,.07,.07,0x211934,.37);
    box(0,2.48,z,1.52,.07,.07,0x211934,-.37);
    box(-.69,1.6,z,.14,.22,.14,0x211934);
  }
  box(-.69,2.76,0,.19,.09,1.68,0x211934);
  mesh.count = n;
  return mesh;
}

// The Blender street and the fallback both include the central 32 m of deck.
// Keep the extensions in bridge-local space so both train animations share them.
export function railwayExtensions() {
  const pieces: [number, number, number, number, number, number, number, number?][] = [];
  const ink = 0x211934;
  // Train centre travels from -71.4 to 121.8 m, with 17.9 m of cars on either side.
  const left = -96, right = 148;
  for (const [start, end] of [[left, -16], [16, right]]) {
    const middle = (start + end) / 2;
    pieces.push([middle, 6.5, 0, end - start, .64, 3.4, ink]);
    const direction = Math.sign(middle);
    pieces.push([middle - direction, 6.55, 1.72, end - start + 2, .09, .04, 0xffaf4d]);
    for (let x = direction * 17; x > left && x < right; x += direction * 13) {
      pieces.push([x, 3.1, 0, .84, 6.2, 1.8, ink], [x, 5.85, 0, 2.8, .7, 2.6, ink]);
    }
  }
  for (const z of [-.78, .78]) {
    pieces.push([(left + right) / 2, 6.875, z, right - left, .11, .15, 0x858094]);
  }
  // Keep the contact surface level at the collector's top. Only the upper cable sags.
  const contact = 8.35 + 2.805 + .025;
  pieces.push([(left + right) / 2, contact, 0, right - left, .05, .05, ink]);
  for (let x = left; x <= right;) {
    pieces.push(
      [x,9.65,-1.56,.15,5.9,.15,ink],
      [x,12.42,-.61,.12,.12,2.25,ink],
      [x,12.28,0,.18,.22,.18,0x80738a],
      [x,contact+.49,0,.04,.98,.04,ink],
    );
    if (x === right) break;
    const span = Math.min(x === left ? 8 : 16, right - x);
    let previous = .98;
    for (let i = 1; i <= 8; i++) {
      const t = i / 8;
      const height = .98 - 2.2 * t * (1 - t);
      const dx = span / 8, dy = height - previous;
      pieces.push([x+span*t-dx/2,contact+(height+previous)/2,0,
        Math.hypot(dx,dy)+.005,.045,.045,ink,Math.atan2(dy,dx)]);
      if (i % 2 === 0 && i < 8) {
        pieces.push([x+span*t,contact+height/2,0,.026,height,.026,ink]);
      }
      previous = height;
    }
    x += span;
  }
  const track = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), pieces.length);
  const matrix = new THREE.Matrix4();
  const size = new THREE.Vector3();
  const color = new THREE.Color();
  pieces.forEach(([x,y,z,w,h,d,tint,angle=0], i) => {
    track.setMatrixAt(i, matrix.makeRotationZ(angle).scale(size.set(w,h,d)).setPosition(x,y,z));
    track.setColorAt(i, color.setHex(tint));
  });
  return track;
}
