import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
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
  Track,
  type Theme,
} from './kit';
import type { SceneFactory } from './stage';

interface ServiceRack {
  index: number;
  name: string;
  shortName: string;
  z: number;
  faulted: boolean;
  faultLevel: number;
  group: Group;
  target: Mesh;
  ledMat: MeshBasicMaterial;
  beaconMat: MeshBasicMaterial;
  beaconGlow: ReturnType<typeof createGlow>;
  ringMat: MeshBasicMaterial;
  ring: Mesh;
  label: { element: HTMLElement; position: Vector3 };
  track: Track;
  pulses: ReturnType<typeof createGlow>[];
}

const RACK_SPECS = [
  { name: 'API Gateway', shortName: 'API', z: -2.1, initiallyFaulted: false },
  { name: 'Checkout DB', shortName: 'DB', z: 0, initiallyFaulted: true },
  { name: 'Tea-Cache', shortName: 'Cache', z: 2.1, initiallyFaulted: false },
] as const;

const RACK_X = -3.6;
const PR_X = 3.7;

/**
 * DuiPata — CHA-BAGAN OPS AI 3D Showcase.
 * 3 clickable microservice racks send telemetry into a bounded Safety Chain core
 * with Groq -> Ollama/Rules failover and L0 Kill Switch, releasing a field-exact
 * GitOps revert PR + Saga verification on the right.
 */
