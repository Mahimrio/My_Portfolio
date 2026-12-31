import { Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three';
import { approach, ball, box, breathe, createGlow, createLights, cylinder, mix, Model, Paint, Track, type Theme } from './kit';
import { createScreen, createSpark, MONO, SANS, write } from './props';
import type { SceneFactory } from './stage';

type Protocol = 'standby' | 'listening' | 'thinking' | 'speaking';
const PROTOCOLS: readonly Protocol[] = ['standby', 'listening', 'thinking', 'speaking'];
const DOTS = 720;
const BARS = 60;
const CORE = 2.05;

interface ProtocolInfo {
  lead: string;
  text: string;
  tone: 'calm' | 'warn' | 'alert';
  color: string;
  meter: number;
  spin: number;
  /** The parts that work in this state. */
  modules: readonly number[];
  /** What the screen says. */
  line: string;
}

const INFO: Record<Protocol, ProtocolInfo> = {
  standby: { lead: 'Standby', text: 'Silent boot · Say "Hey Jarvis" or click core', tone: 'calm', color: '#3b82f6', meter: 0.16, spin: 0.4, modules: [], line: 'Waiting for "Hey Jarvis"' },
  listening: { lead: 'Listening', text: 'openWakeWord active · Recording 16 kHz PCM', tone: 'calm', color: '#22b8f0', meter: 0.45, spin: 0.9, modules: [0], line: '"Open my project"' },
  thinking: { lead: 'Routing LLM', text: 'Groq Llama 3.3 70B · GPT-OSS 120B · Tool calls', tone: 'warn', color: '#f59e0b', meter: 0.72, spin: 2.6, modules: [1, 2], line: 'tool: launch_app' },
  speaking: { lead: 'Speaking', text: 'Pocket TTS cloned voice · Audio-reactive HUD', tone: 'alert', color: '#ff6018', meter: 0.96, spin: 1.4, modules: [3], line: '"Right away, sir."' },
};

/** The parts of the assistant, around the core. */
const MODULES = [
  { name: 'Wake word', angle: Math.PI * 0.79 },
  { name: 'LLM brain', angle: -Math.PI * 0.79 },
  { name: 'OS agent', angle: -Math.PI * 0.21 },
  { name: 'Pocket TTS', angle: Math.PI * 0.21 },
] as const;
const REACH = 3.35;

const createJarvisScene: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 6, [-4.5, 9, 6]);
  root.add(lights.group);

  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.6 });
  const deck = paint.coat(['#1d315c', '#dfe7f3'], { roughness: 0.7 });
  const plate = paint.coat(['#2a437a', '#eef3fa'], { roughness: 0.6 });
  const dark = paint.coat(['#101c34', '#2a3852'], { roughness: 0.36, metalness: 0.2 });
  const metal = paint.coat(['#9db4dc', '#aebfd9'], { roughness: 0.24, metalness: 0.72 });
  const light = paint.coat(['#c3d2ef', '#f7f9fd'], { roughness: 0.5 });
  const gold = paint.coat(['#f0b545', '#d99a26'], { roughness: 0.28, metalness: 0.75 });

  // ─── The round platform ───────────────────────────────────────────────────
  const base = new Model();
  base.add(cylinder(4.5, 4.7, 0.36, 72), slab, { at: [0, -0.2, 0] });
  base.add(cylinder(4.28, 4.34, 0.08, 72), deck, { at: [0, 0.01, 0] });
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    base.add(box(0.016, 0.006, 1.35, 0.001), dark, { at: [Math.sin(angle) * 3.4, 0.052, Math.cos(angle) * 3.4], turn: [0, angle, 0] });
  }
  base.add(cylinder(2.6, 2.7, 0.12, 72), dark, { at: [0, 0.1, 0] });
  base.add(cylinder(1.72, 1.95, 0.2, 72), metal, { at: [0, 0.24, 0] });
  base.add(cylinder(1.5, 1.58, 0.06, 72), dark, { at: [0, 0.36, 0] });
  // Copper coils and a glowing middle, like a reactor.
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    base.add(box(0.36, 0.13, 0.26, 0.03), gold, { at: [Math.sin(angle) * 1.12, 0.43, Math.cos(angle) * 1.12], turn: [0, angle, 0] });
    base.add(box(0.08, 0.15, 0.3, 0.02), dark, { at: [Math.sin(angle) * 1.12, 0.43, Math.cos(angle) * 1.12], turn: [0, angle, 0] });
  }
  base.add(new TorusGeometry(0.72, 0.05, 12, 56), metal, { at: [0, 0.42, 0], turn: [Math.PI / 2, 0, 0] });
  await breathe();

  const shine = new MeshBasicMaterial({ toneMapped: false });
  const shineSoft = new MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.75 });
  const lit = new Model();
  lit.add(cylinder(0.58, 0.58, 0.05, 48), shine, { at: [0, 0.41, 0] });
  lit.add(new TorusGeometry(1.64, 0.028, 10, 96), shine, { at: [0, 0.39, 0], turn: [Math.PI / 2, 0, 0] });
  lit.add(new TorusGeometry(4.31, 0.022, 8, 120), shineSoft, { at: [0, 0.05, 0], turn: [Math.PI / 2, 0, 0] });
  root.add(lit.build({ cast: false, receive: false }));

  // The voice, as a ring of bars.
  const barMaterial = new MeshBasicMaterial({ toneMapped: false });
  const bars = new InstancedMesh(box(0.075, 1, 0.13, 0.02), barMaterial, BARS);
  bars.frustumCulled = false;
  root.add(bars);
  await breathe();

  // ─── The orb ──────────────────────────────────────────────────────────────
  const orb = new Group();
  const coreMaterial = new MeshStandardMaterial({ roughness: 0.25, metalness: 0.2, emissiveIntensity: 1.15 });
  const core = new Mesh(ball(0.46, 36), coreMaterial);
  const coreGlow = createGlow('#3b82f6', 3, 0.7);
  const dotMaterial = new MeshBasicMaterial({ toneMapped: false });
  const dots = new InstancedMesh(ball(0.021, 6), dotMaterial, DOTS);
  dots.frustumCulled = false;
  // Points spread evenly over a ball, as on the app's own screen.
  const directions = Array.from({ length: DOTS }, (_, i) => {
    const y = 1 - (i / (DOTS - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    return new Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  });
  orb.add(core, coreGlow, dots);
  // Rings made of pieces, so that they read as instruments from every side.
  const ringMaterial = new MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.9 });
  const rings = [
    { radius: 1.42, thickness: 0.022, pieces: 3, share: 0.8, tilt: [1.25, 0.1], speed: 0.5 },
    { radius: 1.62, thickness: 0.014, pieces: 24, share: 0.5, tilt: [1.72, -0.25], speed: -0.35 },
    { radius: 1.8, thickness: 0.026, pieces: 2, share: 0.55, tilt: [1.4, 0.32], speed: 0.8 },
  ].map(({ radius, thickness, pieces, share, tilt, speed }) => {
    const model = new Model();
    const arc = (Math.PI * 2 * share) / pieces;
    const shape = new TorusGeometry(radius, thickness, 8, Math.max(4, Math.round(72 / pieces)), arc);
    for (let i = 0; i < pieces; i++) model.add(shape, ringMaterial, { turn: [0, 0, (i / pieces) * Math.PI * 2] });
    const spinner = model.build({ cast: false, receive: false });
    const holder = new Group();
    holder.rotation.set(tilt[0], tilt[1], 0);
    holder.add(spinner);
    orb.add(holder);
    return { spinner, speed };
  });
  const target = new Mesh(ball(1.6, 12), new MeshBasicMaterial({ visible: false }));
  orb.add(target);
  root.add(orb);
  await breathe();

  // ─── The parts ────────────────────────────────────────────────────────────
  const modules = MODULES.map(({ name, angle }, index) => {
    const [x, z] = [Math.sin(angle + Math.PI / 2) * REACH, Math.cos(angle + Math.PI / 2) * REACH];
    const at = (dx: number, y: number, dz = 0) => [x + dx, y, z + dz] as const;
    base.add(cylinder(0.56, 0.62, 0.14, 40), plate, { at: at(0, 0.11) });
    base.add(cylinder(0.46, 0.5, 0.07, 40), dark, { at: at(0, 0.2) });
    if (index === 0) {
      // A microphone.
      base.add(cylinder(0.2, 0.24, 0.05, 28), metal, { at: at(0, 0.26) });
      base.add(cylinder(0.03, 0.03, 0.34, 12), metal, { at: at(0, 0.44) });
      base.add(cylinder(0.16, 0.16, 0.24, 28), dark, { at: at(0, 0.76) });
      base.add(ball(0.16, 24), metal, { at: at(0, 0.89) });
      base.add(ball(0.16, 24), dark, { at: at(0, 0.64) });
      for (let i = 0; i < 4; i++) base.add(new TorusGeometry(0.162, 0.009, 6, 30), metal, { at: at(0, 0.68 + i * 0.06), turn: [Math.PI / 2, 0, 0] });
      base.add(new TorusGeometry(0.23, 0.018, 8, 28, Math.PI), metal, { at: at(0, 0.74), turn: [0, 0, Math.PI] });
    } else if (index === 1) {
      // A processor.
      base.add(box(0.66, 0.09, 0.66, 0.02), dark, { at: at(0, 0.54), turn: [0.5, 0, 0] });
      base.add(box(0.42, 0.13, 0.42, 0.02), metal, { at: at(0, 0.55), turn: [0.5, 0, 0] });
      base.add(box(0.1, 0.24, 0.1, 0.01), metal, { at: at(0, 0.34) });
      for (let i = 0; i < 6; i++) {
        const offset = -0.25 + i * 0.1;
        for (const side of [-1, 1]) {
          base.add(box(0.1, 0.02, 0.035, 0.005), gold, { at: at(side * 0.37, 0.54 - offset * 0.48, offset * 0.88), turn: [0.5, 0, 0] });
          base.add(box(0.035, 0.02, 0.1, 0.005), gold, { at: at(offset, 0.54 - side * 0.177, side * 0.325), turn: [0.5, 0, 0] });
        }
      }
    } else if (index === 2) {
      // A laptop that does what it is told.
      base.add(box(0.78, 0.04, 0.5, 0.015), light, { at: at(0, 0.26, 0.05) });
      base.add(box(0.66, 0.008, 0.24, 0.004), dark, { at: at(0, 0.283, -0.02) });
      base.add(box(0.78, 0.52, 0.03, 0.015), light, { at: at(0, 0.52, -0.26), turn: [-0.22, 0, 0] });
    } else {
      // A loudspeaker.
      base.add(box(0.5, 0.78, 0.4, 0.05), dark, { at: at(0, 0.62) });
      for (const [y, radius] of [[0.5, 0.17], [0.85, 0.09]]) {
        base.add(cylinder(radius, radius, 0.03, 32), metal, { at: at(0, y, 0.2), turn: [Math.PI / 2, 0, 0] });
        base.add(cylinder(radius * 0.8, radius * 0.45, 0.04, 32), dark, { at: at(0, y, 0.21), turn: [Math.PI / 2, 0, 0] });
        base.add(ball(radius * 0.34, 14), light, { at: at(0, y, 0.215) });
      }
    }
    const material = new MeshBasicMaterial({ toneMapped: false });
    const ring = new Mesh(new TorusGeometry(0.52, 0.022, 8, 56), material);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 0.21, z);
    const glow = createGlow('#38bdf8', 1.8, 0);
    glow.position.set(x, 0.65, z);
    root.add(ring, glow);
    const track = new Track([new Vector3(x * 0.84, 0.35, z * 0.84), new Vector3(x * 0.62, 1.0, z * 0.62), new Vector3(x * 0.38, CORE - 0.25, z * 0.38)]);
    const sparks = [0, 1, 2, 3].map(() => {
      const spark = createSpark(0.32);
      root.add(spark.group);
      return spark;
    });
    const label = addLabel(name, new Vector3(x, 1.32, z), 'showcase-label--dot');
    return { material, glow, track, sparks, label, power: 0 };
  });
  const angle = MODULES[2].angle + Math.PI / 2;
  const laptop = createScreen(0.72, 0.46, 260);
  laptop.mesh.position.set(Math.sin(angle) * REACH, 0.525, Math.cos(angle) * REACH - 0.24);
  laptop.mesh.rotation.x = -0.22;
  root.add(base.build(), laptop.mesh);
  await breathe();

  // What is being said, in front of the platform.
  const caption = createScreen(2.7, 0.46, 220);
  caption.mesh.position.set(0, 0.5, 3.45);
  caption.mesh.rotation.x = -0.42;
  caption.mesh.material.transparent = true;
  root.add(caption.mesh);

  // ─── State ────────────────────────────────────────────────────────────────
  let protocol: Protocol = 'standby';
  let isOfflineVoice = true;
  /** Seconds left of the voice loop that "Hey Jarvis" starts. */
  let loop = 0;
  let isHovered = false;
  let swell = 1;
  let spin = INFO.standby.spin;
  let turn = 0;
  const color = new Color(INFO.standby.color);
  const goal = new Color();
  const IDLE = new Color('#5f7fb8');
  const matrix = new Matrix4();

  const say = () => {
    const { lead, text, tone, meter, modules: working, line, color: ink1 } = INFO[protocol];
    report({ lead, text: `${text} · ${isOfflineVoice ? 'Offline loop ON' : 'Browser fallback'}`, tone, meter, active: isOfflineVoice ? ['offline'] : [] });
    modules.forEach((module, i) => (module.label.element.dataset.tone = working.includes(i) ? 'warn' : 'calm'));
    caption.draw((ink, w, h) => {
      ink.fillStyle = 'rgba(7, 16, 36, 0.92)';
      ink.beginPath();
      ink.roundRect(2, 2, w - 4, h - 4, h * 0.24);
      ink.fill();
      ink.strokeStyle = ink1;
      ink.lineWidth = 4;
      ink.stroke();
      write(ink, line, w / 2, h * 0.53, h * 0.36, '#ffffff', { align: 'center', font: protocol === 'thinking' ? MONO : SANS });
    });
    laptop.draw((ink, w, h) => {
      ink.fillStyle = '#0a1a36';
      ink.fillRect(0, 0, w, h);
      const isBusy = protocol === 'thinking';
      const isDone = protocol === 'speaking';
      if (isDone) {
        ink.fillStyle = '#f4f7fc';
        ink.fillRect(w * 0.12, h * 0.16, w * 0.76, h * 0.68);
        ink.fillStyle = '#3b82f6';
        ink.fillRect(w * 0.12, h * 0.16, w * 0.76, h * 0.13);
        write(ink, 'project', w * 0.5, h * 0.58, h * 0.17, '#1c2b4a', { align: 'center' });
      } else {
        write(ink, '> _', w * 0.09, h * 0.24, h * 0.16, '#59ece3', { font: MONO });
        if (isBusy) write(ink, 'launching…', w * 0.09, h * 0.5, h * 0.14, '#ffc65a', { font: MONO });
      }
    });
  };
  const change = (next: Protocol) => {
    if (next === protocol) return;
    protocol = next;
    say();
  };
  const advance = () => {
    loop = 0;
    change(PROTOCOLS[(PROTOCOLS.indexOf(protocol) + 1) % PROTOCOLS.length]);
  };
  say();

  return {
    root,
    view: { center: new Vector3(0, 1.2, 0), width: 10.6, height: 6.9, azimuth: 0, polar: 1.12 },
    targets: [target],
    setTheme: (next: Theme) => {
      paint.setTheme(next);
      lights.setTheme(next);
    },
    hover: (hit) => {
      isHovered = hit !== null;
    },
    press: (hit) => {
      if (hit) advance();
    },
    command: (name) => {
      if (name === 'wake') {
        loop = 7.5;
        change('listening');
      } else if (name === 'protocol') advance();
      else if (name === 'offline') {
        isOfflineVoice = !isOfflineVoice;
        say();
      }
    },
    update: ({ time, delta, step }) => {
      if (loop > 0) {
        loop = Math.max(0, loop - step);
        change(loop > 5.2 ? 'listening' : loop > 3.2 ? 'thinking' : loop > 0 ? 'speaking' : 'standby');
      }
      const info = INFO[protocol];
      color.lerp(goal.set(info.color), 1 - Math.exp(-5 * delta));
      for (const material of [shine, shineSoft, barMaterial, ringMaterial, coreMaterial]) material.color.copy(color);
      coreMaterial.emissive.copy(color);
      coreGlow.material.color.copy(color);
      dotMaterial.color.copy(color).lerp(goal.set(paint.theme === 'dark' ? '#e6f4ff' : '#1d4fa8'), paint.theme === 'dark' ? 0.55 : 0.3);
      spin = approach(spin, info.spin, 3, delta);
      turn += step * spin;

      const voice = protocol === 'speaking' ? 0.5 + 0.5 * Math.sin(time * 9) * Math.cos(time * 3.7) : 0;
      swell = approach(swell, (isHovered ? 1.06 : 1) + voice * 0.1, 10, delta);
      orb.position.y = CORE + Math.sin(time * 1.5) * 0.06;
      core.scale.setScalar(swell * (1 + voice * 0.12));
      coreGlow.scale.setScalar(2.5 + info.meter + voice * 0.6);
      dots.rotation.y = turn * 0.4;
      for (let i = 0; i < DOTS; i++) {
        const { x, y, z } = directions[i];
        let reach = 1.08 * swell;
        if (protocol === 'speaking') reach += Math.sin(y * 9 - time * 12) * 0.07 * (0.4 + voice);
        else if (protocol === 'listening') reach += Math.sin(y * 5 + time * 5) * 0.035;
        else if (protocol === 'thinking') reach += Math.sin(x * 6 + time * 4) * Math.cos(z * 6 - time * 3) * 0.12;
        dots.setMatrixAt(i, matrix.makeTranslation(x * reach, y * reach, z * reach));
      }
      dots.instanceMatrix.needsUpdate = true;
      rings.forEach(({ spinner, speed }) => (spinner.rotation.z = turn * speed));

      for (let i = 0; i < BARS; i++) {
        const around = (i / BARS) * Math.PI * 2;
        const wave = Math.abs(Math.sin(i * 0.9 + time * 7) * Math.cos(i * 0.37 - time * 4.3));
        const height = protocol === 'speaking' ? 0.12 + wave * 0.62 : protocol === 'listening' ? 0.08 + wave * 0.34 : protocol === 'thinking' ? 0.08 + (((i / BARS) * 3 - time * 0.9) % 1 + 1) % 1 * 0.26 : 0.06;
        const [sin, cos] = [Math.sin(around), Math.cos(around)];
        matrix.set(cos, 0, sin, sin * 2.28, 0, height, 0, 0.16 + height / 2, -sin, 0, cos, cos * 2.28, 0, 0, 0, 1);
        bars.setMatrixAt(i, matrix);
      }
      bars.instanceMatrix.needsUpdate = true;

      modules.forEach((module, i) => {
        const isWorking = info.modules.includes(i);
        module.power = approach(module.power, isWorking ? 1 : 0, 5, delta);
        module.material.color.copy(IDLE).lerp(color, module.power);
        module.glow.material.color.copy(color);
        module.glow.material.opacity = module.power * (0.4 + 0.15 * Math.sin(time * 5));
        module.sparks.forEach((spark, k) => {
          // Listening sends to the core. Everything else gets its orders from it.
          const share = (time * 0.75 + k / module.sparks.length) % 1;
          spark.show(module.power * Math.min(1, Math.sin(share * Math.PI) * 1.6));
          spark.tint(color);
          module.track.at((i === 0 ? share : 1 - share) * module.track.length, spark.group.position);
        });
      });
      shineSoft.opacity = mix(0.45, 0.95, info.meter);
    },
  };
};

export default createJarvisScene;
