import * as THREE from "three";
import { streetFrame } from "./streetRoute";
import { context2d, textureCanvas } from "./textureCanvas";

// Top-down atlas: 8 texels per metre, x = [-24, 40], z = [12, -116].
// Bake the fixed shop and lantern positions once, not a light per bulb.
function bakeSpill(lanterns: number[]) {
  const canvas = textureCanvas();
  canvas.width = 512;
  canvas.height = 1024;
  const pen = context2d(canvas);
  pen.fillStyle = "black";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.globalCompositeOperation = "lighter";
  pen.setTransform(8, 0, 0, -8, 192, 96);
  function pool(x: number, z: number, radius: number, color: string) {
    const light = pen.createRadialGradient(x, z, 0, x, z, radius);
    light.addColorStop(0, color);
    light.addColorStop(.42, color + "72");
    light.addColorStop(1, color + "00");
    pen.fillStyle = light;
    pen.fillRect(x-radius, z-radius, 2*radius, 2*radius);
  }
  const frame = new THREE.Matrix4(), p = new THREE.Vector3();
  const windows = ["#ff7535", "#ffb365", "#fc4167", "#279cff"];
  for (let row = 0; row < 18; row++) {
    if (row === 6 || row === 7) continue;
    streetFrame(row * 7 - 1, frame);
    for (const side of [-1, 1]) {
      p.set(side * 4.65, 0, 0).applyMatrix4(frame);
      pool(p.x, p.z, 6.4, windows[(row * 3 + (side === 1 ? 2 : 0)) % 4]);
    }
  }
  for (let i = 0; i < lanterns.length; i += 3) pool(lanterns[i], lanterns[i+2], 2.1, "#63300b");
  const map = new THREE.CanvasTexture(canvas);
  map.flipY = false;
  return map;
}

