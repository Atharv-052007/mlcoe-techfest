const TAU = 2 * Math.PI;
const RING_STEPS = 96;
const RING_COS = new Float64Array(RING_STEPS + 1);
const RING_SIN = new Float64Array(RING_STEPS + 1);
const RING_SIN5 = new Float64Array(RING_STEPS + 1);
const RING_COS5 = new Float64Array(RING_STEPS + 1);
const RING_COS9 = new Float64Array(RING_STEPS + 1);
const RING_SIN9 = new Float64Array(RING_STEPS + 1);
const RING_SIN31 = new Float64Array(RING_STEPS + 1);
const RING_COS31 = new Float64Array(RING_STEPS + 1);
for (let j = 0; j <= RING_STEPS; j++) {
  const a = (TAU * j) / RING_STEPS;
  RING_COS[j] = Math.cos(a);
  RING_SIN[j] = Math.sin(a);
  RING_SIN5[j] = Math.sin(a * 5);
  RING_COS5[j] = Math.cos(a * 5);
  RING_COS9[j] = Math.cos(a * 9);
  RING_SIN9[j] = Math.sin(a * 9);
  RING_SIN31[j] = Math.sin(a * 31);
  RING_COS31[j] = Math.cos(a * 31);
}

const STREAK_COUNT = 120;
const STREAK_COS = new Float64Array(STREAK_COUNT);
const STREAK_SIN = new Float64Array(STREAK_COUNT);
const STREAK_COS2 = new Float64Array(STREAK_COUNT);
const STREAK_SIN2 = new Float64Array(STREAK_COUNT);
for (let i = 0; i < STREAK_COUNT; i++) {
  const a = i * 2.4;
  STREAK_COS[i] = Math.cos(a);
  STREAK_SIN[i] = Math.sin(a);
  STREAK_COS2[i] = Math.cos(a + 0.03);
  STREAK_SIN2[i] = Math.sin(a + 0.03);
}

const STREAK_COLORS = ["#ecd6ffad", "#68bdff99", "#68bdff99"] as const;
const STREAK_WIDTHS = [0.6, 1.6, 2.6] as const;

function smooth(n: number) {
  const x = Math.min(1, Math.max(0, n));
  return x * x * (3 - 2 * x);
}

