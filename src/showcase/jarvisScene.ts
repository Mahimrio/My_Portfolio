import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  TorusGeometry,
  Vector3,
} from 'three';
import {
  approach,
  ball,
  box,
  breathe,
  createGlow,
  createLights,
  cylinder,
  mix,
  Model,
  Paint,
  type Theme,
} from './kit';
import type { SceneFactory } from './stage';

type Protocol = 'standby' | 'listening' | 'thinking' | 'speaking';

const PROTOCOLS: readonly Protocol[] = ['standby', 'listening', 'thinking', 'speaking'];
const EQ_COUNT = 12;
const DOT_COUNT = 128;

const PROTOCOL_INFO: Record<Protocol, { lead: string; text: string; tone: 'calm' | 'warn' | 'alert'; color: string; meter: number }> = {
  standby: {
    lead: 'Standby',
    text: 'Silent boot · Say "Hey Jarvis" or click core',
    tone: 'calm',
    color: '#3b82f6',
    meter: 0.16,
  },
  listening: {
    lead: 'Listening',
    text: 'openWakeWord active · Recording 16 kHz PCM',
    tone: 'calm',
    color: '#38bdf8',
    meter: 0.45,
  },
  thinking: {
    lead: 'Routing LLM',
    text: 'Groq Llama 3.3 70B · GPT-OSS 120B · Tool calls',
    tone: 'warn',
    color: '#f59e0b',
    meter: 0.72,
  },
  speaking: {
    lead: 'Speaking',
    text: 'Pocket TTS cloned voice · Audio-reactive HUD',
    tone: 'alert',
    color: '#ff6018',
    meter: 0.96,
  },
};

/**
 * JARVIS AI — Holographic Neural Core & Voice Loop 3D Showcase.
 * Click the orb to cycle protocol states, or trigger "Hey Jarvis" to play through
 * the full offline voice loop (Listening -> Thinking -> Speaking -> Standby).
 */
