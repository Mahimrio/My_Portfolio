import type { BgSceneState } from './portfolioBackgroundDraw';

// The same picture as portfolioBackgroundDraw.ts, worked out by the graphics card. The page only sends the time and
// the pointer, so it can move at the full speed of the screen without holding up scrolling.
// When something changes here, change it there too: that file still draws it where WebGL 2 is missing.

const RIPPLE_TIME = 1350;
const MAX_RIPPLES = 3;

/** Everything that changes from picture to picture goes to the graphics card in one small packet. */
const FRAME = `#version 300 es
precision highp float;
layout(std140) uniform Frame { vec4 uA; vec4 uB; vec4 uC; vec4 uRipples[${MAX_RIPPLES}]; };
#define uSize uA.xy
#define uDpr uA.z
#define uTime uA.w
#define uPointer uB.xyz
#define uScroll uB.w
#define uLight uC.x
#define uStep uC.y
#define uRows uC.z
`;

const COMMON = `${FRAME}
const float TAU = 6.2831853;
vec4 place(vec2 p) { return vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0); }
bool isSmall() { return uSize.x < 681.0; }
float linkReach() { return isSmall() ? 120.0 : 165.0; }
vec3 linkColor() { return mix(vec3(86.0, 200.0, 255.0), vec3(27.0, 99.0, 190.0), uLight) / 255.0; }
`;

const CLOUD = `
layout(location = 0) in vec4 aPoint;
layout(location = 1) in float aPhase;
struct Dot { vec2 at; float alpha; float radius; float halo; vec3 color; float link; };
Dot getDot() {
  Dot point;
  float ax = -uTime / 15.0;
  float ay = -uTime / 20.0;
  float k = aPoint.w;
  float dx = cos(ay) * aPoint.x + sin(ay) * aPoint.z;
  float z = cos(ay) * aPoint.z - sin(ay) * aPoint.x;
  float dy = aPoint.y * cos(ax) - z * sin(ax);
  float depth = 5.0 - (aPoint.y * sin(ax) + z * cos(ax));
  vec2 middle = uSize * vec2(0.51, 0.49);
  float scale = uSize.y * 1.207 / max(depth, 0.6);
  point.at = middle + vec2(dx, dy) * scale;
  float center = 0.26 + 0.74 * min(1.0, distance(point.at, middle) / 105.0);
  vec2 q = vec2((point.at.x - uSize.x * 0.25) / (uSize.x * 0.31), (point.at.y + uScroll - uSize.y * 0.48) / (uSize.y * 0.34));
  q *= q;
  float quiet = 1.0 - 0.78 * exp(-min(60.0, dot(q, q)));
  float fade = 1.0 - 0.55 * min(uScroll / uSize.y, 1.0);
  point.radius = min(3.5, 0.3 + (0.0035 + 0.004 * k) * scale) * (isSmall() ? 0.74 : 1.0);
  point.alpha = (0.28 + 0.3 * k + 0.13 * sin(aPhase + uTime * 1.1)) * quiet * center * fade * mix(1.0, 0.88, uLight);
  if (depth < 0.6) point.alpha = 0.0;
  point.halo = point.radius > 1.75 && k > 0.57 ? 1.0 : 0.0;
  point.color = uLight > 0.5
    ? (k < 0.54 ? vec3(34, 96, 186) : k < 0.86 ? vec3(33, 144, 201) : vec3(3, 105, 161)) / 255.0
    : (k < 0.54 ? vec3(208, 220, 255) : k < 0.86 ? vec3(124, 218, 255) : vec3(116, 244, 204)) / 255.0;
  point.link = point.alpha > 0.04 ? min(1.0, point.alpha * 2.2) : 0.0;
  return point;
}
`;

const STARS = `
layout(location = 0) in vec4 aPoint;
struct Dot { vec2 at; float alpha; float radius; float halo; vec3 color; float link; };
Dot getDot() {
  Dot point;
  float z = aPoint.z;
  point.at = aPoint.xy + vec2(9.0 * sin(0.19 * uTime + aPoint.w), 13.0 * cos(0.24 * uTime + aPoint.w));
  vec2 away = point.at - uPointer.xy;
  float push = uPointer.z * exp(-min(60.0, dot(away, away) / 16400.0));
  point.at += push * away * 0.5;
  point.radius = 0.48 + 0.98 * z + 1.6 * push;
  point.alpha = (0.24 + 0.32 * z + 0.13 * sin(aPoint.w + 1.3 * uTime)) * mix(1.0, 0.75, uLight);
  point.halo = 0.0;
  point.color = uLight > 0.5 ? vec3(46, 121, 200) / 255.0 : (z > 0.79 ? vec3(131, 234, 255) : vec3(144, 186, 255)) / 255.0;
  point.link = 1.0;
  return point;
}
`;

