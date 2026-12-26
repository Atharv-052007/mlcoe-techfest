import * as THREE from "three";
import { streetFrame } from "./streetRoute";

export const gateFrames = [16, 62, 79, 110].map(s => streetFrame(s, new THREE.Matrix4()));

// avenue.glb batches the old gates with the storefronts by material. Only
// the dark roof and footings share a material with unrelated street objects.
export function removeBakedGates(root: THREE.Object3D) {
  const lane = root.getObjectByName("Market_lane_|_storefronts_and_gates");
  if (!lane) return;
  const local = gateFrames.map(frame => frame.clone().invert());
  const p = new THREE.Vector3();
  for (const mesh of lane.children) {
    if (!(mesh instanceof THREE.Mesh) || Array.isArray(mesh.material)) continue;
    const name = mesh.material.name;
    if (["ce3926", "cf3521", "ffb638"].includes(name)) {
      mesh.geometry.setIndex([]);
      continue;
    }
    if (name !== "211934") continue;
    const { index, attributes } = mesh.geometry;
    if (!index) continue;
    const inGate = (i: number, frame: THREE.Matrix4) => {
      p.fromBufferAttribute(attributes.position, index.getX(i)).applyMatrix4(frame);
      if (Math.abs(p.z) > .44) return false;
      return (p.y > 6.5 && p.y < 7.25 && Math.abs(p.x) < 5.2) ||
        (p.y >= -.01 && p.y <= 1.11 && Math.abs(Math.abs(p.x) - 3.47) < .31);
    };
    const kept: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      if (local.some(frame => inGate(i, frame) && inGate(i + 1, frame) && inGate(i + 2, frame))) continue;
      kept.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
    }
    mesh.geometry.setIndex(kept);
  }
}
