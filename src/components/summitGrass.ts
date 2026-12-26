import * as THREE from "three";
import { surfaceSampler } from "./surfaceSampler";

// Two crossed tapered blades form a low-cost tuft. One instanced draw places
// them on the existing summit mesh without adding thousands of scene objects.
export function addSummitGrass(root: THREE.Object3D, mobile: boolean) {
  const sample = surfaceSampler(root.getObjectByName("Folded_mountain"));
  if (!sample) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([
    -.13, 0, 0, .13, 0, 0, .045, .53, 0,
    0, 0, -.13, 0, 0, .13, 0, .53, .045,
  ], 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ color: 0x83965b, roughness: 1, side: THREE.DoubleSide });
  const limit = mobile ? 2400 : 4800;
  const grass = new THREE.InstancedMesh(geometry, material, limit);
  grass.name = "Summit grass";
  let seed = 19643;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3();
  const edge1 = new THREE.Vector3(), edge2 = new THREE.Vector3(), normal = new THREE.Vector3();
  let count = 0;
  for (let attempt = 0; attempt < limit * 8 && count < limit; attempt++) {
    sample(random(), a, b, c);
    normal.crossVectors(edge1.subVectors(b, a), edge2.subVectors(c, a)).normalize();
    if (Math.abs(normal.y) < .38) continue;
    const u = Math.sqrt(random()), v = random();
    p.copy(a).multiplyScalar(1 - u).addScaledVector(b, u * (1 - v)).addScaledVector(c, u * v);
    if (p.y < .5 || p.y > 24.5) continue;
    const pathHeight = 25 - (p.z - 10.91) / .94;
    const pathX = 5.5 * Math.sin((25 - pathHeight) * Math.PI / 12.5);
    if (pathHeight >= 0 && pathHeight <= 25 && Math.abs(p.x - pathX) < 3.1 && Math.abs(p.y - pathHeight) < 2) continue;
    dummy.position.copy(p);
    dummy.position.y -= .06;
    dummy.rotation.set(0, random() * Math.PI * 2, 0);
    dummy.scale.setScalar(1 + random() * 1.15);
    dummy.updateMatrix();
    grass.setMatrixAt(count, dummy.matrix);
    color.setHSL(.23 + random() * .06, .4 + random() * .2, .4 + random() * .2);
    grass.setColorAt(count, color);
    count++;
  }
  grass.count = count;
  grass.instanceMatrix.needsUpdate = true;
  if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  grass.computeBoundingSphere();
  root.add(grass);
}
