/**
 * What each project banner does while it is live. Everything is drawn over the banner picture,
 * in the picture's own 960x450 coordinates, so the points below sit exactly on the artwork.
 */

export const ART_WIDTH = 960;
export const ART_HEIGHT = 450;

export type Point = readonly [x: number, y: number];

export interface Frame {
  ctx: CanvasRenderingContext2D;
  /** Seconds since this banner became live. */
  time: number;
  /** The pointer, or the point that moves by itself while nobody hovers. */
  x: number;
  y: number;
}

export interface Scene {
  /** Where the point goes by itself. */
  path: (time: number) => Point;
  draw: (frame: Frame) => void;
}

const TAU = Math.PI * 2;
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (a: number, b: number, amount: number) => a + (b - a) * amount;
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ─── Drawing helpers ─────────────────────────────────────────────────────────

const glowSprites = new Map<string, HTMLCanvasElement>();

/** A soft light. Drawn once per colour and reused, which is far cheaper than canvas shadows. */
function getGlow(rgb: string): HTMLCanvasElement {
  let sprite = glowSprites.get(rgb);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = 128;
    const ctx = sprite.getContext('2d')!;
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, `rgba(${rgb}, 0.95)`);
    gradient.addColorStop(0.25, `rgba(${rgb}, 0.42)`);
    gradient.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    glowSprites.set(rgb, sprite);
  }
  return sprite;
}