const DOT_VERTEX = `
flat out vec4 vColor;
flat out vec3 vShape;
void main() {
  Dot point = getDot();
  float reach = point.radius * (point.halo > 0.5 ? 2.6 : 1.0) * uDpr;
  gl_Position = point.alpha > 0.005 ? place(point.at) : vec4(2.0, 2.0, 0.0, 1.0);
  gl_PointSize = reach * 2.0 + 2.0;
  vColor = vec4(point.color, point.alpha);
  vShape = vec3(reach + 1.0, point.radius * uDpr, point.halo);
}`;

const DOT_FRAGMENT = `#version 300 es
precision highp float;
flat in vec4 vColor;
flat in vec3 vShape;
out vec4 color;
void main() {
  float away = length(gl_PointCoord - 0.5) * 2.0 * vShape.x;
  float shape = clamp(vShape.y + 0.5 - away, 0.0, 1.0);
  shape = max(shape, vShape.z * 0.14 * clamp(vShape.x - 0.5 - away, 0.0, 1.0));
  float alpha = vColor.a * shape;
  color = vec4(vColor.rgb * alpha, alpha);
}`;

/** A line from the pointer to every dot nearby. */
const LINK_VERTEX = `
out float vSide;
flat out vec4 vColor;
void main() {
  Dot point = getDot();
  vec2 line = point.at - uPointer.xy;
  float size = length(line);
  float near = 1.0 - size / linkReach();
  float alpha = uPointer.z * near * point.link * mix(0.48, 0.38, uLight);
  float side = float(gl_VertexID % 2) * 2.0 - 1.0;
  float width = 0.5 + 0.5 / uDpr;
  vec2 across = size > 0.01 ? vec2(-line.y, line.x) / size : vec2(0.0);
  gl_Position = near > 0.0 && alpha > 0.01 && point.alpha > 0.005
    ? place(uPointer.xy + line * float(gl_VertexID / 2) + across * side * width)
    : vec4(2.0, 2.0, 0.0, 1.0);
  vSide = side * width;
  vColor = vec4(linkColor(), alpha);
}`;

const LINE_FRAGMENT = `${FRAME}
uniform float uHalfWidth;
in float vSide;
flat in vec4 vColor;
out vec4 color;
void main() {
  float alpha = vColor.a * clamp((uHalfWidth - abs(vSide)) * uDpr + 0.5, 0.0, 1.0);
  color = vec4(vColor.rgb * alpha, alpha);
}`;

const RIBBON = `
float heightAt(float x, float k) {
  float u = x / uSize.x;
  float y = uSize.y * (isSmall() ? 0.81 : 0.834) + (k - 0.5) * uSize.y * 0.128
    + uSize.y * (0.062 * sin(6.6 * u + 0.49 * uTime + 2.8 * k) + 0.044 * cos(10.0 * u - 0.29 * uTime - 3.7 * k) + 0.028 * sin(4.0 * u + 0.42 * uTime))
    - uSize.y * 0.13 * u * u * u * u;
  vec2 away = vec2(x, y) - uPointer.xy;
  y += uPointer.z * exp(-min(60.0, away.x * away.x / 37000.0)) * (clamp(-away.y * 0.56, -100.0, 100.0) + 22.0 * sin(3.0 * uTime + 11.0 * u - 4.0 * k));
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    float age = uRipples[i].z;
    if (age < 0.0) continue;
    float delta = distance(vec2(x, y), uRipples[i].xy) - age * 260.0;
    y += 36.0 * (1.0 - age) * exp(-min(60.0, delta * delta / 1900.0)) * sin(delta * 0.078);
  }
  return y;
}
vec3 ribbonColor(float u) {
  vec3 a = mix(vec3(51, 94, 219), vec3(59, 130, 246), uLight);
  vec3 b = mix(vec3(44, 166, 255), vec3(21, 124, 188), uLight);
  vec3 c = mix(vec3(79, 255, 233), vec3(0, 149, 174), uLight);
  vec3 d = mix(vec3(68, 114, 255), vec3(62, 96, 211), uLight);
  return (u < 0.46 ? mix(a, b, max(0.0, u) / 0.46) : u < 0.75 ? mix(b, c, (u - 0.46) / 0.29) : mix(c, d, min(1.0, (u - 0.75) / 0.25))) / 255.0;
}
float dimming() { return 1.0 - 0.63 * clamp(uScroll / uSize.y, 0.0, 1.0); }
`;

