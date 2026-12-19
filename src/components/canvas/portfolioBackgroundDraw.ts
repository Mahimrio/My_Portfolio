export interface CloudPoint {
  x: number;
  y: number;
  z: number;
  k: number;
  phase: number;
}

export interface StarPoint {
  x0: number;
  y0: number;
  z: number;
  phase: number;
}

export interface PointerState {
  x: number;
  y: number;
  tx: number;
  ty: number;
  energy: number;
  active: boolean;
}

export interface RippleWave {
  x: number;
  y: number;
  start: number;
}

export interface WaveSampleBuffer {
  xs: Float32Array;
  ys: Float32Array;
  capacity: number;
}

export interface BgSceneState {
  w: number;
  h: number;
  clock: number;
  scrollY: number;
  cloud: CloudPoint[];
  stars: StarPoint[];
  pointer: PointerState;
  waves: RippleWave[];
  buffer: WaveSampleBuffer;
}

export interface CachedGradients {
  isLight: boolean;
  w: number;
  h: number;
  wave: CanvasGradient;
  glowRight: CanvasGradient;
  glowLeft: CanvasGradient;
}

const TAU = Math.PI * 2;
const CLOUD_TOTAL = 1800;
const RIPPLE_DURATION_MS = 1350;

export const createCloudPoints = (): CloudPoint[] =>
  Array.from({ length: CLOUD_TOTAL }, () => {
    const r = 10 * Math.random();
    const z = 2 * Math.random() - 1;
    const a = TAU * Math.random();
    const s = r * Math.sqrt(1 - z * z);
    return {
      x: s * Math.cos(a),
      y: s * Math.sin(a),
      z: r * z,
      k: Math.random(),
      phase: Math.random() * TAU,
    };
  });

export const createNearStars = (w: number, h: number): StarPoint[] => {
  const count = Math.min(190, Math.round((w * h) / 6300));
  return Array.from({ length: count }, () => ({
    x0: Math.random() * w,
    y0: Math.random() * h,
    z: Math.random(),
    phase: Math.random() * 7,
  }));
};

export const createSampleBuffer = (initialCapacity = 320): WaveSampleBuffer => ({
  xs: new Float32Array(initialCapacity),
  ys: new Float32Array(initialCapacity),
  capacity: initialCapacity,
});

const ensureBufferCapacity = (buffer: WaveSampleBuffer, needed: number) => {
  if (buffer.capacity >= needed) return;
  const next = Math.max(needed, buffer.capacity * 2);
  buffer.xs = new Float32Array(next);
  buffer.ys = new Float32Array(next);
  buffer.capacity = next;
};

const createCachedGradients = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isLight: boolean
): CachedGradients => {
  const maxDim = Math.max(w, h);

  const glowRight = ctx.createRadialGradient(
    0.79 * w,
    0.44 * h,
    0,
    0.79 * w,
    0.44 * h,
    0.56 * maxDim
  );
  glowRight.addColorStop(0, isLight ? '#5687db21' : '#1547af43');
  glowRight.addColorStop(1, 'transparent');

  const glowLeft = ctx.createRadialGradient(
    0.12 * w,
    0.91 * h,
    0,
    0.12 * w,
    0.91 * h,
    0.48 * maxDim
  );
  glowLeft.addColorStop(0, isLight ? '#36b9ed18' : '#092c8554');
  glowLeft.addColorStop(1, 'transparent');

  const wave = ctx.createLinearGradient(0, 0, w, 0);
  if (isLight) {
    wave.addColorStop(0, '#3b82f6');
    wave.addColorStop(0.46, '#157cbc');
    wave.addColorStop(0.75, '#0095ae');
    wave.addColorStop(1, '#3e60d3');
  } else {
    wave.addColorStop(0, '#335edb');
    wave.addColorStop(0.46, '#2ca6ff');
    wave.addColorStop(0.75, '#4fffe9');
    wave.addColorStop(1, '#4472ff');
  }

  return { isLight, w, h, wave, glowRight, glowLeft };
};

