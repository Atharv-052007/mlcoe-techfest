import * as THREE from "three";

const wide = [[.13,.21],[.46,.16],[.91,.37],[.86,.78],[.38,.87]];
const narrow = [[.13,.18],[.83,.16],[.9,.43],[.72,.55],[.15,.48]];

function flatBlades(canvas: HTMLCanvasElement) {
  const layer = document.createElement("div");
  layer.className = "flatBlades";
  layer.setAttribute("aria-hidden", "true");
  const stars = wide.map((_, i) => {
    const star = document.createElement("i");
    star.style.animationDuration = (3 + i * .65) + "s";
    layer.append(star);
    return star;
  });
  canvas.after(layer);
  const resize = new ResizeObserver(() => {
    const anchors = canvas.clientWidth < canvas.clientHeight * 1.05 ? narrow : wide;
    anchors.forEach(([x,y],i) => {
      stars[i].style.left = x * 100 + "%";
      stars[i].style.top = y * 100 + "%";
    });
  });
  resize.observe(canvas);
  return () => { resize.disconnect(); layer.remove(); };
}

export function launchBlades(canvas: HTMLCanvasElement, motion: { progress: number }) {
  const useAA = devicePixelRatio < 1.5;
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: useAA,
    powerPreference: "high-performance",
    stencil: false,
  });
  if (!context) return flatBlades(canvas);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: useAA,
    powerPreference: "high-performance",
    stencil: false,
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 25);
  camera.position.z = 6;
  const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const halfHeights = [0, 1, 2, 3, 4].map((i) => (6 + i * 0.5) * tanHalfFov);
  const bladeSizeFactors = [0, 1, 2, 3, 4].map((i) => 1 + 0.12 * (i % 3));
  const shape = new THREE.Shape();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    if (!i) shape.moveTo(1, 0);
    shape.lineTo(0.27 * Math.cos(a + 0.55), 0.27 * Math.sin(a + 0.55));
    shape.lineTo(Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2));
  }
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.11, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelThickness: 0.03,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  const steel = new THREE.MeshPhongMaterial({ color: 0x847e9c, specular: 0xffffff, shininess: 15 });
  const edge = new THREE.MeshPhongMaterial({ color: 0xf6bd33, emissive: 0xd6a640 });
  const blades = Array.from({ length: 5 }, () => {
    const mesh = new THREE.Mesh(geo, [steel, edge]);
    scene.add(mesh);
    return mesh;
  });
  const light = new THREE.DirectionalLight(0xffebce, 4);
  light.position.set(3, 5, 4);
  light.matrixAutoUpdate = false;
  light.updateMatrix();
  const ambient = new THREE.AmbientLight(0xe2cfff, 1.2);
  ambient.matrixAutoUpdate = false;
  ambient.updateMatrix();
  scene.add(light, ambient);

  let isIntersecting = false;
  let pausedByProgress = false;
  let scrollListening = false;
  let pointerListening = false;
  let pointer = 0;
  let wakeRaf = 0;
  let wakeChecks = 0;
  let cleared = false;
  let disposed = false;

  const steer = (e: PointerEvent) => {
    pointer = e.clientX / (innerWidth || 1) - 0.5;
  };

  function setPointerSteering(active: boolean) {
    if (active === pointerListening) return;
    pointerListening = active;
    if (active) {
      window.addEventListener("pointermove", steer, { passive: true });
    } else {
      window.removeEventListener("pointermove", steer);
    }
  }

  function cancelWake() {
    if (wakeRaf) {
      cancelAnimationFrame(wakeRaf);
      wakeRaf = 0;
    }
    wakeChecks = 0;
  }

  function checkWake() {
    wakeRaf = 0;
    if (disposed || !isIntersecting || document.hidden) {
      wakeChecks = 0;
      return;
    }
    if (motion.progress < 0.9) {
      pausedByProgress = false;
      syncLoop();
      return;
    }
    if (--wakeChecks > 0) {
      wakeRaf = requestAnimationFrame(checkWake);
    }
  }

  function scheduleWake() {
    if (disposed || !isIntersecting || document.hidden) return;
    if (motion.progress < 0.9) {
      pausedByProgress = false;
      syncLoop();
      return;
    }
    // GSAP ScrollTrigger updates motion.progress on the next animation frame.
    wakeChecks = 2;
    if (!wakeRaf) {
      wakeRaf = requestAnimationFrame(checkWake);
    }
  }

  const onScrollWake = () => scheduleWake();

  function setScrollWake(active: boolean) {
    if (active === scrollListening) return;
    scrollListening = active;
    if (active) {
      window.addEventListener("scroll", onScrollWake, { passive: true });
    } else {
      window.removeEventListener("scroll", onScrollWake);
      cancelWake();
    }
  }

  function syncLoop() {
    if (disposed || !isIntersecting || document.hidden) {
      renderer.setAnimationLoop(null);
      setPointerSteering(false);
      setScrollWake(false);
      return;
    }
    if (pausedByProgress && motion.progress < 0.9) {
      pausedByProgress = false;
    }
    if (pausedByProgress) {
      renderer.setAnimationLoop(null);
      setPointerSteering(false);
      setScrollWake(true);
    } else {
      setScrollWake(false);
      setPointerSteering(true);
      renderer.setAnimationLoop(draw);
    }
  }

  const resize = new ResizeObserver(() => {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const ratio = Math.min(devicePixelRatio, 1.25, Math.sqrt(1200000 / (width * height)));
    renderer.setPixelRatio(1);
    renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false);
    if (pausedByProgress && isIntersecting && !document.hidden) scheduleWake();
  });
  resize.observe(canvas);

  function draw(ms: number) {
    const t = ms / 1000,
      p = motion.progress;
    if (p >= 0.9) {
      if (!cleared) {
        renderer.clear();
        cleared = true;
      }
      pausedByProgress = true;
      syncLoop();
      return;
    }
    cleared = false;
    const mobile = camera.aspect < 1.05;
    const anchors = mobile ? narrow : wide;
    const angle = p * 2.5 + pointer * 0.07;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const scaleBase = mobile ? 0.072 : 0.103;
    const radiusScale = 1 - p * 0.86;
    const rotY = 0.45 + pointer * 0.6;
    const zBase = p * 12;
    const rotZBase = p * 9;
    for (let i = 0; i < blades.length; i++) {
      const mesh = blades[i];
      const [x, y] = anchors[i];
      const halfHeight = halfHeights[i];
      const dx = (2 * x - 1) * camera.aspect,
        dy = 1 - 2 * y;
      const radius = halfHeight * radiusScale;
      const phase = t + i;
      mesh.position.set(
        (dx * cosA - dy * sinA) * radius,
        (dy * cosA + dx * sinA) * radius + 0.055 * Math.sin(phase),
        zBase - i * 0.5
      );
      mesh.rotation.set(0.45 * Math.cos(phase), rotY, t * (1 + i * 0.23) + rotZBase);
      mesh.scale.setScalar(halfHeight * scaleBase * bladeSizeFactors[i]);
    }
    renderer.render(scene, camera);
  }

  const visible = new IntersectionObserver(([entry]) => {
    isIntersecting = entry.isIntersecting;
    syncLoop();
    if (pausedByProgress && isIntersecting && !document.hidden) scheduleWake();
  });
  visible.observe(canvas);

  const onVisibilityChange = () => {
    syncLoop();
    if (pausedByProgress && isIntersecting && !document.hidden) scheduleWake();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    disposed = true;
    visible.disconnect();
    resize.disconnect();
    document.removeEventListener("visibilitychange", onVisibilityChange);
    setPointerSteering(false);
    setScrollWake(false);
    renderer.setAnimationLoop(null);
    geo.dispose();
    steel.dispose();
    edge.dispose();
    renderer.dispose();
  };
}
