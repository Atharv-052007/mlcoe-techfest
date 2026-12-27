import * as THREE from "three";
import { surfaceSampler } from "./surfaceSampler";
import { sakuraFlowerGeometry } from "./sakuraFlower";

// GLTFLoader keeps the lantern tower's original material primitives in source
// triangle order. Recover each individual pine and lantern from their repeated
// triangle blocks, leaving the original Blender asset unchanged.
function primitive(root: THREE.Object3D, group: string, material: string) {
  let mesh: THREE.Mesh | undefined;
  root.getObjectByName(group)?.traverse(node => {
    if (node instanceof THREE.Mesh && !Array.isArray(node.material) && node.material.name === material) mesh = node;
  });
  return mesh;
}

function blocks(mesh: THREE.Mesh, indicesPerBlock: number) {
  const geometry = mesh.geometry, index = geometry.index, position = geometry.getAttribute("position");
  if (!index || index.count % indicesPerBlock !== 0) return [];
  const result: THREE.Box3[] = [];
  const point = new THREE.Vector3();
  for (let start = 0; start < index.count; start += indicesPerBlock) {
    const bounds = new THREE.Box3();
    for (let i = start; i < start + indicesPerBlock; i++) bounds.expandByPoint(point.fromBufferAttribute(position, index.getX(i)));
    result.push(bounds);
  }
  return result;
}

export function addSummitDetails(root: THREE.Object3D, mobile: boolean) {
  let seed = 78219;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  const pine = primitive(root, "Cedar_slopes", "Cedar needles");
  // A seven-sided cone has 19 triangles; the lowest cone is unique per tree.
  const pineBounds = pine ? blocks(pine, 57) : [];
  if (pine && pineBounds.length) {
    // The exported lower boughs start .56 below the planting height.
    // Lift all three tiers together so the trunk is exposed above ground.
    const lift = 1.18;
    pine.position.y += lift;
    const tips = primitive(root, "Cedar_slopes", "Pine tips");
    if (tips) tips.position.y += lift;
    const treeBounds = pineBounds;
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.11, .18, 1, 6),
      new THREE.MeshStandardMaterial({ color: 0x553b32, roughness: 1 }), treeBounds.length);
    trunks.name = "Summit pine trunks";
    for (let i = 0; i < treeBounds.length; i++) {
      const bounds = treeBounds[i], height = bounds.max.y - bounds.min.y;
      const center = bounds.getCenter(new THREE.Vector3());
      const radiusScale = Math.max(.6, height * .54);
      dummy.position.set(center.x, bounds.min.y + lift - .65, center.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(radiusScale, 1.9, radiusScale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere();
    root.add(trunks);
  }

  // Distribute the same flower silhouettes as the street trees over the
  // actual summit canopy triangles. A fixed seed and one draw keep it bounded.
  const grove = root.getObjectByName("Sakura_groves");
  const sample = surfaceSampler(grove, "Charcoal");
  let blossoms: THREE.InstancedMesh | undefined;
  if (sample) {
    const capacity = mobile ? 2600 : 5200;
    const flowers = new THREE.InstancedMesh(sakuraFlowerGeometry(),
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), capacity);
    flowers.name = "Summit blossoms";
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const normal = new THREE.Vector3(), forward = new THREE.Vector3(0, 0, 1);
    const ab = new THREE.Vector3(), ac = new THREE.Vector3();
    for (let i = 0; i < capacity; i++) {
      sample(random(), a, b, c);
      normal.crossVectors(ab.subVectors(b,a), ac.subVectors(c,a)).normalize();
      const u = Math.sqrt(random()), v = random();
      dummy.position.copy(a).multiplyScalar(1 - u).addScaledVector(b, u * (1 - v)).addScaledVector(c, u * v).addScaledVector(normal, .025);
      dummy.quaternion.setFromUnitVectors(forward, normal);
      dummy.rotateZ(random() * Math.PI * 2);
      dummy.scale.setScalar(.10 + random() * .09);
      dummy.updateMatrix();
      flowers.setMatrixAt(i, dummy.matrix);
      flowers.setColorAt(i, color.setHex(random() < .5 ? 0xffc4da : 0xffe6ec));
    }
    // Sampling scatters neighbours throughout the buffer. Cluster them once
    // so the mobile renderer can skip offscreen trees in the same draw.
    if (mobile) {
      const matrices = flowers.instanceMatrix.array.slice();
      const colors = flowers.instanceColor!.array.slice();
      const order = Array.from({length: capacity}, (_, i) => i);
      const row = (i: number) => Math.floor(matrices[i * 16 + 14] / 3);
      order.sort((a, b) => row(a) - row(b) || matrices[a * 16 + 12] - matrices[b * 16 + 12]);
      order.forEach((source, dest) => {
        flowers.instanceMatrix.array.set(matrices.subarray(source * 16, source * 16 + 16), dest * 16);
        flowers.instanceColor!.array.set(colors.subarray(source * 3, source * 3 + 3), dest * 3);
      });
    }
    blossoms = flowers;
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    flowers.computeBoundingSphere();
    root.add(flowers);
  }

  const paper = primitive(root, "Lantern_staircase", "Rice paper");
  const lanternBounds = paper ? blocks(paper, 36) : [];
  if (paper && lanternBounds.length) {
    // Paper boxes are 12 triangles each. Add a dark frame in front of each
    // face rather than projecting a grid across unrelated faces in world UVs.
    const lanterns = lanternBounds;
    addApproachGates(root, lanterns);
    const frames = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0x4b2b29, roughness: .8 }), lanterns.length * 12);
    frames.name = "Summit lantern frames";
    let count = 0;
    const place = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
      dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
      frames.setMatrixAt(count++, dummy.matrix);
    };
    for (const bounds of lanterns) {
      const center = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
      if (size.x > 1 || size.y > 1 || size.z > 1) continue;
      const t = .035;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        place(center.x + sx * size.x / 2, center.y, center.z + sz * size.z / 2, t, size.y + t, t);
      }
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) place(center.x, center.y + sy * size.y / 2, center.z + sz * size.z / 2, size.x, t, t);
        for (const sx of [-1, 1]) place(center.x + sx * size.x / 2, center.y + sy * size.y / 2, center.z, t, t, size.z);
      }
    }
    frames.count = count;
    frames.instanceMatrix.needsUpdate = true;
    frames.computeBoundingSphere();
    root.add(frames);
  }
  return blossoms;
}

