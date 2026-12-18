import gsap from "gsap";

// Sample the cup itself so the last frame lines up with the responsive SVG.
export function assembleTrophy(canvas: HTMLCanvasElement, trophy: SVGSVGElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const paths = Array.from(trophy.querySelectorAll("path"), path =>
    new Path2D(path.getAttribute("d") ?? "")
  );
  const particles: {x:number; y:number; angle:number; delay:number; distance:number; tint:string}[] = [];
  for (let y = 27; y < 126; y += 3) {
    for (let x = 15; x < 146; x += 3) {
      if (!paths.some(path => ctx.isPointInPath(path, x, y))) continue;
      const angle = Math.atan2(y - 70, x - 80);
      particles.push({
        x: x - 80, y: y - 70, angle,
        delay: Math.random() * .28,
        distance: 100 + Math.random() * 280,
        tint: ["#fffbe0", "#ffcf42", "#ffd98c"][particles.length % 3],
      });
    }
  }
  const storm = { progress: 0 };
  let scale = 1;
  function draw() {
    if (!ctx) return;
    const p = storm.progress;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (p >= 1 || p <= 0) return;
    const cx = canvas.width / 2, cy = canvas.height / 2;
    ctx.globalAlpha = Math.min(1, p * 8, (1-p) * 6);
    for (const point of particles) {
      const remaining = Math.min(1, Math.max(0, (1 - p + point.delay - .28) / .72));
      const radius = point.distance * remaining ** 2;
      const angle = point.angle + remaining * 2.6;
      const size = scale * (3 - remaining * 1.6);
      ctx.fillStyle = point.tint;
      ctx.fillRect(cx + scale * (point.x + Math.cos(angle) * radius) - size / 2,
        cy + scale * (point.y + Math.sin(angle) * radius) - size / 2, size, size);
    }
  }
  const resize = new ResizeObserver(() => {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    scale = trophy.clientWidth / 160;
    draw();
  });
  resize.observe(canvas);
  gsap.timeline({
    scrollTrigger: { trigger: trophy, start: "top 92%", toggleActions: "play none none reset" }
  })
    .to(storm, { progress: 1, duration: 1.45, ease: "none", onUpdate: draw })
    .from(trophy, { opacity: 0, scale: .94, duration: .42, ease: "back.out(2)" }, 1.04);
  return () => {
    resize.disconnect();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
}
