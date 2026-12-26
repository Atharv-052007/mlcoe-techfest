import * as THREE from "three";

// Sample the concatenated index ranges without allocating an object for
// every triangle. Preserve traversal order and one random draw per sample.
export function surfaceSampler(root: THREE.Object3D | undefined, exclude?: string) {
  const ranges: { start: number; index: THREE.BufferAttribute; position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute }[] = [];
  let count = 0;
  root?.traverse(node => {
    if (!(node instanceof THREE.Mesh) || !node.geometry.index) return;
    if (exclude && (Array.isArray(node.material) || node.material.name === exclude)) return;
    const { index, attributes } = node.geometry;
    if (!index.count) return;
    ranges.push({ start: count, index, position: attributes.position });
    count += index.count / 3;
  });
  if (!count) return;
  return (random: number, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    const triangle = Math.floor(random * count);
    let i = ranges.length - 1;
    while (triangle < ranges[i].start) i--;
    const { start, index, position } = ranges[i];
    const offset = (triangle - start) * 3;
    a.fromBufferAttribute(position, index.getX(offset));
    b.fromBufferAttribute(position, index.getX(offset + 1));
    c.fromBufferAttribute(position, index.getX(offset + 2));
  };
}