const drawCloud = (
  ctx: CanvasRenderingContext2D,
  state: BgSceneState,
  t: number,
  isLight: boolean
) => {
  const { w, h, scrollY, cloud, pointer: m } = state;
  const ax = -t / 15;
  const ay = -t / 20;
  const cx = Math.cos(ax);
  const sx = Math.sin(ax);
  const cy = Math.cos(ay);
  const sy = Math.sin(ay);
  const ox = w * 0.51;
  const oy = h * 0.49;
  const scaleFactor = h * 1.207;
  const smallFactor = w < 681 ? 0.74 : 1;
  const scrollFade = 1 - 0.55 * Math.min(scrollY / Math.max(1, h), 1);
  const lightFade = isLight ? 0.88 : 1;
  const tones = isLight
    ? ['#2260ba', '#2190c9', '#0369a1']
    : ['#d0dcff', '#7cdaff', '#74f4cc'];
  const count = Math.min(CLOUD_TOTAL, Math.round(900 + w * 0.73));
  const connectRadius = w < 681 ? 120 : 165;
  const connectRadiusSq = connectRadius * connectRadius;
  const linkRgb = isLight ? '27,99,190' : '86,200,255';
  const linkScale = isLight ? 0.38 : 0.48;
  const canLink = m.energy > 0.01;
  ctx.lineWidth = 1;

  for (let i = 0; i < count; i++) {
    const pt = cloud[i];
    const dx = cy * pt.x + sy * pt.z;
    const z1 = cy * pt.z - sy * pt.x;
    const dy = pt.y * cx - z1 * sx;
    const depth = 5 - (pt.y * sx + z1 * cx);
    if (depth < 0.6) continue;

    const scale = scaleFactor / depth;
    const x = ox + dx * scale;
    const y = oy + dy * scale;
    if (x < 0 || x > w || y < 0 || y > h) continue;

    const dist = Math.hypot(x - ox, y - oy);
    const center = 0.26 + 0.74 * Math.min(1, dist / 105);
    const qx = (x - w * 0.25) / (w * 0.31);
    const qy = (y + scrollY - h * 0.48) / (h * 0.34);
    const quiet = 1 - 0.78 * Math.exp(-(qx * qx * qx * qx + qy * qy * qy * qy));
    const strength = quiet * center * scrollFade;
    const radius = Math.min(3.5, 0.3 + (0.0035 + 0.004 * pt.k) * scale) * smallFactor;
    const alpha = (0.28 + 0.3 * pt.k + 0.13 * Math.sin(pt.phase + t * 1.1)) * strength * lightFade;
    if (alpha <= 0.005) continue;

    if (canLink && alpha > 0.04) {
      const ldx = x - m.x;
      const ldy = y - m.y;
      const d2 = ldx * ldx + ldy * ldy;
      if (d2 < connectRadiusSq) {
        const prox = 1 - Math.sqrt(d2) / connectRadius;
        const lineAlpha = m.energy * prox * Math.min(1, alpha * 2.2) * linkScale;
        if (lineAlpha > 0.01) {
          ctx.globalAlpha = 1;
          ctx.strokeStyle = `rgba(${linkRgb},${lineAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(m.x, m.y);
          ctx.stroke();
        }
      }
    }

    ctx.globalAlpha = alpha;
    ctx.fillStyle = tones[pt.k < 0.54 ? 0 : pt.k < 0.86 ? 1 : 2];
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();

    if (radius > 1.75 && pt.k > 0.57) {
      ctx.globalAlpha = alpha * 0.14;
      ctx.beginPath();
      ctx.arc(x, y, radius * 2.6, 0, TAU);
      ctx.fill();
    }
  }

  ctx.globalAlpha = 1;
};

export const paintPortfolioBackground = (
  ctx: CanvasRenderingContext2D,
  state: BgSceneState,
  isLight: boolean,
  cacheRef: { current: CachedGradients | null }
): void => {
  const { w, h, clock, scrollY, stars, pointer: m, waves, buffer } = state;
  if (w <= 0 || h <= 0) return;

  if (
    !cacheRef.current ||
    cacheRef.current.isLight !== isLight ||
    cacheRef.current.w !== w ||
    cacheRef.current.h !== h
  ) {
    cacheRef.current = createCachedGradients(ctx, w, h, isLight);
  }
  const gradients = cacheRef.current;

  const t = clock / 1000;
  const small = w < 681;
  const maxDim = Math.max(w, h);

  // 1. Ambient field
  ctx.fillStyle = isLight ? '#e1eaf8' : '#020617';
  ctx.fillRect(0, 0, w, h);

  ctx.globalAlpha = 1;
  ctx.fillStyle = gradients.glowRight;
  const rr = 0.56 * maxDim;
  ctx.fillRect(0.79 * w - rr, 0.44 * h - rr, rr * 2, rr * 2);

  ctx.fillStyle = gradients.glowLeft;
  const rl = 0.48 * maxDim;
  ctx.fillRect(0.12 * w - rl, 0.91 * h - rl, rl * 2, rl * 2);

  if (m.energy > 0.01) {
    const pr = 240;
    const pointerGlow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, pr);
    pointerGlow.addColorStop(0, isLight ? '#3694fb40' : '#209eff42');
    pointerGlow.addColorStop(1, 'transparent');
    ctx.globalAlpha = m.energy;
    ctx.fillStyle = pointerGlow;
    ctx.fillRect(m.x - pr, m.y - pr, pr * 2, pr * 2);
    ctx.globalAlpha = 1;
  }

  // 2. Original 1,800-point rotating 3D cloud
  drawCloud(ctx, state, t, isLight);

  // 3. Near drifting stars and local cursor links
  ctx.lineWidth = 1;
  const starRgb = isLight ? '27,99,190' : '86,200,255';
  const lightStarMul = isLight ? 0.75 : 1;
  const connectRadius = small ? 120 : 165;
  const connectRadiusSq = connectRadius * connectRadius;

  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    let x = s.x0 + 9 * Math.sin(0.19 * t + s.phase);
    let y = s.y0 + 13 * Math.cos(0.24 * t + s.phase);
    const dx = x - m.x;
    const dy = y - m.y;
    const d2 = dx * dx + dy * dy;
    const push = m.energy * Math.exp(-d2 / 16400);

    x += push * dx * 0.5;
    y += push * dy * 0.5;

    const sdx = x - m.x;
    const sdy = y - m.y;
    const sd2 = sdx * sdx + sdy * sdy;
    if (m.energy > 0.01 && sd2 < connectRadiusSq) {
      const prox = 1 - Math.sqrt(sd2) / connectRadius;
      const lineAlpha = m.energy * prox * (isLight ? 0.38 : 0.48);
      if (lineAlpha > 0.01) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = `rgba(${starRgb},${lineAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
      }
    }

    ctx.globalAlpha = (0.24 + 0.32 * s.z + 0.13 * Math.sin(s.phase + 1.3 * t)) * lightStarMul;
    ctx.fillStyle = isLight ? '#2e79c8' : s.z > 0.79 ? '#83eaff' : '#90baff';
    ctx.beginPath();
    ctx.arc(x, y, 0.48 + 0.98 * s.z + 1.6 * push, 0, TAU);
    ctx.fill();
  }

  ctx.globalAlpha = 1;

  // 4. Ripple rings
  if (waves.length > 0) {
    ctx.lineWidth = 1.4;
    const ringRgb = isLight ? '36,104,199' : '104,218,255';
    for (let i = 0; i < waves.length; i++) {
      const wave = waves[i];
      const age = (clock - wave.start) / RIPPLE_DURATION_MS;
      if (age < 0 || age >= 1) continue;
      const alpha = 0.55 * (1 - age) * (1 - age);
      ctx.strokeStyle = `rgba(${ringRgb},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, age * 260, 0, TAU);
      ctx.stroke();
    }
  }

  // 5. Folded light ribbon and dots
  const dim = 1 - 0.63 * Math.min(1, Math.max(0, scrollY / Math.max(1, h)));
  ctx.fillStyle = gradients.wave;
  ctx.strokeStyle = gradients.wave;
  ctx.lineWidth = 0.84;

  const lines = small ? 22 : 34;
  const step = Math.max(5, w / 225);
  const maxSamples = Math.ceil((w + step + 5) / step) + 2;
  ensureBufferCapacity(buffer, maxSamples);

  const xs = buffer.xs;
  const ys = buffer.ys;
  const baseFactor = h * (small ? 0.81 : 0.834);
  const rowLightAlpha = isLight ? 0.63 : 1;
  const dotAlpha = dim * (isLight ? 0.61 : 0.84);

  for (let row = 0; row < lines; row++) {
    const k = row / (lines - 1);
    const rowBase = baseFactor + (k - 0.5) * h * 0.128;
    const isDottedRow = row % 4 === 0;
    let sampleCount = 0;

    ctx.beginPath();
    for (let x = -5; x <= w + step; x += step) {
      const u = x / w;
      const u2 = u * u;
      let y =
        rowBase +
        h *
          (0.062 * Math.sin(6.6 * u + 0.49 * t + 2.8 * k) +
            0.044 * Math.cos(10 * u - 0.29 * t - 3.7 * k) +
            0.028 * Math.sin(4 * u + 0.42 * t)) -
        h * 0.13 * (u2 * u2);

      if (m.energy > 0.005) {
        const dx = x - m.x;
        const dy = y - m.y;
        y +=
          m.energy *
          Math.exp(-(dx * dx) / 37000) *
          (Math.min(100, Math.max(-100, -dy * 0.56)) + 22 * Math.sin(3 * t + 11 * u - 4 * k));
      }

      for (let wi = 0; wi < waves.length; wi++) {
        const wave = waves[wi];
        const age = (clock - wave.start) / RIPPLE_DURATION_MS;
        if (age < 0 || age >= 1) continue;
        const delta = Math.hypot(x - wave.x, y - wave.y) - age * 260;
        y += 36 * (1 - age) * Math.exp(-(delta * delta) / 1900) * Math.sin(delta * 0.078);
      }

      if (sampleCount === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);

      if (isDottedRow) {
        xs[sampleCount] = x;
        ys[sampleCount] = y;
      }
      sampleCount++;
    }

    ctx.globalAlpha = (0.13 + 0.23 * (0.5 + 0.5 * Math.cos(7 * k + t))) * dim * rowLightAlpha;
    ctx.stroke();

    if (isDottedRow && sampleCount > 0) {
      ctx.globalAlpha = dotAlpha;
      for (let n = 0; n < sampleCount; n += 4) {
        const r = 0.57 + 0.68 * (0.5 + 0.5 * Math.sin(row + n * 0.52 - 1.6 * t));
        ctx.beginPath();
        ctx.arc(xs[n], ys[n], r, 0, TAU);
        ctx.fill();
      }
    }
  }

  ctx.globalAlpha = 1;
  ctx.lineWidth = 1;
};