/** A scroll-driven plasma vortex. Render only while the transition is in view. */
export function energy(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  const portrait = canvas.parentElement?.querySelector(".heroPortrait");
  if (!ctx || !portrait) return;
  let palmX = 0,
    palmY = 0,
    imageScale = 0,
    diag = 0;
  let frame = 0;
  let progress = 0;
  let isIntersecting = false;
  let dirty = false;
  let disposed = false;

  function canRender() {
    return !disposed && isIntersecting && !document.hidden;
  }

  function needsFrame() {
    return (progress > 0 && progress < 1) || dirty;
  }

  function syncLoop() {
    if (canRender() && needsFrame()) {
      if (!frame) frame = requestAnimationFrame(draw);
    } else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  const resize = new ResizeObserver(() => {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(1.25, devicePixelRatio, Math.sqrt(1600000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    diag = Math.hypot(canvas.width, canvas.height);
    dirty = false;
    // Match the centered, contained 828 × 1357 portrait, including letterboxing.
    const box = portrait.getBoundingClientRect();
    const view = canvas.getBoundingClientRect();
    if (!view.width || !view.height) return;
    const scale = Math.min(box.width / 828, box.height / 1357);
    palmX =
      ((box.left - view.left + box.width / 2 + (267 - 828 / 2) * scale) * canvas.width) /
      view.width;
    palmY =
      ((box.top - view.top + box.height / 2 + (378 - 1357 / 2) * scale) * canvas.height) /
      view.height;
    imageScale = scale * ratio;
    syncLoop();
  });
  resize.observe(canvas);
  resize.observe(portrait);

  function draw(time: number) {
    frame = 0;
    if (!ctx || !canRender()) return;
    const w = canvas.width,
      h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    dirty = false;
    if (progress <= 0 || progress >= 1 || !w || !h) return;
    const t = time / 1000;
    const size = Math.min(w, h);
    const charge = smooth(progress / 0.22);
    const travel = smooth((progress - 0.22) / 0.38);
    const burst = smooth((progress - 0.69) / 0.31);
    const cx = palmX + (w / 2 - palmX) * travel;
    const cy = palmY + (h / 2 - palmY) * travel + size * 0.09 * Math.sin(travel * Math.PI);
    const core = imageScale * (15 + 27 * charge);
    const radius =
      core * (1 - travel) + size * (0.025 + smooth(progress / 0.69) * 0.155 + burst * 0.92) * travel;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, progress * 22, (1 - progress) * 6);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.8);
    glow.addColorStop(0, "#e9ffff");
    glow.addColorStop(0.23, "#5acbff");
    glow.addColorStop(0.48, "#4246bbaa");
    glow.addColorStop(0.7, "#7734bf55");
    glow.addColorStop(1, "#23116b00");
    ctx.fillStyle = glow;
    ctx.fillRect(-cx, -cy, w, h);

    // Curved filaments tighten around the core, then unfurl into the shockwave.
    if (burst < 1) {
      ctx.save();
      ctx.globalAlpha *= 1 - burst;
      const reach = radius * 4 * (1 - travel) + diag * travel;
      const ribbonWidth = Math.min(size, radius * 9);
      for (let i = 0; i < 6; i++) {
        ctx.rotate(TAU / 6);
        const phase = t * 1.9 + i * 1.43 + travel * 4;
        const span = reach * (0.25 + 0.16 * Math.cos(phase));
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(radius, -radius * 2, span * 0.65, radius * Math.sin(phase) * 3, span, 0);
        const ribbon = ctx.createLinearGradient(0, 0, span, 0);
        ribbon.addColorStop(0, "#f2ffff");
        ribbon.addColorStop(0.45, i % 2 ? "#9b71ffba" : "#4ebcffce");
        ribbon.addColorStop(1, "#649bff00");
        ctx.strokeStyle = ribbon;
        ctx.lineWidth = ribbonWidth * (i % 2 ? 0.004 : 0.008);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const phase = (progress * 3 + i / 3) % 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * (1 + phase * 2.5), radius * (1 + phase * 0.9), t * 0.3 + i, 0, TAU);
      ctx.strokeStyle = "rgba(163,223,255," + 0.8 * (1 - phase) + ")";
      ctx.stroke();
    }

    const streakAlpha = smooth((progress - 0.16) / 0.18);
    if (streakAlpha > 0) {
      ctx.save();
      ctx.globalAlpha *= streakAlpha;
      const halfDiag = diag * 0.55;
      const phaseOffset = t * 0.48 + progress * 1.7;
      const pAngle = progress * 0.6;
      const cosP = Math.cos(pAngle);
      const sinP = Math.sin(pAngle);
      for (let group = 0; group < 3; group++) {
        ctx.beginPath();
        ctx.strokeStyle = STREAK_COLORS[group];
        ctx.lineWidth = STREAK_WIDTHS[group];
        for (let i = group; i < STREAK_COUNT; i += 3) {
          const phase = (i * 0.32719 + phaseOffset) % 1;
          const d = radius + (1 - phase) * halfDiag;
          const dEnd = d + (0.08 + 0.18 * phase) * size;
          const cs = STREAK_COS[i];
          const sn = STREAK_SIN[i];
          const cs2 = STREAK_COS2[i];
          const sn2 = STREAK_SIN2[i];
          ctx.moveTo((cs * cosP - sn * sinP) * d, (sn * cosP + cs * sinP) * d);
          ctx.lineTo((cs2 * cosP - sn2 * sinP) * dEnd, (sn2 * cosP + cs2 * sinP) * dEnd);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    const t3 = t * 3;
    const t4 = t * 4;
    const t5 = t * 5;
    for (let i = 0; i < 9; i++) {
      const p5 = t3 + i;
      const c5 = Math.cos(p5) * 0.08;
      const s5 = Math.sin(p5) * 0.08;
      const p9 = i - t4;
      const c9 = Math.cos(p9) * 0.06;
      const s9 = Math.sin(p9) * 0.06;
      const p31 = i + t5;
      const c31 = Math.cos(p31) * 0.034;
      const s31 = Math.sin(p31) * 0.034;
      const base = 0.85 + i * 0.045;
      ctx.beginPath();
      for (let j = 0; j <= RING_STEPS; j++) {
        const r =
          radius *
          (base +
            RING_SIN5[j] * c5 +
            RING_COS5[j] * s5 +
            RING_COS9[j] * c9 -
            RING_SIN9[j] * s9 +
            RING_SIN31[j] * c31 +
            RING_COS31[j] * s31);
        const x = r * RING_COS[j];
        const y = r * RING_SIN[j];
        if (j === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.lineWidth = Math.min(radius * 0.09, i % 3 === 0 ? 2.5 : 1);
      ctx.strokeStyle = i % 2 ? "#8deaffcc" : "#b283ffbb";
      ctx.stroke();
    }
    ctx.restore();
    dirty = true;
    if (canRender()) frame = requestAnimationFrame(draw);
  }

  const observer = new IntersectionObserver(([entry]) => {
    isIntersecting = entry.isIntersecting;
    syncLoop();
  });
  observer.observe(canvas);

  const onVisibilityChange = () => syncLoop();
  document.addEventListener("visibilitychange", onVisibilityChange);

  return {
    set(value: number) {
      progress = value;
      syncLoop();
    },
    dispose() {
      disposed = true;
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
