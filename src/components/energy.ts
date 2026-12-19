const TAU = 2 * Math.PI;
const RING_STEPS = 64;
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

const STREAK_COUNT = 84;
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

const SPARK_COUNT = 36;
const SPARK_COS = new Float64Array(SPARK_COUNT);
const SPARK_SIN = new Float64Array(SPARK_COUNT);
const SPARK_RADIUS = new Float64Array(SPARK_COUNT);
const SPARK_SPEED = new Float64Array(SPARK_COUNT);
const SPARK_LEN = new Float64Array(SPARK_COUNT);
for (let i = 0; i < SPARK_COUNT; i++) {
  const jAngle = (i * 0.61803398875) % 1;
  const jRadius = (i * 0.75487766625 + 0.23) % 1;
  const jSpeed = (i * 0.56984029099 + 0.41) % 1;
  const jLen = (i * 0.41421356237 + 0.67) % 1;
  const a = (TAU * i) / SPARK_COUNT + (jAngle - 0.5) * (TAU / SPARK_COUNT) * 0.72;
  SPARK_COS[i] = Math.cos(a);
  SPARK_SIN[i] = Math.sin(a);
  SPARK_RADIUS[i] = 0.09 + jRadius * 0.14;
  SPARK_SPEED[i] = 0.42 + jSpeed * 0.83;
  SPARK_LEN[i] = 0.045 + jLen * 0.105;
}
const SPARK_COLORS = ["#ffdf72", "#8beeff"] as const;
const SPARK_ALPHAS = [0.94, 0.88] as const;
const SPARK_WIDTH_FACTORS = [0.0034, 0.0027] as const;
const SPARK_MIN_WIDTHS = [1.5, 1.25] as const;