function glow({ ctx }: Frame, [x, y]: Point, radius: number, rgb: string, alpha = 1): void {
  if (alpha <= 0.01) return;
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * Math.min(1, alpha);
  ctx.drawImage(getGlow(rgb), x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = before;
}

function dot({ ctx }: Frame, [x, y]: Point, radius: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

function ring({ ctx }: Frame, [x, y]: Point, radius: number, rgb: string, alpha: number, width = 2): void {
  if (alpha <= 0.01) return;
  ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.stroke();
}

function line({ ctx }: Frame, points: readonly Point[], style: string, width: number): void {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

/** Rings that spread from a point, one after the other. */
function ripple(frame: Frame, at: Point, reach: number, rgb: string, alpha: number): void {
  for (let i = 0; i < 2; i++) {
    const age = (frame.time * 0.8 + i * 0.5) % 1;
    ring(frame, at, 8 + age * reach, rgb, (1 - age) * alpha);
  }
}

/** 1 when the pointer is on the point, 0 from `reach` away. */
const nearness = (frame: Frame, at: Point, reach: number) =>
  clamp(1 - distance([frame.x, frame.y], at) / reach);

const closest = (frame: Frame, points: readonly Point[]): Point =>
  points.reduce((best, point) =>
    distance([frame.x, frame.y], point) < distance([frame.x, frame.y], best) ? point : best
  );

const between = (a: Point, b: Point, amount: number): Point => [
  mix(a[0], b[0], amount),
  mix(a[1], b[1], amount),
];

function onCurve(a: Point, control: Point, b: Point, t: number): Point {
  return between(between(a, control, t), between(control, b, t), t);
}

/** A line made of points that things can travel along. */
function createTrack(points: readonly Point[]) {
  const starts = [0];
  for (let i = 1; i < points.length; i++) starts.push(starts[i - 1] + distance(points[i - 1], points[i]));
  const length = starts[starts.length - 1];

  const at = (amount: number): Point => {
    const target = clamp(amount) * length;
    const i = Math.max(1, starts.findIndex((start) => start >= target));
    return between(points[i - 1], points[i], (target - starts[i - 1]) / (starts[i] - starts[i - 1] || 1));
  };
  const slice = (from: number, to: number): Point[] => [
    at(from),
    ...points.filter((_, i) => starts[i] > from * length && starts[i] < to * length),
    at(to),
  ];
  /** How far along the track the place closest to a point is, from 0 to 1. */
  const locate = (point: Point): number => {
    let best = 0;
    let bestDistance = Infinity;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      const size = distance(a, b) ** 2 || 1;
      const t = clamp(((point[0] - a[0]) * (b[0] - a[0]) + (point[1] - a[1]) * (b[1] - a[1])) / size);
      const gap = distance(point, between(a, b, t));
      if (gap < bestDistance) {
        bestDistance = gap;
        best = (starts[i - 1] + Math.sqrt(size) * t) / length;
      }
    }
    return best;
  };
  return { at, slice, locate };
}

/** Moves back and forth between two values. */
const sway = (time: number, from: number, to: number, seconds: number) =>
  mix(from, to, 0.5 - 0.5 * Math.cos((time / seconds) * TAU));

const circle = (time: number, [x, y]: Point, rx: number, ry: number, seconds: number): Point => [
  x + Math.cos((time / seconds) * TAU) * rx,
  y + Math.sin((time / seconds) * TAU) * ry,
];

/** Lights that run from the outer points into the middle one. The point nearest the pointer runs fastest. */
function hub(frame: Frame, center: Point, nodes: readonly Point[], rgb: string, coreRgb: string): void {
  const active = closest(frame, nodes);
  const pull = nearness(frame, active, 260);
  nodes.forEach((node, i) => {
    const near = nearness(frame, node, 210);
    glow(frame, node, 56 + near * 34, rgb, 0.12 + near * 0.75);
    ring(frame, node, 45 + near * 7, rgb, near * 0.8);
    const packets = node === active && pull > 0 ? 3 : 1;
    for (let k = 0; k < packets; k++) {
      const t = (frame.time * 0.55 + i * 0.21 + k / packets) % 1;
      const at = between(node, center, 0.2 + t * 0.58);
      const fade = Math.sin(t * Math.PI);
      glow(frame, at, 15, rgb, fade);
      dot(frame, at, 2.6, `rgba(255, 255, 255, ${fade * 0.9})`);
    }
  });
  line(frame, [between(active, center, 0.22), between(active, center, 0.72)], `rgba(${rgb}, ${0.55 * pull})`, 3);
  glow(frame, center, 118 + Math.sin(frame.time * 3) * 8, coreRgb, 0.2 + pull * 0.28);
}

// ─── The banners ─────────────────────────────────────────────────────────────

const ROUTE_STOPS: Point[] = [
  [144, 398], [216, 319], [249, 285], [299, 288], [374, 295], [420, 298], [453, 261],
  [532, 160], [548, 154], [566, 158], [632, 167], [690, 176], [704, 172], [749, 123], [825, 79],
];
const route = createTrack(ROUTE_STOPS);

/** DhakaPath: a rider travels the route and lights it up on the way. */
const dhakapath: Scene = {
  path: (time) => route.at(sway(time, 0, 1, 7)),
  draw: (frame) => {
    const place = route.locate([frame.x, frame.y]);
    const rider = route.at(place);
    line(frame, route.slice(0, place), 'rgba(255, 196, 60, 0.28)', 15);
    line(frame, route.slice(0, place), 'rgba(255, 236, 170, 0.95)', 4);
    const wave = (frame.time * 0.35) % 1;
    if (wave > place) glow(frame, route.at(wave), 22, '255, 196, 60', 0.7);
    ripple(frame, rider, 38, '255, 214, 110', 0.9);
    glow(frame, rider, 52, '255, 190, 50', 0.95);
    dot(frame, rider, 11, '#fff7e0');
    dot(frame, rider, 6, '#f59e0b');
  },
};

const SATELLITE: Point = [797, 69];
const STATIONS: Point[] = [
  [228, 99], [275, 224], [497, 159], [416, 326], [561, 374], [690, 293], [660, 399],
];

/** HydroSense-SWOT: the satellite scans wherever the pointer is, and river stations answer. */
const hydrosense: Scene = {
  path: (time) => [sway(time, 250, 690, 8), sway(time, 180, 345, 5)],
  draw: (frame) => {
    const { ctx, x, y } = frame;
    const angle = Math.atan2(y - SATELLITE[1], x - SATELLITE[0]);
    const reach = Math.max(60, distance(SATELLITE, [x, y]));
    const half = 62;
    const edge = (side: number): Point => [x - Math.sin(angle) * half * side, y + Math.cos(angle) * half * side];
    const beam = ctx.createLinearGradient(SATELLITE[0], SATELLITE[1], x, y);
    beam.addColorStop(0, 'rgba(165, 243, 252, 0.5)');
    beam.addColorStop(1, 'rgba(34, 211, 238, 0.13)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(...SATELLITE);
    ctx.lineTo(...edge(1));
    ctx.lineTo(...edge(-1));
    ctx.fill();
    const sweep = (frame.time * 0.7) % 1;
    const scan = (side: number) => between(SATELLITE, edge(side), 0.15 + sweep * 0.85);
    line(frame, [scan(1), scan(-1)], `rgba(207, 250, 254, ${0.75 * (1 - sweep)})`, 2.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(0.42, 1);
    ring(frame, [0, 0], half, '165, 243, 252', 0.85, 2.5);
    ctx.restore();
    glow(frame, SATELLITE, 44, '165, 243, 252', 0.75);
    STATIONS.forEach((station) => {
      const near = nearness(frame, station, 135);
      if (near <= 0) return;
      glow(frame, station, 46, '103, 232, 249', near);
      ripple(frame, station, 48, '165, 243, 252', near);
      dot(frame, station, 6, `rgba(255, 255, 255, ${near})`);
    });
    glow(frame, [x, y], Math.min(90, reach * 0.5), '34, 211, 238', 0.3);
  },
};

const VAULTS: Point[] = [[480, 53], [660, 170], [600, 380], [360, 380], [300, 170]];

/** KendraFi: each member's vault sends its part to the shield. */
const kendrafi: Scene = {
  path: (time) => circle(time, [480, 230], 190, 160, 9),
  draw: (frame) => {
    hub(frame, [480, 233], VAULTS, '103, 232, 249', '217, 70, 239');
    const { ctx, time } = frame;
    ctx.save();
    ctx.translate(480, 233);
    ctx.rotate(time * 0.5);
    ctx.setLineDash([26, 34]);
    ring(frame, [0, 0], 108, '232, 121, 249', 0.7, 2.5);
    ctx.restore();
  },
};

const OPENINGS: Point[] = [
  [797, 107], [710, 155], [855, 173], [782, 230], [665, 245],
  [894, 245], [713, 308], [854, 300], [794, 344], [728, 59], [852, 59],
];

/** InternLink: the resume is matched to the opening nearest the pointer. */
const internlink: Scene = {
  path: (time) => circle(time, [785, 205], 105, 120, 9),
  draw: (frame) => {
    const { ctx, time } = frame;
    const start: Point = [289, 238];
    const target = closest(frame, OPENINGS);
    const bend: Point = [(start[0] + target[0]) / 2, target[1] > 220 ? 60 : 420];
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(...start);
    ctx.quadraticCurveTo(...bend, ...target);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const t = (time * 0.4 + i / 6) % 1;
      const at = onCurve(start, bend, target, t);
      glow(frame, at, 18, '56, 189, 248', Math.sin(t * Math.PI));
      dot(frame, at, 3, 'rgba(255, 255, 255, 0.9)');
    }
    const row = 212 + ((time * 0.5) % 1) * 130;
    line(frame, [[116, row], [270, row]], 'rgba(186, 230, 253, 0.65)', 2.5);
    OPENINGS.forEach((opening) => glow(frame, opening, 38, '56, 189, 248', nearness(frame, opening, 150) * 0.6));
    glow(frame, target, 60, '125, 211, 252', 0.95);
    ripple(frame, target, 40, '186, 230, 253', 0.9);
  },
};

const heartbeat = createTrack([
  [326, 225], [417, 225], [430, 213], [442, 225], [454, 225], [466, 145], [480, 286], [491, 225],
  [510, 225], [523, 208], [537, 225], [607, 225], [621, 213], [634, 225], [649, 225], [661, 144],
  [678, 286], [690, 225], [708, 225], [720, 210], [733, 225], [810, 225], [823, 225], [835, 166],
  [849, 279], [861, 225], [888, 214], [902, 225], [960, 225],
]);
const CARE_NODES: Point[] = [[580, 101], [800, 101], [580, 351], [778, 351]];

/** ShasthyaHub-AI: the eye follows the pointer while the heartbeat runs. */
const shasthyahub: Scene = {
  path: (time) => circle(time, [560, 225], 290, 150, 8),
  draw: (frame) => {
    const { ctx, x, y, time } = frame;
    const angle = Math.atan2(y - 225, x - 223);
    const look = Math.min(1, distance([x, y], [223, 225]) / 180);
    const iris: Point = [223 + Math.cos(angle) * 21 * look, 225 + Math.sin(angle) * 9 * look];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(141, 225);
    ctx.quadraticCurveTo(223, 137, 307, 225);
    ctx.quadraticCurveTo(223, 313, 141, 225);
    ctx.clip();
    ctx.fillStyle = '#0a2a3c';
    ctx.fillRect(130, 160, 190, 130);
    glow(frame, iris, 72, '45, 212, 191', 0.6);
    ring(frame, iris, 42, '94, 234, 212', 0.95, 3);
    ring(frame, iris, 32, '94, 234, 212', 0.4, 6);
    dot(frame, iris, 22, '#04151f');
    dot(frame, [iris[0] - 13, iris[1] - 13], 7, 'rgba(236, 254, 255, 0.92)');
    ctx.restore();
    const beat = (time * 0.42) % 1.15;
    if (beat < 1.12) {
      line(frame, heartbeat.slice(clamp(beat - 0.14), clamp(beat)), 'rgba(209, 250, 229, 0.95)', 4.5);
      glow(frame, heartbeat.at(beat), 34, '52, 211, 153', beat > 1 ? 0 : 1);
    }
    CARE_NODES.forEach((node) => {
      const near = nearness(frame, node, 170);
      glow(frame, node, 78, '45, 212, 191', near * 0.75);
      ripple(frame, node, 62, '153, 246, 228', near);
    });
  },
};

const DEVICES: Point[] = [[513, 69], [267, 174], [460, 190], [600, 273], [405, 380], [618, 340]];

/** OfficeVolt: devices near the pointer switch on, and power runs between them. */
const officevolt: Scene = {
  path: (time) => circle(time, [440, 225], 170, 120, 9),
  draw: (frame) => {
    const { ctx } = frame;
    const awake = DEVICES.map((device) => nearness(frame, device, 190));
    ctx.save();
    ctx.setLineDash([10, 12]);
    ctx.lineDashOffset = -frame.time * 60;
    for (let i = 0; i < DEVICES.length; i++) {
      for (let j = i + 1; j < DEVICES.length; j++) {
        const power = Math.min(awake[i], awake[j]);
        if (power > 0.04) line(frame, [DEVICES[i], DEVICES[j]], `rgba(253, 224, 71, ${power * 1.4})`, 2.5);
      }
    }
    ctx.restore();
    DEVICES.forEach((device, i) => {
      const hum = 0.85 + Math.sin(frame.time * 6 + i) * 0.15;
      glow(frame, device, 40 + awake[i] * 60, i % 2 ? '251, 146, 60' : '253, 224, 71', (0.2 + awake[i]) * hum);
      dot(frame, device, 4 + awake[i] * 4, `rgba(255, 251, 235, ${0.4 + awake[i] * 0.6})`);
    });
    glow(frame, [frame.x, frame.y], 110, '253, 186, 116', 0.22);
  },
};

const LAMP: Point = [576, 104];

/** Heaven Furniture Mart: the lamp turns to light what the pointer is on. */
const heaven: Scene = {
  path: (time) => [sway(time, 330, 800, 7), 380],
  draw: (frame) => {
    const { ctx } = frame;
    const lean = clamp((frame.x - LAMP[0]) / 380, -1, 1);
    const floor = 415;
    const spot = LAMP[0] + lean * 270;
    const light = ctx.createLinearGradient(LAMP[0], LAMP[1], spot, floor);
    light.addColorStop(0, 'rgba(255, 224, 150, 0.55)');
    light.addColorStop(1, 'rgba(255, 205, 110, 0.04)');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(LAMP[0] - 34, LAMP[1]);
    ctx.lineTo(LAMP[0] + 34, LAMP[1]);
    ctx.lineTo(spot + 135, floor);
    ctx.lineTo(spot - 135, floor);
    ctx.fill();
    ctx.save();
    ctx.translate(spot, floor);
    ctx.scale(1, 0.2);
    glow(frame, [0, 0], 175, '255, 214, 130', 0.75);
    ctx.restore();
    glow(frame, LAMP, 74, '255, 232, 170', 1);
    for (let i = 0; i < 16; i++) {
      const fall = (frame.time * 0.09 + i * 0.137) % 1;
      const drift = Math.sin(frame.time * 0.7 + i * 2.4) * (0.3 + fall * 0.6);
      const at: Point = [mix(LAMP[0], spot, fall) + drift * 110 * fall, mix(LAMP[1], floor, fall)];
      dot(frame, at, 1.8, `rgba(255, 243, 205, ${Math.sin(fall * Math.PI) * 0.85})`);
    }
  },
};

const MODULES: Point[] = [[273, 93], [662, 63], [765, 225], [660, 390], [277, 364]];

/** CampusOS: every campus service feeds the core. */
const campusos: Scene = {
  path: (time) => circle(time, [480, 225], 230, 150, 10),
  draw: (frame) => {
    hub(frame, [480, 225], MODULES, '94, 234, 212', '45, 212, 191');
    const turn = Math.atan2(frame.y - 225, frame.x - 480);
    frame.ctx.strokeStyle = 'rgba(204, 251, 241, 0.85)';
    frame.ctx.lineWidth = 3;
    frame.ctx.beginPath();
    frame.ctx.arc(480, 225, 124, turn - 0.45, turn + 0.45);
    frame.ctx.stroke();
  },
};

const TICKET: Point[] = [[281, 203], [614, 98], [678, 268], [346, 355]];

/** Eventify: stage lights follow the pointer and the sound waves get louder near it. */
const eventify: Scene = {
  path: (time) => [sway(time, 160, 820, 7), sway(time, 160, 300, 4)],
  draw: (frame) => {
    const { ctx, x, y, time } = frame;
    for (const lamp of [[190, -10], [770, -10]] as Point[]) {
      const light = ctx.createLinearGradient(lamp[0], 0, x, y + 60);
      light.addColorStop(0, 'rgba(232, 121, 249, 0.42)');
      light.addColorStop(1, 'rgba(192, 132, 252, 0)');
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.moveTo(lamp[0] - 12, lamp[1]);
      ctx.lineTo(lamp[0] + 12, lamp[1]);
      ctx.lineTo(x + 85, y + 60);
      ctx.lineTo(x - 85, y + 60);
      ctx.fill();
    }
    for (const [from, to] of [[0, 300], [662, 960]]) {
      for (let k = 0; k < 3; k++) {
        const wave: Point[] = [];
        for (let px = from; px <= to; px += 10) {
          const edge = Math.sin(((px - from) / (to - from)) * Math.PI);
          const loud = 16 + 52 * clamp(1 - Math.abs(px - x) / 260);
          wave.push([px, 232 + Math.sin(px * 0.045 - time * 5 + k * 0.5) * loud * edge * (1 - k * 0.22)]);
        }
        line(frame, wave, `rgba(240, 171, 252, ${0.8 - k * 0.22})`, 2.2);
      }
    }
    ctx.save();
    ctx.beginPath();
    TICKET.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.clip();
    const shine = ctx.createLinearGradient(x - 80, y - 24, x + 80, y + 24);
    shine.addColorStop(0, 'rgba(255, 255, 255, 0)');
    shine.addColorStop(0.5, 'rgba(245, 208, 254, 0.5)');
    shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = shine;
    ctx.fillRect(270, 90, 420, 275);
    ctx.restore();
  },
};

const PANES: Point[][] = [
  [[133, 71], [292, 97], [311, 212], [156, 226]],
  [[55, 184], [204, 153], [310, 241], [156, 304]],
  [[233, 177], [382, 145], [398, 288], [252, 335]],
  [[82, 314], [230, 262], [377, 324], [239, 420]],
  [[354, 208], [430, 185], [432, 251], [356, 277]],
];

/** Interactive Portfolio: a satellite circles the globe toward the pointer, and the panes catch its light. */
const portfolio: Scene = {
  path: (time) => circle(time, [500, 225], 330, 150, 9),
  draw: (frame) => {
    const { ctx, x, y, time } = frame;
    const tilt = -0.36;
    const orbit = (angle: number): Point => {
      const [a, b] = [Math.cos(angle) * 232, Math.sin(angle) * 72];
      return [647 + a * Math.cos(tilt) - b * Math.sin(tilt), 225 + a * Math.sin(tilt) + b * Math.cos(tilt)];
    };
    const front = [Math.cos(-tilt) * (x - 647) - Math.sin(-tilt) * (y - 225), Math.sin(-tilt) * (x - 647) + Math.cos(-tilt) * (y - 225)];
    const angle = Math.atan2(front[1] / 72, front[0] / 232);
    for (let i = 0; i < 16; i++) {
      const at = orbit(angle - i * 0.055);
      glow(frame, at, 20 - i, '186, 230, 253', (1 - i / 16) * 0.7);
    }
    dot(frame, orbit(angle), 7, '#ffffff');
    const near = nearness(frame, [647, 225], 320);
    glow(frame, [647, 225], 205, '244, 114, 182', 0.1 + near * 0.22);
    ripple(frame, [647, 225], 185, '251, 207, 232', 0.28 + near * 0.3);
    for (const pane of PANES) {
      const middle = between(between(pane[0], pane[2], 0.5), between(pane[1], pane[3], 0.5), 0.5);
      const lit = Math.max(nearness(frame, middle, 210), 0.1 + Math.sin(time * 1.5 + middle[0]) * 0.08);
      ctx.fillStyle = `rgba(186, 230, 253, ${lit * 0.3})`;
      ctx.beginPath();
      pane.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(224, 242, 254, ${lit * 0.95})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  },
};

const BLOCKS: Point[] = [[315, 138], [646, 138], [300, 322], [652, 322], [563, 85], [729, 180]];
const TRACES: [Point, Point][] = [
  [[330, 130], [175, 45]], [[660, 120], [835, 75]], [[300, 330], [160, 415]],
  [[660, 335], [810, 420]], [[600, 90], [650, 20]], [[740, 190], [860, 235]],
];

/** Zenith Protocol: the core charges the block the pointer is on. */
const zenith: Scene = {
  path: (time) => circle(time, [480, 225], 220, 130, 9),
  draw: (frame) => {
    const { ctx, time } = frame;
    const core: Point = [480, 225];
    const target = closest(frame, BLOCKS);
    const charge = 0.35 + nearness(frame, target, 200) * 0.65;
    const middle: Point[] = [core];
    for (let i = 1; i < 9; i++) {
      const [px, py] = between(core, target, i / 9);
      const jitter = Math.sin(time * 31 + i * 12.9) * 11;
      middle.push([px + jitter, py - jitter]);
    }
    middle.push(target);
    line(frame, middle, `rgba(251, 146, 60, ${charge * 0.4})`, 10);
    line(frame, middle, `rgba(255, 237, 213, ${charge * 0.95})`, 2.8);
    glow(frame, target, 92, '251, 146, 60', charge);
    glow(frame, core, 165 + Math.sin(time * 4) * 12, '251, 146, 60', 0.5);
    ctx.lineCap = 'round';
    TRACES.forEach(([from, to], i) => {
      const t = (time * 0.6 + i * 0.17) % 1;
      const at = between(from, to, t);
      glow(frame, at, 17, '253, 186, 116', Math.sin(t * Math.PI));
      dot(frame, at, 2.6, `rgba(255, 247, 237, ${Math.sin(t * Math.PI)})`);
    });
  },
};

// Each step of the price chart: where it starts, and its height.
const PRICES: Point[] = [
  [60, 411], [120, 375], [240, 315], [300, 270], [360, 285], [420, 255], [480, 225],
  [540, 195], [600, 135], [720, 165], [780, 105], [840, 45],
];
const CHART_END = 900;

/** MRP: reads the price chart at the pointer. */
const mrp: Scene = {
  path: (time) => [sway(time, 80, 880, 8), 200],
  draw: (frame) => {
    const { ctx } = frame;
    const x = clamp(frame.x, PRICES[0][0], CHART_END);
    const passed = PRICES.filter(([start]) => start <= x);
    const price = passed[passed.length - 1][1];
    const outline: Point[] = [];
    passed.forEach(([start, height], i) => {
      if (i) outline.push([start, passed[i - 1][1]]);
      outline.push([start, height]);
    });
    outline.push([x, price]);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.2)';
    ctx.beginPath();
    ctx.moveTo(PRICES[0][0], ART_HEIGHT);
    outline.forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.lineTo(x, ART_HEIGHT);
    ctx.fill();
    line(frame, outline, 'rgba(207, 250, 254, 0.95)', 5);
    ctx.save();
    ctx.setLineDash([7, 8]);
    line(frame, [[x, 0], [x, ART_HEIGHT]], 'rgba(165, 243, 252, 0.75)', 2);
    line(frame, [[0, price], [x, price]], 'rgba(165, 243, 252, 0.45)', 2);
    ctx.restore();
    glow(frame, [x, price], 58, '34, 211, 238', 1);
    ripple(frame, [x, price], 38, '207, 250, 254', 0.9);
    dot(frame, [x, price], 9, '#ffffff');
    dot(frame, [x, price], 5, '#0891b2');
  },
};

const study = createTrack([
  [590, 405], [632, 398], [672, 387], [716, 366], [758, 338], [798, 298], [834, 243], [862, 180], [884, 105],
]);

/** LockIn: days light up around the pointer, and progress climbs with it. */
const lockin: Scene = {
  path: (time) => [sway(time, 290, 860, 8), sway(time, 160, 300, 5)],
  draw: (frame) => {
    const { ctx, time, x } = frame;
    for (let column = 0; column < 14; column++) {
      for (let row = 0; row < 7; row++) {
        const cell: Point = [287 + column * 29.6, 136 + row * 29.6];
        const near = nearness(frame, cell, 125);
        const shimmer = Math.max(0, Math.sin(time * 1.6 - column * 0.5 - row * 0.35)) ** 6 * 0.3;
        const lit = Math.max(near, shimmer);
        if (lit < 0.03) continue;
        const size = 23 + near * 5;
        ctx.fillStyle = `rgba(190, 242, 100, ${lit * 0.95})`;
        ctx.beginPath();
        ctx.roundRect(cell[0] - size / 2, cell[1] - size / 2, size, size, 5);
        ctx.fill();
      }
    }
    const progress = clamp((x - 287) / 560);
    line(frame, study.slice(0, progress), 'rgba(236, 252, 203, 0.95)', 4.5);
    glow(frame, study.at(progress), 44, '163, 230, 53', 1);
    dot(frame, study.at(progress), 7, '#f7fee7');
    ctx.strokeStyle = 'rgba(217, 249, 157, 0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(8, 228, 157, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI);
    ctx.stroke();
  },
};

const NOZZLE: Point = [326, 234];
const FIRE: Point = [776, 125];

/** Fire Fighting Bot: aim the water with the pointer. The fire shrinks while it is hit. */
const firebot: Scene = {
  path: (time) => [sway(time, 560, 790, 5), sway(time, 250, 120, 5)],
  draw: (frame) => {
    const { time } = frame;
    const aim: Point = [Math.max(frame.x, 400), frame.y];
    const lift: Point = [(NOZZLE[0] + aim[0]) / 2, Math.min(NOZZLE[1], aim[1]) - 45];
    const hit = clamp(1 - distance(aim, FIRE) / 130);
    for (let i = 0; i < 46; i++) {
      const t = (time * 0.95 + i / 46) % 1;
      const [px, py] = onCurve(NOZZLE, lift, aim, t);
      const spread = Math.sin(i * 7.3) * (3 + t * 16);
      const at: Point = [px, py + spread];
      if (i % 3 === 0) glow(frame, at, 15, '103, 232, 249', 0.7);
      dot(frame, at, 1.8 + (i % 4) * 0.7, `rgba(224, 250, 255, ${0.95 - t * 0.3})`);
    }
    for (let i = 0; i < 10; i++) {
      const t = (time * 1.7 + i / 10) % 1;
      const turn = i * 2.4;
      dot(
        frame,
        [aim[0] + Math.cos(turn) * t * 46, aim[1] + Math.sin(turn) * t * 32 + t * t * 34],
        2.6,
        `rgba(186, 240, 255, ${1 - t})`
      );
    }
    const flicker = 0.85 + Math.sin(time * 13) * 0.08 + Math.sin(time * 7.3) * 0.07;
    glow(frame, FIRE, 150 * flicker, '249, 115, 22', 0.65 * (1 - hit));
    glow(frame, FIRE, 125, '125, 211, 252', hit * 0.95);
    ripple(frame, FIRE, 120, hit > 0.4 ? '186, 230, 253' : '253, 186, 116', 0.75);
  },
};

const RACKS: readonly Point[] = [
  [145, 210],
  [218, 225],
  [292, 232],
];
const OPS_CORE: Point = [534, 225];
const PR_NODE: Point = [832, 225];

/** DuiPata: telemetry pulses arc from 3 racks through the safety shield to a Git revert node. */
const duipata: Scene = {
  path: (time) => [sway(time, 175, 820, 6.5), sway(time, 175, 275, 4.5)],
  draw: (frame) => {
    const { time } = frame;
    const focus = nearness(frame, OPS_CORE, 200);
    RACKS.forEach((rack, i) => {
      const isAlert = i === 1;
      const rgb = isAlert ? '251, 146, 60' : '56, 189, 248';
      const lift: Point = [(rack[0] + OPS_CORE[0]) / 2 + 20, i === 0 ? 150 : i === 2 ? 295 : 225];
      for (let k = 0; k < 2; k++) {
        const t = (time * (isAlert ? 0.62 : 0.44) + k * 0.5 + i * 0.22) % 1;
        const p = onCurve(rack, lift, [OPS_CORE[0] - 58, OPS_CORE[1]], t);
        glow(frame, p, 24, rgb, 0.85);
        dot(frame, p, 3.6, isAlert ? '#fef3c7' : '#e0f2fe');
      }
      glow(frame, rack, isAlert ? 46 : 26, rgb, isAlert ? 0.68 : 0.36);
    });
    ring(frame, OPS_CORE, 74 + focus * 14, '56, 189, 248', 0.42 + focus * 0.35, 2);
    ripple(frame, OPS_CORE, 94, '56, 189, 248', 0.36 + focus * 0.24);
    for (let k = 0; k < 2; k++) {
      const t = (time * 0.58 + k * 0.5) % 1;
      const p: Point = [mix(OPS_CORE[0] + 74, PR_NODE[0] - 32, t), mix(OPS_CORE[1], PR_NODE[1], t)];
      glow(frame, p, 26, '52, 211, 153', 0.9);
      dot(frame, p, 4, '#d1fae5');
    }
    ripple(frame, PR_NODE, 56, '52, 211, 153', 0.55);
  },
};

/** SitePulse-5D: blind amber YOLOv11 & cyan Gemini beams scan a slab and drive the payout gauge. */
const sitepulse: Scene = {
  path: (time) => [sway(time, 230, 520, 4.8), sway(time, 160, 295, 3.7)],
  draw: (frame) => {
    const { ctx, time, x } = frame;
    const scanX = clamp(x, 195, 555);
    const beamOffset = Math.sin(time * 2.2) * 18;
    const scanA = clamp(scanX - beamOffset, 195, 555);
    const scanB = clamp(scanX + beamOffset, 195, 555);
    line(frame, [[scanA, 118], [scanA, 336]], 'rgba(251, 191, 36, 0.72)', 3);
    line(frame, [[scanB, 118], [scanB, 336]], 'rgba(56, 189, 248, 0.72)', 3);
    glow(frame, [scanA, 225], 54, '251, 191, 36', 0.4);
    glow(frame, [scanB, 225], 54, '56, 189, 248', 0.4);

    for (let gx = 225; gx <= 525; gx += 75) {
      for (let gy = 165; gy <= 285; gy += 60) {
        const hit = clamp(1 - Math.abs(gx - scanX) / 68);
        if (hit > 0.05) {
          glow(frame, [gx, gy], 18 * hit, '103, 232, 249', hit * 0.85);
          dot(frame, [gx, gy], 2.5 + hit * 1.8, `rgba(224, 242, 254, ${hit})`);
        }
      }
    }
    const level = clamp((scanX - 195) / 360);
    const barTop = mix(318, 146, level);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.88)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(786, 326);
    ctx.lineTo(786, barTop);
    ctx.stroke();
    glow(frame, [786, barTop], 30, '52, 211, 153', 0.8);
  },
};

const JARVIS_CENTER: Point = [480, 215];

/** JARVIS AI: pulsing Fibonacci core with audio-reactive orange & cyan waveform bars. */
const jarvis: Scene = {
  path: (time) => circle(time, JARVIS_CENTER, 125, 110, 5.5),
  draw: (frame) => {
    const { ctx, time } = frame;
    const focus = nearness(frame, JARVIS_CENTER, 210);
    const pulse = 1 + Math.sin(time * 4.5) * 0.05 + focus * 0.08;
    ring(frame, JARVIS_CENTER, 134 * pulse, '56, 189, 248', 0.42 + focus * 0.3, 2);
    ring(frame, JARVIS_CENTER, 162 * (1 + Math.cos(time * 2.8) * 0.03), '255, 96, 24', 0.32 + focus * 0.28, 2);
    glow(frame, JARVIS_CENTER, 76 * pulse, '255, 96, 24', 0.28 + focus * 0.24);
    ripple(frame, JARVIS_CENTER, 120, '56, 189, 248', 0.38);

    for (const side of [-1, 1]) {
      for (let i = 0; i < 14; i++) {
        const bx = JARVIS_CENTER[0] + side * (232 + i * 16);
        const h = 10 + Math.abs(Math.sin(time * 5.4 + i * 0.72 + side)) * (26 + focus * 24);
        ctx.strokeStyle = i % 4 === 0 ? 'rgba(255, 138, 66, 0.72)' : 'rgba(125, 211, 252, 0.72)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, JARVIS_CENTER[1] - h);
        ctx.lineTo(bx, JARVIS_CENTER[1] + h);
        ctx.stroke();
      }
    }
  },
};

const ARM_JOINTS: readonly Point[] = [
  [240, 315],
  [355, 130],
  [545, 196],
  [646, 218],
];
const KEY_POS: Point = [717, 232];

/** Vantage Arm Simulation: IK pulses flow along the arm joints to illuminate the active keypad key. */
const vantage: Scene = {
  path: (time) => [sway(time, 250, 720, 5.2), sway(time, 140, 300, 4.1)],
  draw: (frame) => {
    const { time } = frame;
    const focus = nearness(frame, KEY_POS, 200);
    ARM_JOINTS.forEach((pt, i) => {
      glow(frame, pt, i === 3 ? 34 : 22, i === 3 ? '52, 211, 153' : '56, 189, 248', 0.45 + focus * 0.25);
    });
    for (let k = 0; k < 2; k++) {
      const t = (time * 0.75 + k * 0.5) % 1;
      const seg = t < 0.38 ? 0 : t < 0.76 ? 1 : 2;
      const local = seg === 0 ? t / 0.38 : seg === 1 ? (t - 0.38) / 0.38 : (t - 0.76) / 0.24;
      const p: Point = [mix(ARM_JOINTS[seg][0], ARM_JOINTS[seg + 1][0], local), mix(ARM_JOINTS[seg][1], ARM_JOINTS[seg + 1][1], local)];
      glow(frame, p, 24, '56, 189, 248', 0.85);
      dot(frame, p, 3.6, '#e0f2fe');
    }
    ripple(frame, [646, 218], 48 + focus * 18, '52, 211, 153', 0.55);
  },
};

export const BANNER_SCENES: Record<string, Scene> = {
  dhakapath,
  'hydrosense-swot': hydrosense,
  kendrafi,
  duipata,
  'sitepulse-5d': sitepulse,
  'jarvis-ai': jarvis,
  'vantage-arm-simulation': vantage,
  internlink,
  'shasthyahub-ai': shasthyahub,
  officevolt,
  'heaven-furniture-mart': heaven,
  campusos,
  eventify,
  'interactive-portfolio': portfolio,
  'zenith-protocol': zenith,
  mrp,
  lockin,
  'fire-fighting-bot': firebot,
};