const createOpsScene: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 7.2, [-5, 9, 5.5]);
  root.add(lights.group);

  // ─── Diorama Base & Telemetry Conduits ────────────────────────────────────
  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.62 });
  const deck = paint.coat(['#162646', '#d9e5f5'], { roughness: 0.85 });
  const pathStone = paint.coat(['#22375f', '#eff4fc'], { roughness: 0.72 });
  const trim = paint.coat(['#4a6aa6', '#9db5da'], { roughness: 0.55 });
  const chassis = paint.coat(['#1a2b49', '#384c6e'], { roughness: 0.42, metalness: 0.48 });
  const concrete = paint.coat(['#8ba3cb', '#f4f7fc'], { roughness: 0.58 });
  const dark = paint.coat(['#0f1b30', '#23324d'], { roughness: 0.38 });
  const metal = paint.coat(['#9db4dc', '#aebfd9'], { roughness: 0.28, metalness: 0.65 });
  const conduitCoat = paint.coat(['#355b99', '#8fb1e3'], { roughness: 0.44, metalness: 0.25 });

  const base = new Model();
  base.add(box(11.4, 0.46, 8.2, 0.2), slab, { at: [0, -0.25, 0] });
  base.add(box(10.8, 0.06, 7.6, 0.04), deck, { at: [0, 0.01, 0] });
  base.add(box(8.8, 0.025, 1.35, 0.01), pathStone, { at: [0.05, 0.052, 0] });
  base.add(box(1.6, 0.025, 6.2, 0.01), pathStone, { at: [RACK_X, 0.052, 0] });
  for (const spec of RACK_SPECS) {
    base.add(box(2.6, 0.022, 0.09, 0.006), conduitCoat, {
      at: [RACK_X + 1.45, 0.056, spec.z * 0.48],
      turn: [0, Math.atan2(spec.z * 0.88, 2.6), 0],
    });
  }
  base.add(box(2.6, 0.028, 0.14, 0.008), conduitCoat, { at: [1.85, 0.058, 0] });
  base.add(box(2.6, 0.016, 0.04, 0.004), metal, { at: [1.85, 0.072, -0.05] });
  base.add(box(2.6, 0.016, 0.04, 0.004), metal, { at: [1.85, 0.072, 0.05] });
  for (const sx of [-5.35, 5.35]) {
    base.add(box(0.08, 0.03, 7.4, 0.008), trim, { at: [sx, 0.055, 0] });
  }
  await breathe();
  root.add(base.build());

  // ─── Left Zone: 3 Clickable Microservice Racks ────────────────────────────
  const hitMaterial = new MeshBasicMaterial({ visible: false });
  const racks: ServiceRack[] = [];

  for (const [index, spec] of RACK_SPECS.entries()) {
    await breathe();
    const group = new Group();
    group.position.set(RACK_X, 0.06, spec.z);

    const cabinet = new Model();
    cabinet.add(box(1.42, 0.1, 1.38, 0.025), concrete, { at: [0, 0.05, 0] });
    cabinet.add(box(1.02, 1.56, 1.04, 0.035), chassis, { at: [-0.04, 0.88, 0] });
    cabinet.add(box(1.12, 0.09, 1.14, 0.02), trim, { at: [-0.04, 1.7, 0] });
    // Front ventilation ribs
    for (let r = 0; r < 5; r++) {
      cabinet.add(box(0.04, 0.05, 0.72, 0.006), dark, { at: [0.48, 0.34 + r * 0.24, 0] });
    }
    // Roof telemetry antenna
    cabinet.add(cylinder(0.02, 0.026, 0.42, 10), metal, { at: [-0.04, 1.95, 0] });

    const ledMat = new MeshBasicMaterial({ toneMapped: false });
    const ledBar = new Mesh(box(0.04, 1.12, 0.09, 0.006), ledMat);
    ledBar.position.set(0.49, 0.88, -0.34);

    const beaconMat = new MeshBasicMaterial({ toneMapped: false });
    const beacon = new Mesh(ball(0.078, 16), beaconMat);
    beacon.position.set(-0.04, 2.2, 0);

    const beaconGlow = createGlow('#ff4257', 0.9, 0.85);
    beaconGlow.position.copy(beacon.position);

    const ringMat = new MeshBasicMaterial({ transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false });
    const ring = new Mesh(new TorusGeometry(0.86, 0.02, 8, 44), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.03, 0);
    ring.renderOrder = 3;

    const target = new Mesh(box(1.65, 2.2, 1.55), hitMaterial);
    target.position.set(0, 1.05, 0);
    target.userData.rackIndex = index;

    group.add(cabinet.build(), ledBar, beacon, beaconGlow, ring, target);
    root.add(group);

    const label = addLabel(spec.shortName, new Vector3(RACK_X - 0.04, 2.52, spec.z), 'showcase-label--dot');

    const track = new Track([
      new Vector3(RACK_X + 0.68, 0.16, spec.z),
      new Vector3(RACK_X + 1.85, 0.16, spec.z * 0.45),
      new Vector3(-1.12, 0.16, spec.z * 0.18),
    ]);
    const pulses = Array.from({ length: 4 }, () => {
      const p = createGlow('#2ee6b6', 0.34, 0.9);
      root.add(p);
      return p;
    });

    racks.push({
      index,
      name: spec.name,
      shortName: spec.shortName,
      z: spec.z,
      faulted: spec.initiallyFaulted,
      faultLevel: spec.initiallyFaulted ? 1 : 0,
      group,
      target,
      ledMat,
      beaconMat,
      beaconGlow,
      ringMat,
      ring,
      label,
      track,
      pulses,
    });
  }

  await breathe();
  // ─── Center Zone: Bounded Safety Chain Core ───────────────────────────────
  const coreGroup = new Group();
  const plinth = new Model();
  plinth.add(cylinder(1.42, 1.58, 0.15, 8), dark, { at: [0, 0.095, 0] });
  plinth.add(cylinder(1.16, 1.28, 0.16, 8), concrete, { at: [0, 0.25, 0] });
  plinth.add(cylinder(0.86, 0.96, 0.08, 8), trim, { at: [0, 0.37, 0] });
  // 4 Safety Chain guard pillars (Recency, Blast Radius, Action Ladder, Kill Switch)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    plinth.add(cylinder(0.06, 0.075, 0.98, 8), metal, { at: [Math.cos(a) * 1.02, 0.82, Math.sin(a) * 1.02] });
    plinth.add(box(0.18, 0.1, 0.18, 0.015), dark, { at: [Math.cos(a) * 1.02, 1.32, Math.sin(a) * 1.02] });
  }
  coreGroup.add(plinth.build());

  const coreMat = new MeshStandardMaterial({
    color: '#ffb52e',
    emissive: '#ffb52e',
    emissiveIntensity: 1.0,
    roughness: 0.22,
    metalness: 0.65,
  });
  const coreOcta = new Mesh(new IcosahedronGeometry(0.46, 0), coreMat);
  coreOcta.castShadow = true;
  coreOcta.position.y = 1.26;
  coreGroup.add(coreOcta);

  const coreGlow = createGlow('#ffb52e', 1.9, 0.58);
  coreGlow.position.y = 1.26;
  coreGroup.add(coreGlow);

  const holoRingMat = new MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.82,
    toneMapped: false,
    side: DoubleSide,
    depthWrite: false,
  });
  const ringOuter = new Mesh(new TorusGeometry(0.98, 0.022, 10, 56), holoRingMat);
  ringOuter.rotation.x = Math.PI / 2;
  ringOuter.position.y = 1.26;
  const ringTilt = new Mesh(new TorusGeometry(0.68, 0.016, 8, 48), holoRingMat);
  ringTilt.position.y = 1.26;
  coreGroup.add(ringOuter, ringTilt);

  // Orbiting reasoning adapter orb (Groq cyan / Ollama-Rules amber)
  const orbMat = new MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 1.2,
    roughness: 0.18,
    metalness: 0.4,
  });
  const orb = new Mesh(ball(0.11, 14), orbMat);
  const orbGlow = createGlow('#38bdf8', 0.6, 0.85);
  coreGroup.add(orb, orbGlow);

  // Red L0 Kill Switch lockout shield
  const shieldMat = new MeshBasicMaterial({
    color: '#ff3b4e',
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
  });
  const shield = new Mesh(new CylinderGeometry(1.22, 1.22, 1.88, 32, 1, true), shieldMat);
  shield.position.y = 1.26;
  shield.renderOrder = 6;
  coreGroup.add(shield);

  root.add(coreGroup);
  addLabel('Safety Chain', new Vector3(0, 2.38, 0), 'showcase-label--dot');

  await breathe();
  // ─── Right Zone: GitOps Revert PR & Saga Verification Bay ─────────────────
  const prGroup = new Group();
  prGroup.position.set(PR_X, 0.06, 0);

  const bay = new Model();
  bay.add(box(2.05, 0.16, 2.5, 0.03), concrete, { at: [0, 0.08, 0] });
  bay.add(box(1.75, 0.08, 2.2, 0.02), dark, { at: [0, 0.2, 0] });
  // Main branch vertical pillar
  bay.add(cylinder(0.1, 0.12, 1.6, 16), metal, { at: [-0.36, 1.04, -0.46] });
  // Revert PR branch pillar + connecting bridge bar
  bay.add(cylinder(0.08, 0.1, 1.28, 16), conduitCoat, { at: [0.36, 0.88, 0.46] });
  bay.add(box(0.88, 0.08, 0.08, 0.01), trim, { at: [0, 1.28, 0], turn: [0, -0.9, 0] });
  // Base server readout plinth
  bay.add(box(0.62, 0.62, 0.72, 0.025), chassis, { at: [0.34, 0.55, -0.52] });
  prGroup.add(bay.build());

  const prNodeMat = new MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 0.9,
    roughness: 0.22,
    metalness: 0.55,
  });
  const mainNode = new Mesh(ball(0.18, 18), prNodeMat);
  mainNode.position.set(-0.36, 1.9, -0.46);
  const revertNode = new Mesh(ball(0.15, 18), prNodeMat);
  revertNode.position.set(0.36, 1.56, 0.46);
  const prGlow = createGlow('#2ee6b6', 1.5, 0.35);
  prGlow.position.set(0, 1.62, 0);
  prGroup.add(mainNode, revertNode, prGlow);
  root.add(prGroup);

  addLabel('GitOps PR', new Vector3(PR_X, 2.38, -0.1), 'showcase-label--dot');

  const prTrack = new Track([
    new Vector3(1.18, 0.18, 0),
    new Vector3(PR_X - 0.95, 0.18, 0),
  ]);
  const prPulses = Array.from({ length: 4 }, () => {
    const p = createGlow('#2ee6b6', 0.36, 0.92);
    root.add(p);
    return p;
  });

  // ─── State & Colours ──────────────────────────────────────────────────────
  const colorCalm = new Color('#2ee6b6');
  const colorCyan = new Color('#38bdf8');
  const colorWarn = new Color('#ffb52e');
  const colorAlert = new Color('#ff4257');

  let isFailover = false;
  let isKillSwitch = false;
  let isVerified = false;
  let killLevel = 0;
  let verifyLevel = 0;
  let hoveredRack: ServiceRack | null = null;

  const faultedRacks = () => racks.filter((r) => r.faulted);

  const say = () => {
    const active: string[] = [];
    if (isFailover) active.push('failover');
    if (isKillSwitch) active.push('killswitch');

    const bad = faultedRacks();
    const brain = isFailover ? 'Ollama qwen3:8b · Rules fallback' : 'Groq primary online';

    racks.forEach((rack) => {
      const col = rack.faulted ? colorAlert : colorCalm;
      rack.ledMat.color.copy(col);
      rack.beaconMat.color.copy(col);
      rack.beaconGlow.material.color.copy(col);
      rack.ringMat.color.copy(col);
      rack.label.element.textContent = rack.faulted ? `${rack.shortName} · fault` : rack.shortName;
      rack.label.element.dataset.tone = rack.faulted ? 'alert' : '';
    });

    if (isKillSwitch) {
      report({
        lead: 'Kill switch · L0',
        text: bad.length > 0 ? `Remediation locked · ${bad[0].name} awaits human` : `All writes blocked · ${brain}`,
        tone: 'alert',
        meter: bad.length > 0 ? 0.32 : 0.85,
        active,
      });
      return;
    }

    if (bad.length > 0) {
      const names = bad.map((r) => r.shortName).join(', ');
      report({
        lead: `${bad.length} fault${bad.length > 1 ? 's' : ''} attributed`,
        text: `${names} drift detected · ${brain}`,
        tone: 'warn',
        meter: Math.max(0.28, 1 - bad.length * 0.25),
        active,
      });
      return;
    }

    report({
      lead: isVerified ? 'Saga verified' : 'Cluster healthy',
      text: isVerified ? `Field-exact Git revert merged · ${brain}` : `SLO budget intact · ${brain}`,
      tone: 'calm',
      meter: 1,
      active,
    });
  };

  say();

  return {
    root,
    view: {
      center: new Vector3(0.05, 0.92, 0),
      width: 11.9,
      height: 5.5,
      azimuth: 0.42,
      polar: 1.04,
    },
    targets: racks.map((r) => r.target),
    setTheme: (next: Theme) => {
      paint.setTheme(next);
      lights.setTheme(next);
    },
    hover: (hit) => {
      const idx = hit?.object.userData.rackIndex;
      hoveredRack = typeof idx === 'number' ? racks[idx] : null;
    },
    press: (hit) => {
      const idx = hit?.object.userData.rackIndex;
      if (typeof idx !== 'number') return;
      racks[idx].faulted = !racks[idx].faulted;
      isVerified = false;
      say();
    },
    command: (name) => {
      if (name === 'approve') {
        if (isKillSwitch) {
          say();
          return;
        }
        racks.forEach((r) => (r.faulted = false));
        isVerified = true;
      } else if (name === 'failover') {
        isFailover = !isFailover;
      } else if (name === 'killswitch') {
        isKillSwitch = !isKillSwitch;
      }
      say();
    },
    update: ({ time, delta, step }) => {
      const badCount = faultedRacks().length;
      killLevel = approach(killLevel, isKillSwitch ? 1 : 0, 5, delta);
      verifyLevel = approach(verifyLevel, isVerified && !isKillSwitch && badCount === 0 ? 1 : 0, 4, delta);

      racks.forEach((rack, i) => {
        rack.faultLevel = approach(rack.faultLevel, rack.faulted ? 1 : 0, 5, delta);
        const s = approach(rack.group.scale.x, rack === hoveredRack ? 1.07 : 1, 12, delta);
        rack.group.scale.setScalar(s);

        const beat = rack.faulted
          ? 0.55 + 0.45 * Math.sin(time * 7.2 + i)
          : 0.72 + 0.2 * Math.sin(time * 2.4 + i);
        rack.beaconGlow.scale.setScalar(0.56 + beat * 0.34);

        const wave = (time * (rack.faulted ? 0.95 : 0.42) + i * 0.28) % 1;
        rack.ring.scale.setScalar(rack.faulted ? 0.88 + wave * 0.26 : 1);
        rack.ringMat.opacity = rack.faulted ? (1 - wave) * 0.85 : 0.38;

        rack.pulses.forEach((pulse, k) => {
          rack.track.at(((time * (rack.faulted ? 0.65 : 0.38) + k / rack.pulses.length + i * 0.19) % 1) * rack.track.length, pulse.position);
          pulse.material.color.copy(rack.faulted ? colorAlert : colorCalm);
          pulse.scale.setScalar(rack.faulted ? 0.38 : 0.26);
        });
      });

      const targetCore = isKillSwitch
        ? colorAlert
        : badCount > 0
          ? colorWarn
          : colorCalm;
      coreMat.color.lerp(targetCore, 1 - Math.exp(-5 * delta));
      coreMat.emissive.copy(coreMat.color);
      coreMat.emissiveIntensity = mix(0.85, 1.45, Math.max(killLevel, verifyLevel));
      coreOcta.position.y = 1.26 - killLevel * 0.18 + Math.sin(time * 1.9) * 0.05 * (1 - killLevel);
      coreOcta.rotation.y += step * (0.65 + verifyLevel * 1.1) * (1 - killLevel * 0.8);
      coreOcta.rotation.x += step * 0.28 * (1 - killLevel * 0.8);

      coreGlow.position.y = coreOcta.position.y;
      coreGlow.material.color.copy(coreMat.color);
      coreGlow.material.opacity = 0.46 + 0.26 * Math.max(killLevel, verifyLevel);

      holoRingMat.color.copy(isKillSwitch ? colorAlert : isFailover ? colorWarn : colorCyan);
      ringOuter.rotation.z += step * 0.55;
      ringTilt.rotation.x = Math.sin(time * 0.7) * 0.45 + 0.5;
      ringTilt.rotation.y -= step * 0.9;

      // Reasoning orb color reflects Groq vs local Ollama/Rules fallback
      orbMat.color.copy(isFailover ? colorWarn : colorCyan);
      orbMat.emissive.copy(orbMat.color);
      orbGlow.material.color.copy(orbMat.color);
      const oa = time * (isFailover ? 0.85 : 1.4);
      orb.position.set(Math.cos(oa) * 1.38, 1.56 + Math.sin(time * 2.2) * 0.14, Math.sin(oa) * 1.38);
      orbGlow.position.copy(orb.position);

      shieldMat.opacity = killLevel * (0.28 + 0.16 * Math.sin(time * 6.2));
      shield.visible = killLevel > 0.02;

      const prCol = isKillSwitch ? colorAlert : badCount === 0 ? colorCalm : colorCyan;
      prNodeMat.color.lerp(prCol, 1 - Math.exp(-5 * delta));
      prNodeMat.emissive.copy(prNodeMat.color);
      prGlow.material.color.copy(prNodeMat.color);
      prGlow.material.opacity = mix(0.28, 0.78, verifyLevel);

      prPulses.forEach((pulse, k) => {
        pulse.visible = !isKillSwitch;
        if (!pulse.visible) return;
        prTrack.at(((time * (isVerified ? 0.85 : 0.4) + k / prPulses.length) % 1) * prTrack.length, pulse.position);
        pulse.material.color.copy(badCount === 0 ? colorCalm : colorCyan);
        pulse.scale.setScalar(0.28 + verifyLevel * 0.16);
      });
    },
  };
};

export default createOpsScene;
