import * as THREE from "three";

// The source mountain assigns random materials to individual quads. Replace
// those abrupt patches with one continuous, position-based mountain palette.
export function detailSummitMountain(root: THREE.Object3D) {
  const mountain = root.getObjectByName("Folded_mountain") ?? root.getObjectByName("Folded mountain");
  if (!mountain) return;

  const forest = new THREE.Color(0x355b4c);
  const moss = new THREE.Color(0x627853);
  const rock = new THREE.Color(0x797576);
  const highlight = new THREE.Color(0xaaa396);
  const color = new THREE.Color();
  let material: THREE.MeshStandardMaterial | undefined;

  mountain.traverse(node => {
    if (!(node instanceof THREE.Mesh) || Array.isArray(node.material)) return;
    if (!material) {
      // The source materials are shared by other objects, so do not mutate them.
      material = (node.material as THREE.MeshStandardMaterial).clone();
      material.color.set(0xffffff);
      material.emissive.set(0x101510);
      material.map = null;
      material.vertexColors = true;
      material.roughness = 1;
    }
    const positions = node.geometry.getAttribute("position");
    const colors = new Float32Array(positions.count * 3);
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      // Smooth functions of position agree across the original material seams.
      const variation = Math.sin(x * .19 + Math.sin(z * .12)) * Math.cos(z * .17 + y * .08);
      const detail = Math.sin(x * .39 + z * .21 + y * .16) * Math.cos(z * .27 - y * .19);
      const height = THREE.MathUtils.smoothstep(y + variation * 2.5, 4, 24);
      color.copy(forest).lerp(moss, THREE.MathUtils.clamp(.32 + variation * .22 + detail * .08, 0, 1));
      color.lerp(rock, height * .68);
      color.lerp(highlight, THREE.MathUtils.clamp((variation + detail * .25) * .12, 0, .14));
      color.toArray(colors, i * 3);
    }
    node.geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    node.material = material;
  });
}