const createJarvisScene: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 6.8, [-5, 9, 5.5]);
  root.add(lights.group);

  // ─── Circular Holographic Projector Plinth ────────────────────────────────
  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.6 });
  const deck = paint.coat(['#13223e', '#d9e5f5'], { roughness: 0.82 });
  const dark = paint.coat(['#0c1628', '#22314b'], { roughness: 0.36 });
  const metal = paint.coat(['#9db4dc', '#aebfd9'], { roughness: 0.26, metalness: 0.72 });
  const trim = paint.coat(['#4a6aa6', '#9db5da'], { roughness: 0.48 });

  const plinth = new Model();
  plinth.add(cylinder(4.6, 4.9, 0.42, 48), slab, { at: [0, -0.22, 0] });
  plinth.add(cylinder(4.2, 4.35, 0.08, 48), deck, { at: [0, 0.02, 0] });
  plinth.add(cylinder(2.65, 2.85, 0.14, 36), dark, { at: [0, 0.11, 0] });
  plinth.add(cylinder(1.85, 2.15, 0.16, 36), metal, { at: [0, 0.24, 0] });
  plinth.add(cylinder(1.5, 1.62, 0.08, 36), dark, { at: [0, 0.34, 0] });
  // 4 outer anchor pylons
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    plinth.add(box(0.32, 0.56, 0.32, 0.03), dark, { at: [Math.cos(a) * 3.35, 0.32, Math.sin(a) * 3.35] });
    plinth.add(box(0.18, 0.08, 0.18, 0.015), trim, { at: [Math.cos(a) * 3.35, 0.62, Math.sin(a) * 3.35] });
  }
  await breathe();
  root.add(plinth.build());

  // Emitter base halo ring + upward holographic light column
  const baseRingMat = new MeshBasicMaterial({
    color: '#3b82f6',
    transparent: true,
    opacity: 0.65,
    toneMapped: false,
    depthWrite: false,
  });
  const baseRing = new Mesh(new TorusGeometry(1.72, 0.032, 10, 64), baseRingMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.38;
  const beamMat = new MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.09,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
  });
  const beam = new Mesh(new CylinderGeometry(1.2, 1.48, 2.0, 32, 1, true), beamMat);
  beam.position.y = 1.35;
  beam.renderOrder = 3;
  root.add(baseRing, beam);

  // 12 circular audio-equalizer bars around the emitter base
  const eqMat = new MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
  const eqGeo = box(0.12, 1, 0.12, 0.02);
  const eqBars: Mesh[] = [];
  for (let i = 0; i < EQ_COUNT; i++) {
    const a = (i / EQ_COUNT) * Math.PI * 2;
    const bar = new Mesh(eqGeo, eqMat);
    bar.position.set(Math.cos(a) * 2.28, 0.28, Math.sin(a) * 2.28);
    bar.rotation.y = -a;
    root.add(bar);
    eqBars.push(bar);
  }
  await breathe();

  // ─── Central 3D Fibonacci Particle Orb & Arc-Reactor Core ─────────────────
  const orbGroup = new Group();
  orbGroup.position.y = 2.08;

  const coreMat = new MeshStandardMaterial({
    color: '#3b82f6',
    emissive: '#3b82f6',
    emissiveIntensity: 1.05,
    roughness: 0.2,
    metalness: 0.6,
    transparent: true,
    opacity: 0.85,
  });
  const innerCore = new Mesh(new IcosahedronGeometry(0.54, 1), coreMat);
  const coreGlow = createGlow('#3b82f6', 2.8, 0.62);
  orbGroup.add(innerCore, coreGlow);

  // Fibonacci sphere instanced dot cloud (single draw call!)
  const dotMat = new MeshBasicMaterial({ color: '#7dd3fc', toneMapped: false });
  const dotCloud = new InstancedMesh(ball(0.044, 8), dotMat, DOT_COUNT);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const dummy = new Object3D();
  const baseRadius = 1.08;
  const dotDirs: Vector3[] = [];
  for (let i = 0; i < DOT_COUNT; i++) {
    const y = 1 - (i / (DOT_COUNT - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const dir = new Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);
    dotDirs.push(dir);
    dummy.position.copy(dir).multiplyScalar(baseRadius);
    dummy.updateMatrix();
    dotCloud.setMatrixAt(i, dummy.matrix);
  }
  dotCloud.instanceMatrix.needsUpdate = true;
  orbGroup.add(dotCloud);

  // 3 tilted counter-rotating gyroscopic HUD rings
  const ringMatA = new MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.72, toneMapped: false });
  const ringMatB = new MeshBasicMaterial({ color: '#ff6018', transparent: true, opacity: 0.48, toneMapped: false });
  const ringA = new Mesh(new TorusGeometry(1.42, 0.02, 10, 64), ringMatA);
  const ringB = new Mesh(new TorusGeometry(1.64, 0.016, 10, 64), ringMatB);
  const ringC = new Mesh(new TorusGeometry(1.88, 0.014, 10, 64), ringMatA);
  ringB.rotation.x = 0.72;
  ringC.rotation.y = 0.9;
  orbGroup.add(ringA, ringB, ringC);

  // Invisible click sphere around orb
  const orbTarget = new Mesh(ball(1.5, 12), new MeshBasicMaterial({ visible: false }));
  orbGroup.add(orbTarget);
  root.add(orbGroup);

  // 4 Orbiting module satellites (Voice, OS IPC, LLM, Search)
  const satMat = new MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 1.0,
    roughness: 0.2,
    metalness: 0.55,
  });
  const satellites = Array.from({ length: 4 }, () => {
    const g = new Group();
    const body = new Mesh(new IcosahedronGeometry(0.14, 0), satMat);
    const halo = createGlow('#38bdf8', 0.62, 0.75);
    g.add(body, halo);
    root.add(g);
    return { g, halo };
  });

  addLabel('Neural Core', new Vector3(0, 3.62, 0), 'showcase-label--dot');
  addLabel('Pocket TTS', new Vector3(-2.65, 1.05, 1.9), 'showcase-label--dot');
  addLabel('OS Agent', new Vector3(2.65, 1.05, -1.9), 'showcase-label--dot');

  // ─── Protocol State Machine ───────────────────────────────────────────────
  let protocol: Protocol = 'standby';
  let offlineVoice = true;
  let wakeTimer = 0; // > 0 runs automatic Listening -> Thinking -> Speaking -> Standby demo
  let isHovered = false;
  let pulseScale = 1;
  let lastKey = '';
  const tmpColor = new Color();
  const tmpMat = new Matrix4();

  const applyReport = () => {
    const key = `${protocol}|${offlineVoice}`;
    if (key === lastKey) return;
    lastKey = key;
    const info = PROTOCOL_INFO[protocol];
    const modeTag = offlineVoice ? 'Offline loop ON' : 'Browser fallback';
    report({
      lead: info.lead,
      text: `${info.text} · ${modeTag}`,
      tone: info.tone,
      meter: info.meter,
      active: offlineVoice ? ['offline'] : [],
    });
  };

  applyReport();

  return {
    root,
    view: {
      center: new Vector3(0, 1.82, 0),
      width: 9.8,
      height: 5.5,
      azimuth: 0.42,
      polar: 1.08,
    },
    targets: [orbTarget],
    setTheme: (next: Theme) => {
      paint.setTheme(next);
      lights.setTheme(next);
    },
    hover: (hit) => {
      isHovered = Boolean(hit);
    },
    press: () => {
      wakeTimer = 0;
      const next = (PROTOCOLS.indexOf(protocol) + 1) % PROTOCOLS.length;
      protocol = PROTOCOLS[next];
      applyReport();
    },
    command: (name) => {
      if (name === 'wake') {
        wakeTimer = 6.5;
        protocol = 'listening';
      } else if (name === 'protocol') {
        wakeTimer = 0;
        const next = (PROTOCOLS.indexOf(protocol) + 1) % PROTOCOLS.length;
        protocol = PROTOCOLS[next];
      } else if (name === 'offline') {
        offlineVoice = !offlineVoice;
      }
      applyReport();
    },
    update: ({ time, delta, step }) => {
      if (wakeTimer > 0 && step > 0) {
        wakeTimer = Math.max(0, wakeTimer - step);
        if (wakeTimer > 4.7) protocol = 'listening';
        else if (wakeTimer > 3.2) protocol = 'thinking';
        else if (wakeTimer > 0.01) protocol = 'speaking';
        else protocol = 'standby';
        applyReport();
      }

      const info = PROTOCOL_INFO[protocol];
      tmpColor.set(info.color);
      coreMat.color.lerp(tmpColor, 1 - Math.exp(-5.5 * delta));
      coreMat.emissive.copy(coreMat.color);
      coreGlow.material.color.copy(coreMat.color);
      baseRingMat.color.copy(coreMat.color);
      dotMat.color.lerp(protocol === 'speaking' ? new Color('#ffedd5') : new Color('#bae6fd'), 1 - Math.exp(-5 * delta));
      eqMat.color.copy(coreMat.color);
      satMat.color.copy(offlineVoice ? new Color('#2ee6b6') : coreMat.color);
      satMat.emissive.copy(satMat.color);

      const spinBoost =
        protocol === 'thinking' ? 2.4 : protocol === 'speaking' ? 1.7 : protocol === 'listening' ? 1.15 : 0.45;

      // Audio-reactive swelling on speaking / pulsing on listening
      const waveAmp =
        protocol === 'speaking'
          ? 1 + Math.sin(time * 13) * 0.09 + Math.cos(time * 7.4) * 0.06
          : protocol === 'listening'
            ? 1 + Math.sin(time * 5.2) * 0.05
            : 1 + Math.sin(time * 1.8) * 0.02;

      pulseScale = approach(pulseScale, waveAmp * (isHovered ? 1.05 : 1), 10, delta);
      orbGroup.position.y = 2.08 + Math.sin(time * 1.6) * 0.08;
      innerCore.rotation.y += step * 0.65 * spinBoost;
      innerCore.rotation.x += step * 0.35 * spinBoost;
      innerCore.scale.setScalar(pulseScale);
      coreGlow.scale.setScalar(mix(2.4, 3.35, info.meter) * waveAmp);
      coreGlow.material.opacity = mix(0.45, 0.8, info.meter);

      // Rotate & breathe Fibonacci dot shell
      dotCloud.rotation.y += step * 0.32 * spinBoost;
      for (let i = 0; i < DOT_COUNT; i++) {
        const radial =
          baseRadius *
          pulseScale *
          (protocol === 'speaking'
            ? 1 + Math.sin(time * 11 + i * 0.65) * 0.08
            : protocol === 'thinking'
              ? 1 + Math.sin(time * 5.5 + i * 0.4) * 0.04
              : 1);
        const dir = dotDirs[i];
        tmpMat.makeTranslation(dir.x * radial, dir.y * radial, dir.z * radial);
        dotCloud.setMatrixAt(i, tmpMat);
      }
      dotCloud.instanceMatrix.needsUpdate = true;

      // Counter-rotating gyro HUD rings
      ringA.rotation.x += step * 0.5 * spinBoost;
      ringA.rotation.z += step * 0.35 * spinBoost;
      ringB.rotation.y -= step * 0.68 * spinBoost;
      ringB.rotation.z += step * 0.25 * spinBoost;
      ringC.rotation.x -= step * 0.38 * spinBoost;
      ringC.rotation.y += step * 0.45 * spinBoost;
      ringMatA.color.copy(coreMat.color);
      ringMatB.opacity = protocol === 'speaking' ? 0.9 : 0.42;

      beamMat.color.copy(coreMat.color);
      beamMat.opacity = mix(0.05, 0.14, info.meter);

      // Audio-equalizer bars
      eqBars.forEach((bar, i) => {
        const energy =
          protocol === 'speaking'
            ? 0.26 + Math.abs(Math.sin(time * 11 + i * 0.85)) * 0.95
            : protocol === 'listening'
              ? 0.22 + Math.abs(Math.sin(time * 5.2 + i * 0.6)) * 0.52
              : protocol === 'thinking'
                ? 0.2 + Math.abs(Math.sin(time * 7 + i * 1.1)) * 0.42
                : 0.14 + Math.abs(Math.sin(time * 1.8 + i * 0.5)) * 0.12;
        bar.scale.y = energy;
        bar.position.y = 0.12 + energy * 0.5;
      });

      // Orbiting satellites
      satellites.forEach(({ g, halo }, i) => {
        const a = time * (0.45 + spinBoost * 0.38) + (i / 4) * Math.PI * 2;
        const rad = 2.68 + Math.sin(time * 1.5 + i) * 0.08;
        g.position.set(Math.cos(a) * rad, 1.95 + Math.sin(time * 2.1 + i * 1.5) * 0.32, Math.sin(a) * rad);
        g.rotation.y = -a;
        halo.material.color.copy(satMat.color);
      });
    },
  };
};

export default createJarvisScene;
