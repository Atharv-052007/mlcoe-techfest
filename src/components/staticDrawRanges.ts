import * as THREE from "three";

// The avenue, ridges and summit store nearby triangles together. Keep their
// original buffers and draw order, but skip offscreen runs at either end.
// Only static, unshared meshes may own a camera-dependent draw range.
export function staticDrawRanges(root: THREE.Object3D, animated?: Set<THREE.Object3D>) {
  const stride = 96 * 3;
  const meshes = new Map<THREE.BufferGeometry, THREE.Mesh | null>();
  const ranges: { geometry: THREE.BufferGeometry; bounds: THREE.Box3[]; count: number }[] = [];
  root.updateMatrixWorld(true);
  root.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    const geometry = node.geometry;
    meshes.set(geometry, meshes.has(geometry) ? null : node);
  });

  const point = new THREE.Vector3();
  for (const [geometry, mesh] of meshes) {
    if (!mesh || mesh instanceof THREE.InstancedMesh || mesh instanceof THREE.SkinnedMesh ||
        mesh.morphTargetInfluences || geometry.drawRange.start || geometry.drawRange.count !== Infinity) continue;
    let parent: THREE.Object3D | null = mesh;
    while (parent && !animated?.has(parent)) parent = parent.parent;
    if (parent) continue;
    const position = geometry.getAttribute("position");
    const index = geometry.index;
    const count = index?.count ?? position.count;
    if (count < stride * 4) continue;
    const bounds: THREE.Box3[] = [];
    for (let start = 0; start < count; start += stride) {
      const box = new THREE.Box3();
      const end = Math.min(start + stride, count);
      for (let i = start; i < end; i++) {
        box.expandByPoint(point.fromBufferAttribute(position, index ? index.getX(i) : i));
      }
      bounds.push(box.applyMatrix4(mesh.matrixWorld).expandByScalar(.001));
    }
    ranges.push({ geometry, bounds, count });
  }

  return (frustum: THREE.Frustum, shadowPass = false) => {
    for (const { geometry, bounds, count } of ranges) {
      // The shadow camera sees a different part of the street.
      if (shadowPass) {
        geometry.setDrawRange(0, count);
        continue;
      }
      let first = 0, end = bounds.length;
      while (first < end && !frustum.intersectsBox(bounds[first])) first++;
      while (end > first && !frustum.intersectsBox(bounds[end - 1])) end--;
      const start = Math.min(first * stride, count);
      geometry.setDrawRange(start, Math.min(end * stride, count) - start);
    }
  };
}