// Use the paired lanterns as survey markers for the winding approach.
function addApproachGates(root: THREE.Object3D, lanterns: THREE.Box3[]) {
  const frames: THREE.Matrix4[] = [];
  // Leave the final landing open for the castle reveal.
  for (const station of [0, 6]) {
    const left = lanterns[station * 2], right = lanterns[station * 2 + 1];
    if (!left || !right) continue;
    const a = left.getCenter(new THREE.Vector3()), b = right.getCenter(new THREE.Vector3());
    if (Math.abs(a.distanceTo(b) - 3.16) > .05 || Math.abs(a.y - b.y) > .05) continue;
    const base = a.lerp(b, .5);
    base.y -= 1.55;
    frames.push(new THREE.Matrix4().makeTranslation(base.x, base.y, base.z));
  }
  if (frames.length) root.add(buildGates(frames, "Summit approach gates"));
}

export function buildGates(frames: THREE.Matrix4[], name: string) {
  const parts: THREE.Matrix4[] = [];
  const colors: number[] = [];
  const timber = 0xb43c23, tile = 0x282035, brass = 0xe5aa54, stone = 0x847889;
  for (const frame of frames) {
    const beam = (x: number, y: number, w: number, h: number, d: number, color: number, angle = 0) => {
      parts.push(new THREE.Matrix4().makeRotationZ(angle).scale(new THREE.Vector3(w, h, d))
        .setPosition(x, y, 0).premultiply(frame));
      colors.push(color);
    };
    for (const side of [-1, 1]) {
      const x = side * 2.08;
      beam(x, -.48, .56, 1.56, .62, stone);
      beam(x, .36, .48, .16, .52, tile);
      beam(x, 2, .31, 3.2, .32, timber);
      for (const y of [.52, 2.76, 3.42]) beam(x, y, .36, .08, .38, brass);
      beam(x, 3.56, .66, .16, .54, tile);
      beam(side * 2.65, 3.89, 1.16, .18, .65, tile, side * .15);
    }
    beam(0, 2.98, 5.24, .23, .27, timber);
    beam(0, 3.69, 5.68, .2, .46, timber);
    beam(0, 3.81, 4.24, .18, .65, tile);
    beam(0, 3.35, .54, .65, .32, brass);
    beam(0, 3.35, .44, .55, .35, tile);
  }
  const gates = new THREE.InstancedMesh(new THREE.BoxGeometry(),
    new THREE.MeshStandardMaterial({ roughness: .78 }), parts.length);
  gates.name = name;
  parts.forEach((matrix, i) => {
    gates.setMatrixAt(i, matrix);
    gates.setColorAt(i, new THREE.Color(colors[i]));
  });
  return gates;
}
