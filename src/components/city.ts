import * as THREE from "three";

const RINGS = 18;
const SIDES = 6;
const LEVELS = 3;
// Exact per-cell block count: 2 lanterns x 2 blocks + 3 levels x 21 blocks = 67 -> 7,236 total.
const BLOCK_COUNT = RINGS * SIDES * (4 + LEVELS * 21);
const EMBER_FLOATS = 2250;
const DIAL_TICKS = 64;
const MAX_PIXELS = 3840 * 2160;

export function createCity(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
    stencil: false,
  });
  if (!gl) return;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
    stencil: false,
  });

  const fogDay = new THREE.Color(0x170d26);
  const fogNight = new THREE.Color(0x091629);
  const brassDay = new THREE.Color(0xffdf86);
  const brassNight = new THREE.Color(0x7ceeff);
  const emberDay = new THREE.Color(0xffdf72);
  const emberNight = new THREE.Color(0x69e8ff);
  const glowDay = new THREE.Color(0xffca66);
  const glowNight = new THREE.Color(0x76e8ff);
  const streakDay = new THREE.Color(0xffebb8);
  const streakNight = new THREE.Color(0x9cf3ff);

  const scene = new THREE.Scene();
  const sun = new THREE.Color(0xfff1d2);
  const moon = new THREE.Color(0xb5e5ff);
  const key = new THREE.DirectionalLight(sun, 2.65);
  key.position.set(-3, 4, 9);
  const fill = new THREE.HemisphereLight(0xe5ebff, 0xf4bacb, 1.65);
  scene.add(key, fill);
  const fog = new THREE.FogExp2(fogDay.getHex(), 0.033);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 85);
  const city = new THREE.InstancedMesh(
    new THREE.BoxGeometry(),
    new THREE.MeshLambertMaterial(),
    BLOCK_COUNT
  );
  const part = new THREE.Object3D();
  const group = new THREE.Object3D();
  const shade = new THREE.Color();
  const tmpVec = new THREE.Vector3();
  let count = 0;
  function block(x: number, y: number, z: number, w: number, h: number, d: number, color: number, tilt = 0) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.z = tilt;
    part.updateMatrix();
    city.setMatrixAt(count, part.matrix.premultiply(group.matrix));
    city.setColorAt(count++, shade.setHex(color));
  }
  const gold = [0xf6bd33, 0xf6bd33, 0xffda8a, 0x69edff, 0xf6bd33];
  const lanterns = new Float32Array(RINGS * SIDES * 2 * 3);
  let lanternOffset = 0;
  for (let ring = 0; ring < RINGS; ring++) {
    for (let side = 0; side < SIDES; side++) {
      const angle = (side * Math.PI) / 3 + ring * 0.21;
      const radius = 8.2 + Math.sin(ring * 7 + side) * 1.4;
      group.position.set(Math.sin(angle) * radius, -Math.cos(angle) * radius, -ring * 7.2);
      group.rotation.set(0, 0, angle);
      group.updateMatrix();
      const light = gold[(Math.floor(ring / 4) + (side % 2)) % 5];
      for (const x of [-1.6, 1.6]) {
        tmpVec.set(x, 2.05, 2.82).applyMatrix4(group.matrix);
        lanterns[lanternOffset++] = tmpVec.x;
        lanterns[lanternOffset++] = tmpVec.y;
        lanterns[lanternOffset++] = tmpVec.z;
        block(x, 1.52, 2.82, 0.045, 0.9, 0.045, 0xd6a640);
        block(x, 2.05, 2.82, 0.26, 0.46, 0.26, 0xffdf72);
      }
      for (let level = 0; level < LEVELS; level++) {
        const y = level * 1.82 - 2.8;
        const w = 6 - level * 0.72;
        block(0, y, 0, w, 1.8, 4, 0x291627);
        block(0, y, 2.04, w - 0.38, 1.22, 0.06, light);
        for (let j = -2; j <= 2; j++) block((j * (w - 0.38)) / 6, y, 2.12, 0.13, 1.38, 0.13, 0x341020);
        for (const s of [-1, 1]) {
          block(0, y + s * 0.33, 2.15, w, 0.06, 0.09, 0x521829);
          block(s * (w / 2 - 0.12), y, 2.16, 0.2, 1.82, 0.24, 0xb13223);
          block(s * (w / 2 + 0.42), y + 0.97, 0, 1.1, 0.19, 5.25, 0xa03631, s * 0.27);
        }
        block(0, y + 0.86, 0, w + 0.52, 0.18, 5.3, 0x110e22);
        for (const edge of [-1, 1]) {
          block(0, y + 0.975, edge * 2.58, w + 0.55, 0.045, 0.1, light);
          block(edge * w * 0.47, y + 0.975, 0, 0.075, 0.045, 5.1, 0xbd4240);
        }
        block(0, y + 0.78, 2.67, w + 0.66, 0.06, 0.08, 0xf6bd33);
        block(0, y - 0.8, 2.42, w + 0.3, 0.14, 1, 0x6e2031);
        block(0, y - 0.48, 2.86, w + 0.25, 0.065, 0.07, light);
      }
    }
  }
  city.count = count;
  city.instanceMatrix.needsUpdate = true;
  if (city.instanceColor) city.instanceColor.needsUpdate = true;
  city.computeBoundingSphere();
  city.matrixAutoUpdate = false;
  city.updateMatrix();
  scene.add(city);
  const sprite = document.createElement("canvas");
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
  const lamps = new THREE.BufferGeometry();
  lamps.setAttribute("position", new THREE.BufferAttribute(lanterns, 3));
  const glow = new THREE.PointsMaterial({
    color: glowDay.getHex(),
    size: 2.7,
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
      size: 0.095,
      map,
      depthWrite: false,
      transparent: true,
      blending: THREE.AdditiveBlending,
    })
  );
  scene.add(embers);
  // Two independently rotating bands of ticks and inset diamonds per gateway.
  const gates = new THREE.Group();
  gates.matrixAutoUpdate = false;
  gates.updateMatrix();
  const brass = new THREE.MeshBasicMaterial({ color: brassDay.getHex(), fog: false });
  const rim = new THREE.TorusGeometry(3.8, 0.018, 8, 160);
  const marker = new THREE.BoxGeometry();
  const dials = [-2, -45, -94].map((z) => {
    const dial = new THREE.Group();
    dial.position.z = z;
    gates.add(dial);
    const bands = [1, 0.87].map((scale, band) => {
      const wheel = new THREE.Group();
      wheel.scale.setScalar(scale);
      const rimMesh = new THREE.Mesh(rim, brass);
      rimMesh.matrixAutoUpdate = false;
      rimMesh.updateMatrix();
      wheel.add(rimMesh);
      const ticks = new THREE.InstancedMesh(marker, brass, DIAL_TICKS);
      for (let i = 0; i < DIAL_TICKS; i++) {
        const angle = (i * Math.PI) / 32;
        const major = i % 8 === 0;
        const radius = band ? 3.65 : 4.02;
        part.position.set(-Math.sin(angle) * radius, Math.cos(angle) * radius, 0);
        part.rotation.z = angle + (major ? Math.PI / 4 : 0);
        if (major) part.scale.setScalar(band ? 0.14 : 0.24);
        else part.scale.set(0.025, i % 2 ? 0.1 : 0.22, 0.025);
        part.updateMatrix();
        ticks.setMatrixAt(i, part.matrix);
      }
      ticks.instanceMatrix.needsUpdate = true;
      ticks.computeBoundingSphere();
      ticks.matrixAutoUpdate = false;
      ticks.updateMatrix();
      wheel.add(ticks);
      dial.add(wheel);
      return { wheel, ticks };
    });
    return { dial, bands };
  });
  scene.add(gates);
  const rays = new THREE.BufferGeometry();
  const lines = new Float32Array(128 * 6);
  for (let i = 0; i < 128; i++) {
    const a = i * 2.4,
      r = 1.6 + (i % 11) * 0.32,
      z = -(i % 23) * 0.78;
    const x = r * Math.cos(a),
      y = r * Math.sin(a);
    const offset = i * 6;
    lines[offset] = x;
    lines[offset + 1] = y;
    lines[offset + 2] = z;
    lines[offset + 3] = x;
    lines[offset + 4] = y;
    lines[offset + 5] = z - 0.5 - (i % 7) * 0.45;
  }
  rays.setAttribute("position", new THREE.BufferAttribute(lines, 3));
  const streaks = new THREE.LineSegments(
    rays,
    new THREE.LineBasicMaterial({
      color: streakDay.getHex(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  scene.add(streaks);
  let progress = 0;
  let night = 0;
  let lastFov = -1;
  let lastAspect = -1;
  const maxSide = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number;
  let scale = 1;
  let minScale = 1;
  let sampleStart = 0;
  let frames = 0;
  let fastWindows = 0;
  let pixelRatio = window.devicePixelRatio;
  function updateSize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    pixelRatio = window.devicePixelRatio;
    const nativeRatio = Math.min(
      pixelRatio, Math.sqrt(MAX_PIXELS / (width * height)), maxSide / Math.max(width, height)
    );
    // Preserve at least one pixel per CSS pixel on phones, and HD on larger screens.
    const floorRatio = Math.min(1, Math.sqrt((1280 * 720) / (width * height)));
    minScale = Math.min(1, Math.max(0.5, floorRatio / nativeRatio));
    scale = Math.max(scale, minScale);
    const ratio = scale * nativeRatio;
    renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false);
    camera.aspect = width / height;
    sampleStart = 0;
    fastWindows = 0;
  }
  updateSize();
  const resize = new ResizeObserver(updateSize);
  resize.observe(canvas);
  // Drop resolution under sustained load. Recover slowly to avoid repeated resizes.
  function adaptResolution(ms: number) {
    if (pixelRatio !== window.devicePixelRatio) updateSize();
    if (!sampleStart) {
      sampleStart = ms;
      frames = 0;
      return;
    }
    frames++;
    const elapsed = ms - sampleStart;
    if (elapsed < 1000) return;
    const fps = frames * 1000 / elapsed;
    sampleStart = ms;
    frames = 0;
    fastWindows = fps >= 56 ? fastWindows + 1 : 0;
    if (fps < 42 && scale > minScale) {
      scale = Math.max(minScale, scale * 0.8);
      updateSize();
    } else if (fastWindows >= 4 && scale < 1) {
      scale = Math.min(1, scale + 0.1);
      updateSize();
    }
  }
  function draw(ms: number) {
    adaptResolution(ms);
    const t = ms * 0.0005;
    const beat = progress * Math.PI * 2;
    const rush = Math.exp(-Math.pow((progress - 0.53) / 0.145, 2));
    const nextFov = (camera.aspect < 1 ? 88 : 72) + rush * 15;
    if (Math.abs(nextFov - lastFov) > 1e-4 || Math.abs(camera.aspect - lastAspect) > 1e-4) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
      lastFov = nextFov;
      lastAspect = camera.aspect;
    }
    camera.position.set(1.15 * Math.sin(beat), 0.6 * Math.sin(beat * 2), 7 - progress * 92);
    camera.lookAt(0, 0, camera.position.z - 14);
    camera.rotateZ(-progress * 3.7 + 0.16 * Math.sin(beat) + 0.025 * Math.sin(t) + rush * 0.46);
    for (const { dial, bands } of dials) {
      const distance = camera.position.z - dial.position.z;
      dial.visible = distance > 0 && distance < 24;
      if (!dial.visible) continue;
      dial.scale.setScalar(
        Math.min(1, camera.aspect * 1.65) * THREE.MathUtils.smoothstep(24 - distance, 0, 9)
      );
      bands[0].wheel.rotation.z = t * 0.32 + beat;
      bands[1].wheel.rotation.z = -t * 0.53 - beat * 1.5;
    }
    streaks.visible = rush > 0.025;
    if (streaks.visible) {
      streaks.position.z = camera.position.z;
      streaks.rotation.z = beat + t * 0.1;
      streaks.material.opacity = rush * 0.7;
    }
    embers.rotation.z = t * 0.14;
    embers.position.y = Math.sin(t);
    renderer.render(scene, camera);
  }
  let isIntersecting = false;
  let disposed = false;
  function syncLoop() {
    const active = !disposed && isIntersecting && !document.hidden;
    sampleStart = 0;
    fastWindows = 0;
    renderer.setAnimationLoop(active ? draw : null);
  }
  const observer = new IntersectionObserver(([entry]) => {
    isIntersecting = entry.isIntersecting;
    syncLoop();
  });
  observer.observe(canvas);
  const onVisibilityChange = () => syncLoop();
  document.addEventListener("visibilitychange", onVisibilityChange);
  return {
    move(value: number) {
      if (Math.abs(value - progress) < 1e-6) return;
      progress = value;
    },
    setNight(value: number) {
      const clamped = Math.max(0, Math.min(1, value));
      if (Math.abs(clamped - night) < 1e-4) return;
      night = clamped;
      key.color.lerpColors(sun, moon, night);
      fog.color.lerpColors(fogDay, fogNight, night);
      brass.color.lerpColors(brassDay, brassNight, night);
      embers.material.color.lerpColors(emberDay, emberNight, night);
      glow.color.lerpColors(glowDay, glowNight, night);
      streaks.material.color.lerpColors(streakDay, streakNight, night);
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      renderer.setAnimationLoop(null);
      city.dispose();
      city.geometry.dispose();
      city.material.dispose();
      for (const { bands } of dials) for (const { ticks } of bands) ticks.dispose();
      rim.dispose();
      marker.dispose();
      brass.dispose();
      rays.dispose();
      streaks.material.dispose();
      lamps.dispose();
      glow.dispose();
      map.dispose();
      dust.dispose();
      embers.material.dispose();
      renderer.dispose();
    },
  };
}
