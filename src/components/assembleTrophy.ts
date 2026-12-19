import gsap from "gsap";

const TINTS = ["#fffbe0", "#ffcf42", "#ffd98c"] as const;

type Particle = {
  x: number;
  y: number;
  angle: number;
  delay: number;
  distance: number;
};

// Sample the cup itself so the last frame lines up with the responsive SVG.
export function assembleTrophy(canvas: HTMLCanvasElement, trophy: SVGSVGElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let buckets: [Particle[], Particle[], Particle[]] | null = null;
  function ensureParticles() {
    if (buckets) return buckets;
    const grouped: [Particle[], Particle[], Particle[]] = [[], [], []];
    const paths = Array.from(trophy.querySelectorAll("path"), (path) =>
      new Path2D(path.getAttribute("d") ?? "")
    );
    let count = 0;
    for (let y = 27; y < 126; y += 3) {
      for (let x = 15; x < 146; x += 3) {
        if (!paths.some((path) => ctx!.isPointInPath(path, x, y))) continue;
        grouped[count % 3].push({
          x: x - 80,
          y: y - 70,
          angle: Math.atan2(y - 70, x - 80),
          delay: Math.random() * 0.28,
          distance: 100 + Math.random() * 280,
        });
        count++;
      }
    }
    buckets = grouped;
    return buckets;
  }

  const warmObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      warmObserver.disconnect();
      ensureParticles();
    },
    { rootMargin: "350px 0px" }
  );
  warmObserver.observe(trophy);

  const storm = { progress: 0 };
  let scale = 1;
  function draw() {
    if (!ctx) return;
    const p = storm.progress;
    const width = canvas.width,
      height = canvas.height;
    ctx.clearRect(0, 0, width, height);
    if (p >= 1 || p <= 0 || !width || !height) return;
    const cx = width / 2,
      cy = height / 2;
    ctx.globalAlpha = Math.min(1, p * 8, (1 - p) * 6);
    const particleBuckets = ensureParticles();
    for (let b = 0; b < 3; b++) {
      const bucket = particleBuckets[b];
      if (!bucket.length) continue;
      ctx.fillStyle = TINTS[b];
      for (let i = 0; i < bucket.length; i++) {
        const point = bucket[i];
        const remaining = Math.min(1, Math.max(0, (1 - p + point.delay - 0.28) / 0.72));
        const radius = point.distance * remaining * remaining;
        const angle = point.angle + remaining * 2.6;
        const size = scale * (3 - remaining * 1.6);
        const half = size * 0.5;
        ctx.fillRect(
          cx + scale * (point.x + Math.cos(angle) * radius) - half,
          cy + scale * (point.y + Math.sin(angle) * radius) - half,
          size,
          size
        );
      }
    }
  }
  const resize = new ResizeObserver(() => {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    scale = (trophy.clientWidth / 160) * (canvas.width / width);
    draw();
  });
  resize.observe(canvas);
  const tl = gsap
    .timeline({
      scrollTrigger: { trigger: trophy, start: "top 92%", toggleActions: "play none none reset" },
    })
    .to(storm, { progress: 1, duration: 1.45, ease: "none", onUpdate: draw })
    .from(trophy, { opacity: 0, scale: 0.94, duration: 0.42, ease: "back.out(2)" }, 1.04);
  return () => {
    warmObserver.disconnect();
    resize.disconnect();
    tl.kill();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
}
