import type { SignAtlas, WorkerSigns } from "./eventSigns";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { textureCanvas } from "./textureCanvas";
import type { cityModels } from "./cityModels";
import { festivalDistrict, staticStreetGroups } from "./festivalDistrict";
import { streetRunner } from "./streetRunner";
import { castleFinale } from "./castleFinale";
import { shrineReveal } from "./shrineReveal";
import { detailSummitMountain } from "./summitMountain";
import { detailSummitSurfaces, surfaceLibrary } from "./summitSurfaces";
import { addSummitGrass } from "./summitGrass";
import { addSummitDetails, buildGates } from "./summitDetails";
import { streetDetails, textureStreet } from "./streetDetails";
import { streetLighting } from "./streetLighting";
import { staticDrawRanges } from "./staticDrawRanges";
import { removeBakedGates, gateFrames } from "./streetGates";
import { streetFrame, commuterTrain, railwayExtensions } from "./streetRoute";
import * as THREE from "three";

const BLOCK_COUNT = 4608;
const EMBER_FLOATS = 2250;
const MAX_PIXELS = 2560 * 1440;
const PHONE_PIXELS = 1080 * 1920;

// Blender exports one mesh per material primitive, even under a single static
// node. Re-baking primitives that share a material into one mesh (world
// transforms folded into the vertices, relative to the model root) keeps the
// exact same triangles, normals and materials, but submits far fewer draws.
// Animated subtrees are always excluded, and any group whose attributes do
// not match is left untouched.
function mergeStaticByMaterial(root: THREE.Object3D, excluded: Set<THREE.Object3D>) {
  root.updateMatrixWorld(true);
  const inverseRoot = root.matrixWorld.clone().invert();
  const byMaterial = new Map<THREE.Material, { mesh: THREE.Mesh; matrix: THREE.Matrix4 }[]>();
  root.traverse(obj => {
    if (!(obj instanceof THREE.Mesh) || obj instanceof THREE.SkinnedMesh || obj instanceof THREE.InstancedMesh) return;
    if (Array.isArray(obj.material)) return;
    for (let p: THREE.Object3D | null = obj; p; p = p.parent) {
      if (excluded.has(p)) return;
      if (p === root) break;
    }
    const list = byMaterial.get(obj.material) ?? [];
    list.push({ mesh: obj, matrix: inverseRoot.clone().multiply(obj.matrixWorld) });
    byMaterial.set(obj.material, list);
  });
  for (const [material, items] of byMaterial) {
    if (items.length < 2) continue;
    const build = (indexed: boolean) => {
      const geos: THREE.BufferGeometry[] = [];
      for (const { mesh, matrix } of items) {
        const geo = indexed || !mesh.geometry.index ? mesh.geometry.clone() : mesh.geometry.toNonIndexed();
        geo.applyMatrix4(matrix);
        geos.push(geo);
      }
      const merged = mergeGeometries(geos, false);
      geos.forEach(geo => geo.dispose());
      return merged;
    };
    const merged = build(true) ?? build(false);
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, material);
    mesh.name = items[0].mesh.name;
    mesh.matrixAutoUpdate = false;
    root.add(mesh);
    for (const { mesh: old } of items) {
      old.removeFromParent();
      old.geometry.dispose();
    }
  }
}

// Static nodes never change their local transform after load, so the renderer
// can skip recomposing their matrices every frame. Animated nodes (and only
// those) keep updating; a frozen child still follows its animated parent.
function freezeStatic(root: THREE.Object3D, excluded: Set<THREE.Object3D>) {
  root.traverse(obj => {
    if (excluded.has(obj)) return;
    obj.updateMatrix();
    obj.matrixAutoUpdate = false;
  });
}

function animatedNodes(scene: THREE.Object3D, clips: THREE.AnimationClip[]) {
  const nodes = new Set<THREE.Object3D>();
  for (const clip of clips) {
    for (const track of clip.tracks) {
      const node = scene.getObjectByName(track.name.slice(0, track.name.lastIndexOf(".")));
      if (node) nodes.add(node);
    }
  }
  return nodes;
}