// A single repeating grain map breaks up the specular wash at grazing angles.
function asphaltGrain() {
  const pixels = new Uint8Array(256 * 256);
  let seed = 137;
  for (let i = 0; i < pixels.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    pixels[i] = seed >>> 24;
  }
  const map = new THREE.DataTexture(pixels, 256, 256, THREE.RedFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// Extend the built-in lit shader before output conversion and fog. Keep the
// sign atlas, additive combat effects, sky and finale on their original paths.
const grade = /* glsl */ `
  float luma = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
  vec3 shadows = mix(vec3(0.94, 0.99, 1.18), vec3(0.89, 1.02, 1.25), uNight);
  outgoingLight *= mix(shadows, vec3(1.06, 1.01, 0.96), smoothstep(0.02, 0.38, luma));
  // Soft shoulder keeps the colour of luminous windows instead of clipping to white.
  vec3 hot = max(outgoingLight - 0.64, 0.0);
  outgoingLight = min(outgoingLight, 0.64) + 0.36 * hot / (0.36 + hot);
`;

const spill = /* glsl */ `
  vec2 uvStreet = (vec2(vStreet.x, -vStreet.z) + vec2(24.0, 12.0)) / vec2(64.0, 128.0);
  vec3 bounce = texture2D(uSpill, uvStreet).rgb;
  float falloff = 1.0 - smoothstep(0.15, 4.2, vStreet.y);
  outgoingLight += bounce * (diffuseColor.rgb + 0.035) * falloff * mix(0.36, 1.12, uNight);
`;

const asphalt = /* glsl */ `
  float grit = texture2D(uGrain, vStreet.xz * 0.16).r - 0.5;
  float streaks = texture2D(uGrain, vStreet.xz * vec2(0.035, 0.115)).r;
  float sheen = pow2(1.0 - saturate(dot(normal, normalize(vViewPosition))));
  outgoingLight *= 1.0 + 0.28 * grit;
  outgoingLight += bounce * sheen * (0.13 + uNight * 0.39) * mix(0.25, pow2(streaks), 0.65);
`;

const edge = /* glsl */ `
  float grazing = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
  float rim = smoothstep(0.36, 0.94, grazing) * smoothstep(-0.55, 0.65, normal.y - normal.x * 0.65);
  outgoingLight += rim * mix(vec3(1.0, 0.50, 0.14), vec3(0.19, 0.66, 1.0), uNight) * 0.82;
`;

export function streetLighting(renderer: THREE.WebGLRenderer, scene: THREE.Scene, mobile: boolean, lanterns: number[]) {
  const night = { value: 0 };
  const map = bakeSpill(lanterns);
  const grain = asphaltGrain();
  const sunlight = new THREE.DirectionalLight(0xffcc87, 3.45);
  const sunset = sunlight.color.clone(), moon = new THREE.Color(0x8bcaff);
  sunlight.target.position.set(5, 5, -48);
  sunlight.position.set(-29, 90, -91);
  scene.add(sunlight, sunlight.target);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  sunlight.castShadow = true;
  const shadow = sunlight.shadow;
  // Only a change in static geometry needs a new depth pass. Light colour
  // and strength can change freely because the projection stays fixed.
  shadow.autoUpdate = false;
  shadow.needsUpdate = true;
  const size = mobile ? 512 : 1024;
  shadow.mapSize.set(size, size * 2);
  shadow.camera.up.set(0, 0, -1);
  Object.assign(shadow.camera, { left: -32, right: 32, bottom: -64, top: 64, near: 1, far: 185 });
  shadow.normalBias = .055;
  shadow.bias = -.00018;
  shadow.radius = 1.6;
  shadow.intensity = .89;

  function shade(mesh: THREE.Mesh, runner = false) {
    const material = mesh.material;
    if (!(material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshLambertMaterial)) return;
    mesh.receiveShadow = true;
    const windowLight = !runner && material instanceof THREE.MeshStandardMaterial && material.emissive.getHex() !== 0;
    const road = material.name === "323048";
    const variant = runner ? "runner" : windowLight ? "window" : road ? "asphalt" : "street";
    material.customProgramCacheKey = () => variant;
    material.onBeforeCompile = shader => {
      shader.uniforms.uNight = night;
      shader.uniforms.uSpill = { value: map };
      if (road) shader.uniforms.uGrain = { value: grain };
      shader.vertexShader = `varying vec3 vStreet;\n` + shader.vertexShader.replace(
        "#include <worldpos_vertex>", `#include <worldpos_vertex>
        #ifdef USE_SHADOWMAP
          vStreet = worldPosition.xyz;
        #else
          vStreet = cameraPosition + (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;
        #endif`);
      shader.fragmentShader = `uniform float uNight;
        uniform sampler2D uSpill;
        ${road ? "uniform sampler2D uGrain;" : ""}
        varying vec3 vStreet;\n` + shader.fragmentShader.replace("#include <opaque_fragment>", `
        ${windowLight ? `outgoingLight *= mix(0.68, 1.12, uNight) * (0.84 + 0.16 * cos(vStreet.y * 2.167 - 3.36));` : spill}
        ${runner ? edge : road ? asphalt : ""}
        ${grade}
        #include <opaque_fragment>`);
    };
  }
  return {
    shade,
    shadow,
    bake(root: THREE.Group, animated: Set<THREE.Object3D>) {
      root.traverse(mesh => {
        if (!(mesh instanceof THREE.Mesh)) return;
        shade(mesh);
        // Never freeze the moving train into the street's static shadow map.
        for (let node: THREE.Object3D | null = mesh; node; node = node.parent) {
          if (animated.has(node)) return;
        }
        mesh.castShadow = true;
      });
      shadow.needsUpdate = true;
    },
    update(phase: number, rise: number) {
      night.value = phase;
      sunlight.color.lerpColors(sunset, moon, phase);
      sunlight.intensity = (3.45 - 1.88 * phase) * (1 - rise);
    },
    dispose() {
      map.dispose();
      grain.dispose();
      sunlight.dispose();
    },
  };
}
