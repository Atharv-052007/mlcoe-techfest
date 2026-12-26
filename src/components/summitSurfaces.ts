import * as THREE from "three";
import { context2d, textureCanvas } from "./textureCanvas";

type Surface = "masonry" | "rock" | "foliage" | "blossom" | "wood" | "stone" | "roof" | "plaster" | "paper";

// Only paint neighbouring tiles when a mark can actually cross the seam.
// Include the pen width and antialiasing fringe in the bounds.
const center = [0], wrapLow = [0, 256], wrapHigh = [-256, 0];
function offsets(value: number, extent: number) {
  return value < extent ? wrapLow : value > 256 - extent ? wrapHigh : center;
}

// Small repeatable maps are shared across the existing Blender meshes. They
// add surface detail without creating objects or changing the source GLB.
export function makeSurface(kind: Surface) {
  const canvas = textureCanvas();
  canvas.width = canvas.height = 256;
  const pen = context2d(canvas);
  pen.fillStyle = "#eee9e2";
  pen.fillRect(0, 0, 256, 256);
  let seed = 72819 + kind.length * 937;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const count = kind === "paper" ? 280 : kind === "wood" || kind === "roof" ? 480 : 1700;
  for (let i = 0; i < count; i++) {
    const x = random() * 256, y = random() * 256;
    const w = kind === "wood" ? .5 + random() * 1.5 : 1 + random() * (kind === "foliage" ? 5 : 3);
    const h = kind === "wood" ? 4 + random() * 30 : 1 + random() * (kind === "foliage" ? 8 : 3);
    pen.fillStyle = i % 4 === 0 ? "rgba(255,255,255,.42)" : "rgba(36,30,37,.16)";
    for (const dx of offsets(x,w+1)) for (const dy of offsets(y,h+1)) pen.fillRect(x + dx, y + dy, w, h);
  }
  if (kind === "rock" || kind === "stone" || kind === "roof") {
    for (let i = 0; i < 110; i++) {
      const x = random() * 256, y = random() * 256, length = 4 + random() * 27;
      pen.strokeStyle = i % 3 ? "rgba(40,34,41,.20)" : "rgba(255,255,255,.35)";
      pen.lineWidth = .6 + random();
      for (const dx of offsets(x,length+3)) for (const dy of offsets(y,4)) {
        pen.beginPath();
        pen.moveTo(x + dx, y + dy);
        pen.lineTo(x + dx + length * .55, y + dy + 1);
        pen.lineTo(x + dx + length, y + dy - 1);
        pen.stroke();
      }
    }
  }
  // Painted marks read as needles, overlapping petals, grain and masonry,
  // rather than the same near-white noise on every material.
  if (kind === "foliage") {
    for (let i = 0; i < 850; i++) {
      const x = random() * 256, y = random() * 256, length = 7 + random() * 6, lean = 3 + random() * 3;
      pen.strokeStyle = i % 3 ? "rgba(18,48,25,.55)" : "rgba(211,238,154,.58)";
      pen.lineWidth = 1 + random();
      for (const dx of offsets(x,lean+3)) for (const dy of offsets(y,length+3)) {
        pen.beginPath(); pen.moveTo(x + dx, y + dy);
        pen.lineTo(x + dx + lean, y + dy - length); pen.stroke();
      }
    }
  } else if (kind === "blossom") {
    for (let i = 0; i < 460; i++) {
      const x = random() * 256, y = random() * 256, r = 2 + random() * 4;
      pen.fillStyle = i % 4 === 0 ? "rgba(129,37,66,.5)" : "rgba(255,235,235,.66)";
      for (const dx of offsets(x,r+2)) for (const dy of offsets(y,r+2)) {
        pen.beginPath(); pen.ellipse(x + dx, y + dy, r, r * .55, .5, 0, Math.PI * 2); pen.fill();
      }
    }
  } else if (kind === "wood") {
    for (let i = 0; i < 240; i++) {
      const x = random() * 256, y = random() * 256, length = 12 + random() * 45;
      pen.strokeStyle = i % 4 ? "rgba(49,22,21,.48)" : "rgba(255,222,170,.45)";
      pen.lineWidth = .7 + random() * 1.2;
      for (const dx of offsets(x,4)) for (const dy of offsets(y,length+3)) {
        pen.beginPath(); pen.moveTo(x + dx, y + dy);
        pen.lineTo(x + dx + 1, y + dy + length * .5);
        pen.lineTo(x + dx, y + dy + length); pen.stroke();
      }
    }
  } else if (kind === "paper") {
    // Fine translucent fibres keep the warm, emissive paper readable.
    for (let i = 0; i < 130; i++) {
      const x = random() * 256, y = random() * 256;
      pen.strokeStyle = "rgba(120,85,50,.12)";
      pen.lineWidth = .6;
      pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x + 1 + random() * 3, y + 3 + random() * 9); pen.stroke();
    }
  } else if (kind === "masonry") {
    // Eight staggered courses per storey, with a fine highlight on each lip.
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      for (let x = -(row % 2) * 32; x < 256; x += 64) {
        pen.fillStyle = "rgba(43,30,43,.32)";
        pen.fillRect(x, y, 64, 2);
        pen.fillRect(x, y, 1.5, 32);
        pen.fillStyle = "rgba(255,250,220,.44)";
        pen.fillRect(x + 2, y + 2, 62, 1);
      }
    }
  } else if (kind === "stone") {
    // Mortar, chipped edges and cracks make the stair slabs legible at a distance.
    pen.lineWidth = 3;
    pen.strokeStyle = "rgba(36,29,36,.60)";
    for (let row = 0; row <= 4; row++) {
      const y = row * 64;
      pen.beginPath(); pen.moveTo(0, y); pen.lineTo(256, y); pen.stroke();
      for (let col = -1; col < 4; col++) {
        const x = col * 96 + (row % 2) * 48;
        pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x, y + 64); pen.stroke();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function surfaceFor(group: string, name: string): Surface | null {
  if (group === "Folded_mountain") return "rock";
  if (group === "Cedar_slopes") return "foliage";
  if (group === "Sakura_groves") return name === "Charcoal" ? "wood" : "blossom";
  if (!["Lantern_staircase", "Summit_keep", "Gatehouse_and_watchtowers"].includes(group)) return null;
  if (["Granite", "Rock shadows", "Pale stone"].includes(name)) return "stone";
  if (["Cedar", "Charcoal"].includes(name)) return "wood";
  if (["Indigo tile", "Roof ridges"].includes(name)) return "roof";
  if (name === "Lime plaster") return "plaster";
  if (name === "Rice paper" && group === "Lantern_staircase") return "paper";
  return null; // Keep the lantern light and metal bright.
}

function clearStairway(geometry: THREE.BufferGeometry) {
  const positions = geometry.getAttribute("position");
  const index = geometry.index;
  if (!index) return;
  const kept: number[] = [];
  const point = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const inPath = (p: THREE.Vector3) => {
    // Blender z is glTF y; Blender's front (negative y) is positive glTF z.
    const height = 25 - (p.z - 10.91) / .94;
    if (height < 0 || height > 25 || p.y < height - .2 || p.y > height + 5) return false;
    const center = 5.5 * Math.sin((25 - height) * Math.PI / 12.5);
    return Math.abs(p.x - center) < 1.8;
  };
  for (let i = 0; i < index.count; i += 3) {
    const ia = index.getX(i), ib = index.getX(i + 1), ic = index.getX(i + 2);
    a.fromBufferAttribute(positions, ia); b.fromBufferAttribute(positions, ib); c.fromBufferAttribute(positions, ic);
    // Include corners, edge midpoints and centroid, not just the triangle center.
    const intersects = inPath(a) || inPath(b) || inPath(c) ||
      inPath(point.copy(a).add(b).multiplyScalar(.5)) || inPath(point.copy(b).add(c).multiplyScalar(.5)) ||
      inPath(point.copy(c).add(a).multiplyScalar(.5)) || inPath(point.copy(a).add(b).add(c).multiplyScalar(1 / 3));
    if (!intersects) kept.push(ia, ib, ic);
  }
  geometry.setIndex(kept);
}

// Share the generated maps within one renderer, never across WebGL contexts.
export function surfaceLibrary() {
  const textures = new Map<Surface, THREE.Texture>();
  return (kind: Surface) => {
    let map = textures.get(kind);
    if (!map) {
      map = makeSurface(kind);
      textures.set(kind, map);
    }
    return map;
  };
}

export function detailSummitSurfaces(root: THREE.Object3D, surface = surfaceLibrary()) {
  const materials = new Map<THREE.Material, Map<Surface, THREE.MeshStandardMaterial>>();
  for (const group of root.children) {
    group.traverse(node => {
      if (!(node instanceof THREE.Mesh) || Array.isArray(node.material)) return;
      const family = surfaceFor(group.name, node.material.name);
      if (!family) return;
      if (group.name === "Sakura_groves") clearStairway(node.geometry);
      const map = surface(family);
      let variants = materials.get(node.material);
      if (!variants) { variants = new Map(); materials.set(node.material, variants); }
      let material = variants.get(family);
      if (!material) {
        material = (node.material as THREE.MeshStandardMaterial).clone();
        material.map = map;
        // The original blossom and lantern materials have strong emission;
        // untextured emission otherwise washes their surface patterns out.
        if (material.emissive && material.emissive.getHex() !== 0) material.emissiveMap = map;
        variants.set(family, material);
      }
      node.material = material;
      const position = node.geometry.getAttribute("position");
      const normal = node.geometry.getAttribute("normal");
      const uvs = new Float32Array(position.count * 2);
      const scale = family === "rock" ? .24 : family === "foliage" || family === "blossom" ? .8 : .55;
      for (let i = 0; i < position.count; i++) {
        const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i)), nz = Math.abs(normal.getZ(i));
        const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
        // Project each face from its dominant axis instead of stretching a
        // planar texture over vertical cliff and building surfaces.
        uvs[i * 2] = (nx > ny && nx > nz ? z : x) * scale;
        uvs[i * 2 + 1] = (ny > nx && ny > nz ? z : y) * scale;
      }
      node.geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    });
  }
}