const RIBBON_VERTEX = `
out float vSide;
flat out vec4 vColor;
void main() {
  float k = float(gl_InstanceID) / (uRows - 1.0);
  float x = -5.0 + float(gl_VertexID / 2) * uStep;
  float side = float(gl_VertexID % 2) * 2.0 - 1.0;
  float width = 0.42 + 0.5 / uDpr;
  vec2 at = vec2(x, heightAt(x, k));
  vec2 along = normalize(vec2(uStep, heightAt(x + uStep, k) - at.y));
  gl_Position = place(at + vec2(-along.y, along.x) * side * width);
  vSide = side * width;
  vColor = vec4(ribbonColor(x / uSize.x), (0.13 + 0.23 * (0.5 + 0.5 * cos(7.0 * k + uTime))) * dimming() * mix(1.0, 0.63, uLight));
}`;

const RIBBON_DOT_VERTEX = `
flat out vec4 vColor;
flat out vec3 vShape;
void main() {
  float row = float(gl_InstanceID) * 4.0;
  float n = float(gl_VertexID) * 4.0;
  float x = -5.0 + n * uStep;
  float radius = (0.57 + 0.68 * (0.5 + 0.5 * sin(row + n * 0.52 - 1.6 * uTime))) * uDpr;
  gl_Position = place(vec2(x, heightAt(x, row / (uRows - 1.0))));
  gl_PointSize = radius * 2.0 + 2.0;
  vShape = vec3(radius + 1.0, radius, 0.0);
  vColor = vec4(ribbonColor(x / uSize.x), dimming() * mix(0.84, 0.61, uLight));
}`;

/** The light around the pointer, and the rings after a click. */
const RING_VERTEX = `
flat out vec4 vRing;
out vec2 vAway;
void main() {
  int i = gl_InstanceID;
  vec3 ring = i == 0 ? uPointer : uRipples[i - 1].xyz;
  float radius = i == 0 ? 240.0 : max(0.0, ring.z) * 260.0;
  float reach = radius + (i == 0 ? 0.0 : 2.0);
  vec2 corner = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0;
  float strength = i == 0 ? ring.z * mix(0.26, 0.25, uLight) : 0.55 * (1.0 - ring.z) * (1.0 - ring.z);
  vAway = corner * reach;
  vRing = vec4(float(i), radius, strength, uLight);
  gl_Position = ring.z > (i == 0 ? 0.01 : 0.0) ? place(ring.xy + vAway) : vec4(2.0, 2.0, 0.0, 1.0);
}`;

const RING_FRAGMENT = `${FRAME}
flat in vec4 vRing;
in vec2 vAway;
out vec4 color;
void main() {
  float away = length(vAway);
  bool isGlow = vRing.x < 0.5;
  float shape = isGlow ? max(0.0, 1.0 - away / vRing.y) : clamp((0.7 - abs(away - vRing.y)) * uDpr + 0.5, 0.0, 1.0);
  vec3 tint = isGlow
    ? mix(vec3(32, 158, 255), vec3(54, 148, 251), vRing.w) / 255.0 * shape
    : mix(vec3(104, 218, 255), vec3(36, 104, 199), vRing.w) / 255.0;
  float alpha = shape * vRing.z;
  color = vec4(tint * alpha, alpha);
}`;

export interface GlBackground {
  resize: (state: BgSceneState, dpr: number) => void;
  paint: (state: BgSceneState, isLight: boolean, share: number) => void;
}

