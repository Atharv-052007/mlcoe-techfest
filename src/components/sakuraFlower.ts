import * as THREE from "three";

// The same five-petal geometry is used for the street and summit trees.
export function sakuraFlowerGeometry() {
  const flower = new THREE.BufferGeometry();
  const positions = [0, 0, 0], indices: number[] = [], colors = [1, .4, .035];
  const outline = [.24, .8, 1, .86, 1, .8];
  const segments = 5 * outline.length;
  for (let i = 0; i < segments; i++) {
    const angle = i * 2 * Math.PI / segments;
    const radius = outline[i % outline.length];
    positions.push(radius * Math.cos(angle), radius * Math.sin(angle), radius * .14);
    colors.push(1, 1, 1);
    indices.push(0, i + 1, (i + 1) % segments + 1);
  }
  flower.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  flower.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  flower.setIndex(indices);
  return flower;
}