export function createCity(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  models: Pick<ReturnType<typeof cityModels>, "mobile" | "load">,
  sampleScroll: (ms: number) => void,
  onModelError: (name: string) => void,
  signsAtlas?: SignAtlas | WorkerSigns
) {
  const { mobile } = models;
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
    stencil: false,
  }) as WebGL2RenderingContext | null;
  if (!gl) return;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
    stencil: false,
  });

  const fogDay = new THREE.Color(0xffb182);
  const fogNight = new THREE.Color(0x55469a);
  const summitFog = new THREE.Color(0x403569);
  const emberDay = new THREE.Color(0xffdf72);
  const emberNight = new THREE.Color(0x69e8ff);
  const glowDay = new THREE.Color(0xffca66);
  const glowNight = new THREE.Color(0xff8167);

  const scene = new THREE.Scene();
  const sun = new THREE.Color(0xfff1d2);
  const moon = new THREE.Color(0xb5e5ff);
  const key = new THREE.DirectionalLight(sun, 1.55);
  key.position.set(-3, 4, 9);
  const skyFill = new THREE.Color(0xb4ccff), groundFill = new THREE.Color(0xff9d99);
  const summitSky = new THREE.Color(0xe5ebff), summitGround = new THREE.Color(0xf4bacb);
  const fill = new THREE.HemisphereLight(skyFill, groundFill, 1.22);
  scene.add(key, fill);
  const fog = new THREE.FogExp2(fogDay.getHex(), 0.026);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 240);
  const city = new THREE.InstancedMesh(
    new THREE.BoxGeometry(),
    new THREE.MeshLambertMaterial(),
    BLOCK_COUNT
  );
  const part = new THREE.Object3D();
  const shade = new THREE.Color();
  const frame = new THREE.Matrix4();
  const point = new THREE.Vector3();
  let origin = 0;
  function align(z: number) {
    origin = z;
    streetFrame(7-z, frame);
  }
  let count = 0;
  function block(x: number, y: number, z: number, w: number, h: number, d: number, color: number, tilt = 0) {
    part.position.set(x, y, z-origin);
    part.scale.set(w, h, d);
    part.rotation.z = tilt;
    part.updateMatrix();
    city.setMatrixAt(count, part.matrix.premultiply(frame));
    city.setColorAt(count++, shade.setHex(color));
  }
  // Static street geometry shares a single instanced draw call.
  const lanterns: number[] = [];
  // Radius, height and tint of each horizontal fold, shared with the Blender build.
  const profile: [number, number, number][] = [
    [0,-.4,0x28132a],[.145,-.4,0x28132a],[.145,-.334,0x431c2a],
  ];
  const ribs = 12;
  for (let rib = 0; rib <= ribs; rib++) {
    const u = rib / ribs;
    const radius = .14 + .135 * Math.pow(Math.sin(Math.PI * u), .62);
    const y = (u - .5) * .65;
    const paper = new THREE.Color(0xf53d19).lerp(new THREE.Color(0xffc060), Math.sin(Math.PI*u)).getHex();
    profile.push([radius,y-.007,paper],[radius-.003,y,0x98251c],[radius,y+.007,paper]);
  }
  profile.push([.145,.334,0x431c2a],[.145,.4,0x28132a],[.014,.4,0x28132a],[.014,.5,0x28132a]);
  const wires: number[] = [];
  const previousPoles = new Map<number, {row: number; anchors: THREE.Vector3[]}>();
  function span(start: THREE.Vector3, end: THREE.Vector3, sag: number) {
    const sample = new THREE.Vector3();
    const segments = 20;
    for (let step = 0; step < segments; step++) {
      for (const u of [step / segments, (step + 1) / segments]) {
        sample.lerpVectors(start, end, u);
        sample.y -= 4 * sag * u * (1 - u);
        wires.push(sample.x, sample.y, sample.z);
      }
    }
  }
  const ink = 0x211934;
  const fronts = [0x814150, 0x344465, 0x51405c, 0x954b39, 0x344256];
  const lights = [0xffab58, 0xffdf9c, 0xff767e, 0x83d8ef];
  const signs = ["RAMEN", "TECHZEST", "CAFE", "ARCADE"];
  const panels = signs.map((label,i) => {
    const image = textureCanvas();
    image.width = 128;
    image.height = 640;
    const pen = image.getContext("2d")!;
    pen.fillStyle = ["#cf2949","#183564","#ffd46b","#703297"][i];
    pen.fillRect(0,0,128,640);
    pen.strokeStyle = pen.fillStyle = i === 2 ? "#341736" : "#fff3ce";
    pen.lineWidth = 5;
    pen.strokeRect(7,7,114,626);
    pen.font = "900 72px sans-serif";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    Array.from(label).forEach((letter,j) => pen.fillText(letter,64,30+(j+.5)*580/label.length));
    const texture = new THREE.CanvasTexture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({map:texture});
  });
  const panel = new THREE.PlaneGeometry(.86,4.3);
  // All 32 storefronts share four textures. Keep one draw per texture.
  const storefronts = panels.map(material => {
    const batch = new THREE.InstancedMesh(panel, material, 36);
    batch.count = 0;
    scene.add(batch);
    return batch;
  });
  const signTransform = new THREE.Matrix4();
  block(0,-.14,-70,140,.26,220,0x323048);
  for (let row=0; row<18; row++) {
    const z = 8-row*7;
    align(z);
    block(0,.01,z,.095,.02,3.6,0xffce85);
    if (row%5===2) {
      for(let stripe=-5; stripe<=5; stripe++) block(stripe*.74,.025,z,.42,.02,2.4,0xc7bac0);
    }
    for (const side of [-1,1]) {
      const index = row*3 + (side===1 ? 2 : 0);
      const nearRail = row === 6 || row === 7;
      const floors = nearRail ? 1 : 2 + (index*7%5);
      const light = lights[index%4];
      for(let dz=-3;dz<=3;dz++) {
        align(z+dz);
        block(side*5.4,.08,z+dz,2.7,.18,1.5,0x807084);
        block(side*3.85,.01,z+dz,.09,.02,1.28,0xffeac2);
      }
      align(z);
      block(side*9,floors*1.45,z,6,floors*2.9,6.88,fronts[index%5]);
      // Recessed windows, balcony ledges and shop curtains.
      for(let level=0;level<floors;level++) {
        const y = level*2.9+1.55;
        block(side*5.96,y+1.27,z,.76,.18,7,ink);
        for(let j=-2;j<=2;j++) {
          const lit = !level || (j+row+level)%3!==0;
          block(side*5.965,y,z+j*1.23,.09,level?1.44:2.32,1.04,lit ? light : ink);
          block(side*5.87,y,z+j*1.23,.09,1.55,.045,ink);
          if (!level) block(side*5.28,2.22,z+j*1.23,.09,.64,1.17,index%2?0x9d293c:0x243659);
        }
        block(side*5.82,y+.26,z,.12,.08,6.84,ink);
      }
      block(side*5.46,2.75,z,1.54,.22,6.9,ink);
      block(side*5.21,2.88,z,.95,.05,6.8,light);
      if (nearRail) continue;
      block(side*8.3,floors*2.9+.55,z,2.5,1.2,2.4,ink);
      block(side*6.6,floors*2.9+1.2,z,.07,3,.07,ink);
      block(side*6.6,floors*2.9+2.2,z,1.8,.05,.05,ink);
      const batch = storefronts[index%4];
      signTransform.makeTranslation(side*4.98,5.17,2.9).premultiply(frame);
      batch.setMatrixAt(batch.count++,signTransform);
      block(side*5.32,7.28,z+2.8,1.6,.1,.12,ink);
      for(const offset of [-2,0,2]) {
        lanterns.push(...point.set(side*4.85,2.17,offset).applyMatrix4(frame).toArray());
      }
      if(row%2===0) {
        block(side*4.25,4.5,z,.15,9,.15,ink);
        block(side*4.25,8.4,z,1.8,.12,.12,ink);
        // End the utility run at the railway and resume on the opposite side.
        const anchors = [3.48, 3.98].map(x => new THREE.Vector3(side*x, 8.46, 0).applyMatrix4(frame));
        const previous = previousPoles.get(side);
        if (previous && previous.row + 2 === row) {
          anchors.forEach((end, i) => {
            const start = previous.anchors[i];
            span(start, end, start.distanceTo(end) * (i ? .042 : .056));
          });
        }
        previousPoles.set(side, { row, anchors });
        if (side === 1 && row % 4 === 2) {
          span(new THREE.Vector3(-4.25, 8.95, 0).applyMatrix4(frame),
            new THREE.Vector3(4.25, 8.95, 0).applyMatrix4(frame), .53);
        }
      }
    }
  }
  // The railway crosses the avenue between two rows of shops.
  const bridgeZ = -37.5;
  align(bridgeZ);
  block(0,6.5,bridgeZ,32,.64,3.4,ink);
  block(0,6.55,bridgeZ+1.72,28,.09,.04,0xffaf4d);
  for (const side of [-1,1]) block(side*3.9,3.1,bridgeZ,.42,6.2,1.5,ink);
  const viaduct = new THREE.Group();
  viaduct.applyMatrix4(frame);
  const train = commuterTrain();
  const extensions = railwayExtensions();
  viaduct.add(train, extensions);
  scene.add(viaduct);
  // World-space thickness keeps nearby spans distinct from distant wires.
  const cables = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(.021, .021, 1, 6, 1, true),
    new THREE.MeshBasicMaterial({ color: ink }),
    wires.length / 6
  );
  const up = new THREE.Vector3(0, 1, 0);
  const segment = new THREE.Vector3();
  for (let i = 0; i < wires.length; i += 6) {
    point.fromArray(wires, i);
    segment.fromArray(wires, i + 3).sub(point);
    part.position.copy(point).addScaledVector(segment, .5);
    part.scale.set(1, segment.length() + .002, 1);
    part.quaternion.setFromUnitVectors(up, segment.normalize());
    part.updateMatrix();
    cables.setMatrixAt(i / 6, part.matrix);
  }
  scene.add(cables);
  city.count = count;
  city.instanceMatrix.needsUpdate = true;
  if (city.instanceColor) city.instanceColor.needsUpdate = true;
  city.computeBoundingSphere();
  city.matrixAutoUpdate = false;
  city.updateMatrix();
  scene.add(city);
  const sprite = textureCanvas();
  // Keep the same gates visible through the fallback-to-avenue swap.
  const gates = buildGates(gateFrames.map(m => m.clone().scale(new THREE.Vector3(1.7, 1.75, 1.7))), "City gates");
  const { mesh: fittings, planting } = streetDetails(models.mobile);
  scene.add(gates, fittings, planting);
  const lighting = streetLighting(renderer, scene, mobile, lanterns);
  gates.castShadow = true;
  for (const mesh of [city, gates, fittings, planting]) lighting.shade(mesh);
  sprite.width = sprite.height = 64;
  const ctx = sprite.getContext("2d")!;
  const halo = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  // Keep the sprite neutral so the night lights can transition fully to cyan.
  halo.addColorStop(0, "#ffffffff");
  halo.addColorStop(0.18, "#ffffffb0");
  halo.addColorStop(0.5, "#ffffff38");
  halo.addColorStop(1, "#ffffff00");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(sprite);
  const shadeGeometry = new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)), mobile ? 10 : 14);
  const tint = new THREE.Color();
  const colors = new Float32Array(shadeGeometry.attributes.position.count * 3);
  for (let i = 0; i < colors.length / 3; i++) {
    tint.setHex(profile[i % profile.length][2]).toArray(colors, i * 3);
  }
  shadeGeometry.setAttribute("color", new THREE.BufferAttribute(colors,3));
  const shades = new THREE.InstancedMesh(shadeGeometry,
    new THREE.MeshBasicMaterial({ vertexColors: true }), lanterns.length / 3);
  for (let i = 0; i < lanterns.length; i += 3) {
    shades.setMatrixAt(i / 3, frame.makeTranslation(point.fromArray(lanterns, i)));
  }
  scene.add(shades);
  const lamps = new THREE.BufferGeometry();
  lamps.setAttribute("position", new THREE.Float32BufferAttribute(lanterns, 3));
  const glow = new THREE.PointsMaterial({
    color: glowDay.getHex(),
    size: 1.7,
    opacity: .32,
    map,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lanternPoints = new THREE.Points(lamps, glow);
  lanternPoints.matrixAutoUpdate = false;
  lanternPoints.updateMatrix();
  scene.add(lanternPoints);
  const dust = new THREE.BufferGeometry();
  const points = new Float32Array(EMBER_FLOATS);
  for (let i = 0; i < EMBER_FLOATS; i++) {
    points[i] = i % 3 === 2 ? -Math.random() * 135 : Math.random() * 16 - 8;
  }
  dust.setAttribute("position", new THREE.BufferAttribute(points, 3));
  const embers = new THREE.Points(
    dust,
    new THREE.PointsMaterial({
      color: emberDay.getHex(),
      size: 0.065,
      map,
      depthWrite: false,
      transparent: true,
      blending: THREE.AdditiveBlending,
    })
  );
  scene.add(embers);
  const district = festivalDistrict(scene, panels, lighting, mobile);
  // Three.js compiles different shaders when the visible light count changes.
  // The beam and shrine never overlap, so share one light outside both groups.
  const accent = new THREE.PointLight(0xffffff, 0, 5, 2);
  scene.add(accent);
  const cullFittings = staticStreetGroups(fittings, 24, models.mobile ? 35 : 55);
  let cullBlocks: ReturnType<typeof staticStreetGroups> | undefined = staticStreetGroups(city, 32, 92);
  function releaseFallback() {
    if (!cullBlocks) return;
    cullBlocks = undefined;
    city.removeFromParent();
    city.dispose();
    city.geometry.dispose();
    city.material.dispose();
    train.removeFromParent();
    train.dispose();
    train.geometry.dispose();
    train.material.dispose();
  }
  const cullWires = staticStreetGroups(cables, 20, 92);
  const cullLanterns = staticStreetGroups(shades, 3, 64, mobile ? 1 : 3);
  const frustum = new THREE.Frustum();
  const projection = new THREE.Matrix4();
  let cullMarket: ReturnType<typeof staticDrawRanges> | undefined;
  let cullTower: ReturnType<typeof staticDrawRanges> | undefined;
  let cullBlossoms: ReturnType<typeof staticStreetGroups> | undefined;
  let culledJourney = NaN;
  scene.onBeforeRender = () => {
    if (journey === culledJourney && !lighting.shadow.needsUpdate) return;
    // Restore camera culling on the frame after a full shadow bake.
    culledJourney = lighting.shadow.needsUpdate ? NaN : journey;
    // Three has updated the camera matrices and has yet to submit draws.
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    cullMarket?.(frustum, lighting.shadow.needsUpdate);
    if (tower?.visible) {
      cullTower?.(frustum);
      cullBlossoms?.(frustum, camera.position);
    }
    cullBlocks?.(frustum,camera.position);
    cullFittings(frustum, camera.position);
    cullWires(frustum,camera.position);
    cullLanterns(frustum,camera.position);
    district.cull(frustum,camera.position);
  };
  const streetPosition = new THREE.Vector3();
  const streetRotation = new THREE.Quaternion();
  const lookout = new THREE.Vector3(13, 23, -138);
  const upperDirection = new THREE.Vector3();
  let rise = 0;
  let progress = 0;
  let night = 0;
  let lastFov = -1;
  let lastAspect = -1;
  const maxSide = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number;
  // Match the device's pixel density up to a fixed pixel budget. Keep that
  // buffer stable through toolbar changes. Sample sustained motion only:
  // deliberately throttled idle frames are not evidence of GPU pressure.
  let drawnJourney = -1;
  let baseWidth = 0, baseHeight = 0, quality = 1, reading = false;
  let moving = false, samples = 0, elapsed = 0, fastWindows = 0;
  function resizeBuffer() {
    const scale = reading ? 1 : quality;
    const w = Math.max(1,Math.round(baseWidth * scale));
    const h = Math.max(1,Math.round(baseHeight * scale));
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w,h,false);
  }
  function sampleBudget(dt: number, changed: boolean) {
    if (changed && moving && dt > 0 && dt < 120) {
      elapsed += dt;
      if (++samples >= 36) {
        const average = elapsed / samples;
        fastWindows = average < 18 ? fastWindows + 1 : 0;
        const next = average > 23 ? Math.max(.7, quality - .15)
          : fastWindows >= 4 ? Math.min(1, quality + .15) : quality;
        if (next !== quality) {
          quality = next;
          resizeBuffer();
          fastWindows = 0;
        }
        samples = elapsed = 0;
      }
    }
    moving = changed;
  }
  function updateSize(width:number,height:number,pixelRatio:number) {
    if (!width || !height) return;
    const ratio = Math.min(
      pixelRatio, mobile ? 2.4 : 2,
      Math.sqrt((mobile ? PHONE_PIXELS : MAX_PIXELS) / (width * height)),
      maxSide / Math.max(width, height)
    );
    baseWidth = width * ratio;
    baseHeight = height * ratio;
    resizeBuffer();
    culledJourney = NaN;
    camera.aspect = width / height;
    drawnJourney = -1;
  }
  const target = new THREE.Vector3();
  let flight: { mixer: THREE.AnimationMixer; camera: THREE.Camera; start: number; duration: number } | undefined;
  let runner: ReturnType<typeof streetRunner> | undefined;
  let journey = 0;
  let sampled = -1;
  let lastDraw = -Infinity, lastMotion = -Infinity;
  function draw(ms: number) {
    sampleScroll(ms);
    // Keep ambient motion while reading a ticket without running the GPU
    // at the phone's full refresh rate. Scroll frames always take priority.
    if (journey === drawnJourney) {
      if (ms - lastDraw < 1000 / (mobile ? 10 : 20) - 1) return;
    }
    const changed = journey !== drawnJourney;
    if (changed) lastMotion = ms;
    // Restore fine lettering after scrolling settles. Avoid resizing for brief
    // pauses between wheel events and preserve the measured motion budget.
    const settled = ms-lastMotion > 450;
    if (reading !== settled) {
      reading = settled;
      resizeBuffer();
    }
    sampleBudget(ms-lastDraw, changed);
    drawnJourney = journey;
    lastDraw = ms;
    const t = ms * 0.0005;
    const beat = progress * Math.PI * 2;
    const rush = Math.exp(-Math.pow((progress - 0.5) / 0.17, 2));
    const nextFov = THREE.MathUtils.lerp((camera.aspect < 1 ? 82 : 72) + rush * 4,
      camera.aspect < .7 ? 67 : 59, rise);
    if (Math.abs(nextFov - lastFov) > 1e-4 || Math.abs(camera.aspect - lastAspect) > 1e-4) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
      lastFov = nextFov;
      lastAspect = camera.aspect;
    }
    if (flight) {
      if (sampled !== progress) {
        // Sample both Blender actions together. Stay just inside the final frame
        // so reverse scrolling never wraps the train to its starting position.
        flight.mixer.setTime(flight.start + progress * (flight.duration - .00001));
        if (!runner) {
          flight.camera.getWorldPosition(streetPosition);
          flight.camera.getWorldQuaternion(streetRotation);
        }
        sampled = progress;
      }
      if (!runner) {
        camera.position.copy(streetPosition);
        camera.quaternion.copy(streetRotation);
      }
    } else {
      const distance = progress * 92;
      if (!runner) {
        const height = 1.65 + 1.46 * Math.sin(Math.PI * progress) - .74 * rush;
        camera.position.set(.38 * Math.sin(beat), height, 0).applyMatrix4(streetFrame(distance,frame));
        target.set(0, height + .58 + rush * .62, 0).applyMatrix4(streetFrame(distance + 7,frame));
        camera.lookAt(target);
      }
      train.position.set((distance - 34) * 2.1,8.35,0);
      train.visible = Math.abs(train.position.x) < 34;
    }
    if (runner) runner.update(camera, journey, !!reveal);
    finale?.(journey,t);
    reveal?.update(journey,camera.aspect,t);
    const effect = reveal?.key.intensity ? reveal.key : runner?.lightPulse;
    accent.intensity = effect?.intensity ?? 0;
    if (effect && effect.intensity > 0) {
      accent.position.copy(effect.position);
      accent.color.copy(effect.color);
    }
    // Lift between the last gateway and the next span of utility lines.
    if (!runner && rise > 0) {
      camera.position.y += rise * 39;
      // Interpolate viewing directions to avoid roll when yaw and pitch change together.
      upperDirection.subVectors(lookout, camera.position).normalize();
      camera.getWorldDirection(target).lerp(upperDirection, rise).add(camera.position);
      camera.lookAt(target);
    }
    lighting.update(night, rise);
    // Ease back to the original summit palette as the street drops away.
    fill.color.lerpColors(skyFill, summitSky, rise);
    fill.groundColor.lerpColors(groundFill, summitGround, rise);
    fog.color.lerpColors(fogDay, fogNight, night).lerp(summitFog, rise);
    fog.density = .029 - .022 * rise;
    if (tower) {
      tower.visible = camera.position.z < -13 || rise > 0;
      // Keep the silhouette. Restore small details before the first stair.
      const nearSummit = rise > 0 || camera.position.distanceToSquared(tower.position) < 74 * 74;
      for (const detail of summitDetail) detail.visible = nearSummit;
    }
    district.update(t, progress * 92, night, rise);
    embers.position.x = camera.position.x;
    embers.position.y = Math.sin(t);
    renderer.render(scene, camera);
  }
  let disposed = false;
  const surface = surfaceLibrary();
  let market: THREE.Group | undefined;
  let tower: THREE.Group | undefined;
  const summitDetail: THREE.Object3D[] = [];
  let reveal: ReturnType<typeof shrineReveal> | undefined;
  let finale: ReturnType<typeof castleFinale> | undefined;
  // Submit hidden materials before their first draw. Only poll for readiness
  // on browsers that can check it without blocking.
  async function warmShaders(group: THREE.Group | THREE.Scene) {
    try {
      if (renderer.extensions.has("KHR_parallel_shader_compile")) {
        await renderer.compileAsync(group, camera, scene);
      } else {
        renderer.compile(group, camera, scene);
      }
    } catch (error) {
      if (!disposed) console.warn("Shader warm-up unavailable", error);
    }
  }
  const viewerLoader = Promise.all([
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("three/examples/jsm/libs/meshopt_decoder.module.js"),
  ]).then(([{ GLTFLoader }, { MeshoptDecoder }]) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder));
  const runnerReady = viewerLoader.then(async loader => {
    if (disposed) return;
    const model = await models.load(loader, "street-runner");
    if (disposed) return releaseMarket(model.scene);
    const actor = streetRunner(model, renderer.capabilities.maxTextureSize, signsAtlas);
    actor.group.traverse(mesh => {
      if (mesh instanceof THREE.SkinnedMesh) lighting.shade(mesh, true);
    });
    renderer.initTexture(actor.signs);
    runner = actor;
    culledJourney = NaN;
    scene.add(actor.group);
    // Include street details that can be offscreen at the initial scroll position.
    await warmShaders(scene);
  }).catch(error => {
    if (disposed) return;
    onModelError("street-runner");
    console.warn("Street runner unavailable", error);
  });
  const towerReady = viewerLoader.then(async loader => {
    if (disposed) return;
    const model = await models.load(loader, "lantern-tower");
    if (disposed) return releaseMarket(model.scene);
    tower = model.scene;
    detailSummitMountain(tower);
    detailSummitSurfaces(tower, surface);
    const flowers = addSummitDetails(tower, models.mobile);
    if (mobile && flowers) cullBlossoms = staticStreetGroups(flowers, 16, Infinity);
    addSummitGrass(tower, models.mobile);
    for (const child of tower.children) {
      if (child.name === "Summit blossoms" || child.name === "Summit grass") summitDetail.push(child);
    }
    tower.position.set(13,0,-138);
    tower.rotation.y = -.19;
    tower.traverse(node => {
      node.updateMatrix();
      node.matrixAutoUpdate = false;
    });
    // The tower has no animation tracks, so every primitive can merge by material.
    mergeStaticByMaterial(tower, new Set());
    if (mobile) cullTower = staticDrawRanges(tower);
    culledJourney = NaN;
    finale = castleFinale(tower, models.mobile);
    scene.add(tower);
    const towerShaders = warmShaders(tower);
    const cup = await models.load(loader, "shrine-cup");
    if (disposed) return releaseMarket(cup.scene);
    reveal = shrineReveal(cup.scene);
    culledJourney = NaN;
    tower.add(reveal.stage);
    await Promise.all([towerShaders, warmShaders(reveal.stage)]);
  }).catch(error => { if (!disposed) { onModelError("lantern-tower"); console.warn("Lantern tower or trophy unavailable", error); } });
  function releaseMarket(group: THREE.Group) {
    group.traverse(child => {
      if (!(child instanceof THREE.Mesh)) return;
      if (child instanceof THREE.InstancedMesh) child.dispose();
      child.geometry.dispose();
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      for (const material of materials) {
        material.map?.dispose();
        material.dispose();
      }
    });
  }
  // The instanced street is only a loading and error fallback on every device.
  const streetReady = viewerLoader.then(async loader => {
    if (disposed) return;
    const model = await models.load(loader, "avenue");
    if (disposed) return releaseMarket(model.scene);
    const source = model.cameras[0];
    if (!source || model.animations.length < 2) {
      releaseMarket(model.scene);
      throw new Error("Missing Blender camera or train action");
    }
    const mixer = new THREE.AnimationMixer(model.scene);
    for (const clip of model.animations) mixer.clipAction(clip).play();
    const start = Math.min(...model.animations.flatMap(clip => clip.tracks.map(track => track.times[0])));
    const duration = Math.min(...model.animations.map(clip => clip.duration)) - start;
    market = model.scene;
    removeBakedGates(market);
    // Merge the static lanes by material and freeze their local matrices.
    // The train and camera nodes stay live for the mixer, as before.
    const animated = animatedNodes(market, model.animations);
    mergeStaticByMaterial(market, animated);
    textureStreet(market, surface);
    lighting.bake(market, animated);
    freezeStatic(market, animated);
    if (mobile) cullMarket = staticDrawRanges(market, animated);
    flight = { mixer, camera: source, start, duration };
    culledJourney = NaN;
    scene.add(market);
    releaseFallback();
    await warmShaders(market);
  }).catch(error => {
    if (!disposed) {
      onModelError("avenue");
      console.warn("Using the fallback street", error);
    }
  });
  return {
    assetsReady: Promise.all([runnerReady, towerReady, streetReady, district.treesReady]),
    updateSize,
    setActive(active:boolean) {
      renderer.setAnimationLoop(active ? draw : null);
    },
    move(value: number, ascent = 0, runProgress = value) {
      journey = runProgress;
      rise = ascent;
      if (Math.abs(value - progress) < 1e-6) return;
      progress = value;
    },
    setNight(value: number) {
      const clamped = Math.max(0, Math.min(1, value));
      if (Math.abs(clamped - night) < 1e-4) return;
      night = clamped;
      key.intensity = 1.55 - night * .9;
      fill.intensity = 1.22 - night * .47;
      key.color.lerpColors(sun, moon, night);
      embers.material.color.lerpColors(emberDay, emberNight, night);
      glow.opacity = .32 + night * .52;
      shades.material.color.setScalar(.8 + night * .55);
      glow.color.lerpColors(glowDay, glowNight, night);
    },
    dispose() {
      disposed = true;
      lighting.dispose();
      district.dispose();
      runner?.dispose();
      reveal?.dispose();
      if (tower) releaseMarket(tower);
      if (market) {
        flight?.mixer.stopAllAction();
        flight?.mixer.uncacheRoot(market);
        releaseMarket(market);
      }
      renderer.setAnimationLoop(null);
      extensions.dispose();
      extensions.geometry.dispose();
      extensions.material.dispose();
      releaseFallback();
      planting.dispose();
      planting.geometry.dispose();
      planting.material.dispose();
      fittings.dispose();
      fittings.geometry.dispose();
      fittings.material.dispose();
      gates.dispose();
      gates.geometry.dispose();
      gates.material.dispose();
      panel.dispose();
      for (const batch of storefronts) batch.dispose();
      for (const material of panels) {
        material.map?.dispose();
        material.dispose();
      }
      cables.dispose();
      cables.geometry.dispose();
      cables.material.dispose();
      shades.dispose();
      shades.geometry.dispose();
      shades.material.dispose();
      lamps.dispose();
      glow.dispose();
      map.dispose();
      dust.dispose();
      embers.material.dispose();
      renderer.dispose();
    },
  };
}