/** Gives back `null` where WebGL 2 is missing or would run without a graphics card. */
export function createGlBackground(canvas: HTMLCanvasElement, state: BgSceneState): GlBackground | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;

  const build = (vertex: string, fragment: string) => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, COMMON + vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
  };
  const sources = [
    [CLOUD + DOT_VERTEX, DOT_FRAGMENT],
    [CLOUD + LINK_VERTEX, LINE_FRAGMENT],
    [STARS + DOT_VERTEX, DOT_FRAGMENT],
    [STARS + LINK_VERTEX, LINE_FRAGMENT],
    [RIBBON + RIBBON_VERTEX, LINE_FRAGMENT],
    [RIBBON + RIBBON_DOT_VERTEX, DOT_FRAGMENT],
    [RING_VERTEX, RING_FRAGMENT],
  ];
  // All are handed over first, so that the graphics card prepares them side by side.
  const built = sources.map(([vertex, fragment]) => build(vertex, fragment));
  if (built.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) {
    if (import.meta.env.DEV) {
      built.forEach((program) => {
        const shaders = gl.getAttachedShaders(program) ?? [];
        console.error('[background]', gl.getProgramInfoLog(program), ...shaders.map((shader) => gl.getShaderInfoLog(shader)));
      });
    }
    return null;
  }
  const [cloud, cloudLinks, stars, starLinks, ribbon, ribbonDots, rings] = built;
  // Two vec4 for the view, one for the look, and one for every ring.
  const frame = new Float32Array(4 * (3 + MAX_RIPPLES));
  const frameBuffer = gl.createBuffer();
  gl.bindBuffer(gl.UNIFORM_BUFFER, frameBuffer);
  gl.bufferData(gl.UNIFORM_BUFFER, frame.byteLength, gl.DYNAMIC_DRAW);
  gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, frameBuffer);
  built.forEach((program) => {
    const block = gl.getUniformBlockIndex(program, 'Frame');
    if (block !== gl.INVALID_INDEX) gl.uniformBlockBinding(program, block, 0);
  });
  for (const [program, halfWidth] of [[cloudLinks, 0.5], [starLinks, 0.5], [ribbon, 0.42]] as const) {
    gl.useProgram(program);
    gl.uniform1f(gl.getUniformLocation(program, 'uHalfWidth'), halfWidth);
  }

  /** The same points twice: once as dots, and once with a line for each of them. */
  const createPoints = (sizes: number[]) => {
    const buffer = gl.createBuffer();
    const stride = sizes.reduce((sum, size) => sum + size, 0) * 4;
    const [dots, links] = [0, 1].map((divisor) => {
      const array = gl.createVertexArray();
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      let offset = 0;
      sizes.forEach((size, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, offset);
        gl.vertexAttribDivisor(i, divisor);
        offset += size * 4;
      });
      return array;
    });
    return {
      dots,
      links,
      fill: (values: number[]) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
      },
    };
  };
  const cloudPoints = createPoints([4, 1]);
  const starPoints = createPoints([4]);
  const empty = gl.createVertexArray();
  cloudPoints.fill(state.cloud.flatMap(({ x, y, z, k, phase }) => [x, y, z, k, phase]));

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  let ratio = 1;

  return {
    resize: ({ stars: list }, dpr) => {
      ratio = dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
      starPoints.fill(list.flatMap(({ x0, y0, z, phase }) => [x0, y0, z, phase]));
    },
    paint: ({ w, h, clock, scrollY, pointer, waves, stars: list }, isLight, share) => {
      const isSmall = w < 681;
      const [rows, step] = [isSmall ? 22 : 34, Math.max(5, w / 225)];
      const samples = Math.ceil((w + 5) / step) + 2;
      frame.set([w, h, ratio, clock / 1000, pointer.x, pointer.y, pointer.energy > 0.005 ? pointer.energy : 0, scrollY, isLight ? 1 : 0, step, rows, 0]);
      for (let i = 0; i < MAX_RIPPLES; i++) {
        const wave = waves[i];
        const age = wave ? (clock - wave.start) / RIPPLE_TIME : -1;
        frame.set([wave?.x ?? 0, wave?.y ?? 0, age < 1 ? age : -1, 0], 12 + i * 4);
      }
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, frame);
      const bind = (program: WebGLProgram, array: WebGLVertexArrayObject) => {
        gl.useProgram(program);
        gl.bindVertexArray(array);
      };
      const isPointing = pointer.energy > 0.01;
      const cloudCount = Math.round(Math.min(state.cloud.length, 900 + w * 0.73) * share);

      gl.clear(gl.COLOR_BUFFER_BIT);
      if (isPointing || waves.length > 0) {
        bind(rings, empty);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1 + MAX_RIPPLES);
      }
      if (isPointing) {
        bind(cloudLinks, cloudPoints.links);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, cloudCount);
        bind(starLinks, starPoints.links);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length);
      }
      bind(cloud, cloudPoints.dots);
      gl.drawArrays(gl.POINTS, 0, cloudCount);
      bind(stars, starPoints.dots);
      gl.drawArrays(gl.POINTS, 0, list.length);
      bind(ribbon, empty);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, samples * 2, rows);
      bind(ribbonDots, empty);
      gl.drawArraysInstanced(gl.POINTS, 0, Math.ceil(samples / 4), Math.ceil(rows / 4));
    },
  };
}