const WARM_STEPS = 32;
const GLOW_STOP_MID: string[] = new Array(WARM_STEPS + 1);
const GLOW_STOP_OUTER: string[] = new Array(WARM_STEPS + 1);
for (let k = 0; k <= WARM_STEPS; k++) {
  const s = k / WARM_STEPS;
  const arc = Math.sin(s * Math.PI);
  const mr = Math.round(66 + (98 - 66) * s);
  const mg = Math.round(70 + (174 - 70) * s);
  const mb = Math.round(187 + (228 - 187) * s);
  const ma = +(0.667 + (0.54 - 0.667) * s).toFixed(3);
  GLOW_STOP_MID[k] = `rgba(${mr},${mg},${mb},${ma})`;
  const or = Math.min(255, Math.round(119 + (246 - 119) * s + 34 * arc));
  const og = Math.min(255, Math.round(52 + (189 - 52) * s + 8 * arc));
  const ob = Math.max(0, Math.round(191 + (51 - 191) * s - 28 * arc));
  const oa = +(0.333 + (0.38 - 0.333) * s + 0.03 * arc).toFixed(3);
  GLOW_STOP_OUTER[k] = `rgba(${or},${og},${ob},${oa})`;
}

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
  let lastProgressChangeTime = 0;
  let skipIdleFrame = false;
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
    const ratio = Math.min(1, devicePixelRatio, Math.sqrt(900000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    diag = Math.hypot(canvas.width, canvas.height);
    dirty = false;
    lastProgressChangeTime = performance.now();
    skipIdleFrame = false;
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
    if (progress > 0 && progress < 1 && w && h && time - lastProgressChangeTime > 180) {
      skipIdleFrame = !skipIdleFrame;
      if (skipIdleFrame) {
        frame = requestAnimationFrame(draw);
        return;
      }
    } else {
      skipIdleFrame = false;
    }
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
    const baseAlpha = Math.min(1, progress * 22, (1 - progress) * 6);
    ctx.globalAlpha = baseAlpha;
    const warmIdx = burst > 0.15 ? Math.round(smooth((burst - 0.15) / 0.55) * WARM_STEPS) : 0;
    const glowR = radius * 1.8;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
    glow.addColorStop(0, "#e9ffff");
    glow.addColorStop(0.23, "#5acbff");
    glow.addColorStop(0.48, GLOW_STOP_MID[warmIdx]);
    glow.addColorStop(0.7, GLOW_STOP_OUTER[warmIdx]);
    glow.addColorStop(1, warmIdx > 0 ? "#f6bd3300" : "#23116b00");
    ctx.fillStyle = glow;
    ctx.fillRect(-glowR, -glowR, glowR * 2, glowR * 2);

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
    for (let i = 0; i < 6; i++) {
      const p5 = t3 + i;
      const c5 = Math.cos(p5) * 0.08;
      const s5 = Math.sin(p5) * 0.08;
      const p9 = i - t4;
      const c9 = Math.cos(p9) * 0.06;
      const s9 = Math.sin(p9) * 0.06;
      const p31 = i + t5;
      const c31 = Math.cos(p31) * 0.034;
      const s31 = Math.sin(p31) * 0.034;
      const base = 0.85 + i * 0.068;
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

    // Detonation climax: golden-cyan shockwave ring + 36 batched radial plasma sparks.
    if (burst > 0) {
      const shockAlpha = smooth(burst / 0.36) * (1 - smooth((burst - 0.54) / 0.42));
      if (shockAlpha > 0.001) {
        const shockRadius = radius * (0.65 + burst * 1.15);
        const widthDecay = 1 - burst * 0.42;

        // Leading electric cyan halo
        ctx.beginPath();
        ctx.arc(0, 0, shockRadius * 1.014, 0, TAU);
        ctx.strokeStyle = "#69e8ff";
        ctx.lineWidth = Math.max(6, size * 0.038 * widthDecay);
        ctx.globalAlpha = baseAlpha * shockAlpha * 0.2;
        ctx.stroke();
        ctx.lineWidth = Math.max(2.5, size * 0.012 * widthDecay);
        ctx.globalAlpha = baseAlpha * shockAlpha * 0.46;
        ctx.stroke();

        // Blazing gold body + crisp white-gold core stroke
        ctx.beginPath();
        ctx.arc(0, 0, shockRadius, 0, TAU);
        ctx.strokeStyle = "#f6bd33";
        ctx.lineWidth = Math.max(3.5, size * 0.018 * widthDecay);
        ctx.globalAlpha = baseAlpha * shockAlpha * 0.62;
        ctx.stroke();
        ctx.strokeStyle = "#fff4c2";
        ctx.lineWidth = Math.max(1.5, size * 0.0048 * widthDecay);
        ctx.globalAlpha = baseAlpha * shockAlpha * 0.92;
        ctx.stroke();

        // Trailing inner golden resonance ring
        ctx.beginPath();
        ctx.arc(0, 0, shockRadius * 0.89, 0, TAU);
        ctx.strokeStyle = "#f6bd33";
        ctx.lineWidth = Math.max(1.2, size * 0.003 * widthDecay);
        ctx.globalAlpha = baseAlpha * shockAlpha * 0.3;
        ctx.stroke();
      }

      const sparkAlpha = smooth(burst / 0.18) * (1 - smooth((burst - 0.62) / 0.36));
      if (sparkAlpha > 0.001) {
        const sparkEase = burst * (2 - burst);
        const sparkReach = diag * 0.54;
        const lenScale = (0.32 + 0.92 * (1 - burst * 0.52)) * smooth(burst / 0.16);
        const sparkWidthScale = 1 - burst * 0.35;
        const tSpark = t * 10;
        ctx.lineCap = "round";
        for (let group = 0; group < 2; group++) {
          ctx.beginPath();
          ctx.strokeStyle = SPARK_COLORS[group];
          ctx.lineWidth = Math.max(
            SPARK_MIN_WIDTHS[group],
            size * SPARK_WIDTH_FACTORS[group] * sparkWidthScale
          );
          ctx.globalAlpha = baseAlpha * sparkAlpha * SPARK_ALPHAS[group];
          for (let i = group; i < SPARK_COUNT; i += 2) {
            const shimmer = Math.sin(tSpark + i * 1.9);
            const head =
              SPARK_RADIUS[i] * size +
              sparkEase * SPARK_SPEED[i] * sparkReach +
              size * 0.005 * shimmer;
            const tail = Math.max(0, head - SPARK_LEN[i] * size * lenScale * (1 + 0.14 * shimmer));
            const cs = SPARK_COS[i];
            const sn = SPARK_SIN[i];
            ctx.moveTo(cs * tail, sn * tail);
            ctx.lineTo(cs * head, sn * head);
          }
          ctx.stroke();
        }
      }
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
      if (value !== progress) {
        progress = value;
        lastProgressChangeTime = performance.now();
        skipIdleFrame = false;
      }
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
