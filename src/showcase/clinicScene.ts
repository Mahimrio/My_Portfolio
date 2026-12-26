import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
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
  createRandom,
  cylinder,
  gable,
  mix,
  Model,
  Paint,
  rock,
  Track,
  type Theme,
} from './kit';
import type { SceneFactory } from './stage';

interface AgentStation {
  index: number;
  name: string;
  role: string;
  x: number;
  group: Group;
  target: Mesh;
  scanner: Object3D;
  beamMaterial: MeshBasicMaterial;
  ringMaterial: MeshBasicMaterial;
  ring: Mesh;
  glow: ReturnType<typeof createGlow>;
  label: { element: HTMLElement; position: Vector3 };
  track: Track;
  activity: number;
  pulseOffset: number;
}

const STATION_SPECS = [
  { name: 'Nayan AI', role: 'Eye screening', x: -2.4, color: '#38bdf8' },
  { name: 'ScriptGuard', role: 'Prescription OCR', x: 0, color: '#2ee6b6' },
  { name: 'GlycoVision', role: 'Bangladeshi meal analysis', x: 2.4, color: '#ffb52e' },
] as const;

const TOWER_POS = new Vector3(3.9, 0, -2.35);

const createClinic: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const random = createRandom(41);
  const paint = new Paint(theme);
  const lights = createLights(theme, 7.2, [-4.5, 9, 6]);
  root.add(lights.group);

  // ─── Courtyard Diorama Base ────────────────────────────────────────────────
  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.65 });
  const lawn = paint.coat(['#1e5f52', '#7bc986'], { roughness: 0.94 });
  const stone = paint.coat(['#2b4166', '#e6edf8'], { roughness: 0.72 });
  const wallCoat = paint.coat(['#cedcf2', '#fffaf1'], { roughness: 0.82 });
  const trim = paint.coat(['#3d6a7a', '#0f766e'], { roughness: 0.55 });
  const roofCoat = paint.coat(['#b85c45', '#d96c4f'], { roughness: 0.68 });
  const floorTile = paint.coat(['#263f66', '#dce8f5'], { roughness: 0.5 });
  const wood = paint.coat(['#99663c', '#b57b4a'], { roughness: 0.7 });
  const dark = paint.coat(['#111c33', '#2a3a54'], { roughness: 0.42 });
  const metal = paint.coat(['#9bb4de', '#aebfd9'], { roughness: 0.3, metalness: 0.58 });
  const screenGlow = paint.coat(['#10243d', '#1c3252'], { glow: ['#38bdf8', '#38bdf8'], glowPower: [1.3, 0.7], roughness: 0.25 });

  const sceneModel = new Model();
  // Base slab & rural courtyard lawn
  sceneModel.add(box(11.2, 0.46, 8.2, 0.2), slab, { at: [0, -0.25, 0] });
  sceneModel.add(box(10.6, 0.08, 7.6, 0.05), lawn, { at: [0, 0.01, 0] });
  // Stepping-stone courtyard walkway leading to the pavilion veranda
  for (let z = 1.65; z <= 3.35; z += 0.55) {
    sceneModel.add(box(1.75, 0.035, 0.38, 0.02), stone, { at: [0, 0.06, z] });
  }
  // Wooden waiting bench in the courtyard
  sceneModel.add(box(1.4, 0.06, 0.42, 0.02), wood, { at: [-2.6, 0.3, 2.35] });
  sceneModel.add(box(1.4, 0.24, 0.05, 0.015), wood, { at: [-2.6, 0.46, 2.52] });
  for (const dx of [-0.55, 0.55]) sceneModel.add(box(0.08, 0.25, 0.36, 0.01), dark, { at: [-2.6 + dx, 0.17, 2.35] });

  // Open-front rural health pavilion
  sceneModel.add(box(7.8, 0.22, 3.6, 0.04), stone, { at: [0, 0.16, -0.35] });
  sceneModel.add(box(7.4, 0.05, 3.2, 0.015), floorTile, { at: [0, 0.28, -0.35] });
  // Back & side walls (front stays open like a dollhouse)
  sceneModel.add(box(7.4, 1.85, 0.14, 0.02), wallCoat, { at: [0, 1.2, -1.88] });
  for (const sx of [-3.63, 3.63]) {
    sceneModel.add(box(0.14, 1.85, 3.15, 0.02), wallCoat, { at: [sx, 1.2, -0.35] });
  }
  // Two interior bay divider fins separating the 3 AI stations
  for (const dx of [-1.2, 1.2]) {
    sceneModel.add(box(0.08, 1.55, 2.2, 0.015), trim, { at: [dx, 1.06, -0.78] });
  }
  // Front veranda pillars & fascia beam
  for (const px of [-3.55, -1.2, 1.2, 3.55]) {
    sceneModel.add(cylinder(0.055, 0.065, 1.84, 12), trim, { at: [px, 1.2, 1.1] });
  }
  sceneModel.add(box(7.75, 0.16, 0.24, 0.02), wallCoat, { at: [0, 2.14, 1.1] });
  // Terracotta gable roof overhanging slightly
  sceneModel.add(gable(8.35, 0.85, 4.15), roofCoat, { at: [0, 2.18, -0.35] });
  sceneModel.add(box(8.45, 0.06, 0.18, 0.015), trim, { at: [0, 3.01, -0.35] });

  // Solar panels tilted on the roof slopes
  const solarCoat = paint.coat(['#1c418a', '#1e4ea8'], { roughness: 0.2, metalness: 0.65, glow: ['#1b48b8', '#000000'], glowPower: [0.3, 0] });
  sceneModel.add(box(1.5, 0.04, 0.9, 0.01), solarCoat, { at: [-2.1, 2.74, 0.35], turn: [0.38, 0, 0] });
  sceneModel.add(box(1.5, 0.04, 0.9, 0.01), solarCoat, { at: [2.1, 2.74, 0.35], turn: [0.38, 0, 0] });

  // Lattice telecom relay tower (back-right corner)
  sceneModel.add(cylinder(0.28, 0.34, 0.18, 12), stone, { at: [TOWER_POS.x, 0.14, TOWER_POS.z] });
  for (const [ox, oz] of [[-0.14, -0.14], [0.14, -0.14], [0.14, 0.14], [-0.14, 0.14]]) {
    sceneModel.add(cylinder(0.016, 0.026, 2.95, 6), metal, { at: [TOWER_POS.x + ox * 0.55, 1.65, TOWER_POS.z + oz * 0.55], turn: [oz * 0.28, 0, -ox * 0.28] });
  }
  for (let h = 0.7; h < 2.9; h += 0.55) {
    const w = mix(0.28, 0.1, h / 3);
    sceneModel.add(box(w, 0.025, w, 0.004), metal, { at: [TOWER_POS.x, h, TOWER_POS.z] });
  }
  sceneModel.add(cylinder(0.02, 0.035, 0.72, 8), metal, { at: [TOWER_POS.x, 3.42, TOWER_POS.z] });

  await breathe();
  root.add(sceneModel.build());

  // Glowing medical cross emblem on the front gable
  const crossMat = new MeshStandardMaterial({ color: '#ffffff', emissive: '#2ee6b6', emissiveIntensity: 0.9, roughness: 0.3 });
  const crossGroup = new Group();
  crossGroup.position.set(0, 2.52, 1.72);
  crossGroup.add(new Mesh(box(0.18, 0.52, 0.06, 0.015), crossMat), new Mesh(box(0.52, 0.18, 0.06, 0.015), crossMat));
  root.add(crossGroup);

  // Tropical trees framing the courtyard
  const treeSpots: [number, number, number][] = [
    [-4.4, 2.4, 1.05], [-4.5, 0.4, 1.2], [-4.2, -2.5, 1.1],
    [4.4, 2.2, 0.95], [4.55, 0.2, 1.15], [2.4, 2.95, 0.85], [-1.3, 2.95, 0.78],
  ];
  const foliage = new InstancedMesh(rock(0.32, 1), paint.coat(['#2f8f74', '#4db876'], { roughness: 0.9 }), treeSpots.length * 2);
  const trunks = new InstancedMesh(cylinder(0.04, 0.06, 0.85, 8), paint.coat(['#5b4634', '#856244']), treeSpots.length);
  const matrix = new Matrix4();
  treeSpots.forEach(([x, z, s], i) => {
    trunks.setMatrixAt(i, matrix.makeScale(s, s, s).setPosition(x, 0.42 * s, z));
    foliage.setMatrixAt(i * 2, matrix.makeScale(s * 1.1, s * 0.85, s * 1.1).setPosition(x, 0.98 * s, z));
    foliage.setMatrixAt(i * 2 + 1, matrix.makeScale(s * 0.8, s * 0.75, s * 0.8).setPosition(x + (random() - 0.5) * 0.22, 1.26 * s, z + (random() - 0.5) * 0.22));
    const shade = 0.78 + random() * 0.25;
    foliage.setColorAt(i * 2, new Color().setHSL(0.41, 0.3, shade));
    foliage.setColorAt(i * 2 + 1, new Color().setHSL(0.39, 0.32, shade * 1.08));
  });
  foliage.castShadow = true;
  root.add(foliage, trunks);

  await breathe();
  // ─── 3 Clickable AI Agent Stations ─────────────────────────────────────────
  const hitMaterial = new MeshBasicMaterial({ visible: false });
  const deskCoat = paint.coat(['#d8e6f8', '#f8fbff'], { roughness: 0.5 });
  const dishRice = paint.coat(['#f8fafc', '#ffffff'], { roughness: 0.7 });
  const dishDal = paint.coat(['#f59e0b', '#f59e0b'], { roughness: 0.45 });
  const dishGreens = paint.coat(['#10b981', '#22c55e'], { roughness: 0.75 });
  const bottleColors = [paint.coat(['#38bdf8', '#0ea5e9']), paint.coat(['#fb7185', '#f43f5e']), paint.coat(['#fbbf24', '#f59e0b'])];
  const stations: AgentStation[] = [];

  STATION_SPECS.forEach((spec, index) => {
    const group = new Group();
    group.position.set(spec.x, 0.3, -0.35);
    const props = new Model();
    // Base desk counter inside bay
    props.add(box(1.55, 0.08, 0.76, 0.02), deskCoat, { at: [0, 0.56, -0.42] });
    props.add(box(1.42, 0.52, 0.62, 0.02), wallCoat, { at: [0, 0.28, -0.42] });
    // Small diagnostic monitor mounted on back edge
    props.add(box(0.56, 0.36, 0.04, 0.015), dark, { at: [0.32, 0.92, -0.68] });
    props.add(new PlaneGeometry(0.48, 0.28), screenGlow, { at: [0.32, 0.92, -0.655] });
    props.add(box(0.08, 0.16, 0.05, 0.006), metal, { at: [0.32, 0.68, -0.68] });

    let scanner: Object3D;
    const beamMaterial = new MeshBasicMaterial({
      color: spec.color,
      transparent: true,
      opacity: 0.2,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
      toneMapped: false,
    });

    if (index === 0) {
      // Nayan AI: Ophthalmic eye-screening retinal lens stand + vertical scan beam
      props.add(cylinder(0.04, 0.08, 0.38, 12), metal, { at: [-0.34, 0.78, -0.38] });
      props.add(cylinder(0.18, 0.18, 0.12, 24), dark, { at: [-0.34, 1.0, -0.34], turn: [Math.PI / 2, 0, 0] });
      const lensRing = new Mesh(new TorusGeometry(0.14, 0.02, 10, 32), new MeshBasicMaterial({ color: spec.color, toneMapped: false }));
      lensRing.position.set(-0.34, 1.0, -0.26);
      const beam = new Mesh(new CylinderGeometry(0.08, 0.32, 0.72, 24, 1, true), beamMaterial);
      beam.rotation.x = Math.PI / 2;
      beam.position.set(-0.34, 1.0, 0.14);
      beam.renderOrder = 5;
      group.add(lensRing, beam);
      scanner = lensRing;
    } else if (index === 1) {
      // ScriptGuard: Pharmacy prescription sheet, medicine shelf, pill bottles + laser bar
      props.add(box(0.85, 0.05, 0.22, 0.01), wood, { at: [-0.25, 1.18, -1.35] });
      bottleColors.forEach((coat, b) => {
        props.add(cylinder(0.06, 0.06, 0.2 + b * 0.04, 12), coat, { at: [-0.48 + b * 0.22, 1.32, -1.35] });
      });
      // Prescription sheet flat on desk
      props.add(box(0.46, 0.012, 0.38, 0.004), dishRice, { at: [-0.32, 0.61, -0.34] });
      const laser = new Mesh(box(0.54, 0.028, 0.04, 0.006), beamMaterial);
      laser.position.set(-0.32, 0.66, -0.34);
      laser.renderOrder = 5;
      group.add(laser);
      scanner = laser;
    } else {
      // GlycoVision: Bangladeshi meal bowls (rice, dal, greens) + overhead camera scan cone
      props.add(cylinder(0.14, 0.09, 0.08, 18), dishRice, { at: [-0.42, 0.64, -0.36] });
      props.add(cylinder(0.11, 0.07, 0.07, 16), dishDal, { at: [-0.14, 0.635, -0.26] });
      props.add(cylinder(0.11, 0.07, 0.07, 16), dishGreens, { at: [-0.18, 0.635, -0.52] });
      props.add(cylinder(0.022, 0.022, 0.62, 8), metal, { at: [-0.3, 0.92, -0.68] });
      props.add(box(0.2, 0.06, 0.34, 0.015), dark, { at: [-0.3, 1.24, -0.48] });
      const cone = new Mesh(new CylinderGeometry(0.06, 0.42, 0.6, 28, 1, true), beamMaterial);
      cone.position.set(-0.3, 0.92, -0.36);
      cone.renderOrder = 5;
      group.add(cone);
      scanner = cone;
    }

    const ringMaterial = new MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.4, toneMapped: false, depthWrite: false });
    const ring = new Mesh(new TorusGeometry(0.82, 0.018, 8, 48), ringMaterial);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.02, 0.12);
    ring.renderOrder = 3;

    const glow = createGlow(spec.color, 1.05, 0.55);
    glow.position.set(-0.26, 0.96, -0.26);

    const target = new Mesh(box(1.9, 1.6, 2.2), hitMaterial);
    target.position.set(0, 0.78, -0.15);
    target.userData.stationIndex = index;

    group.add(props.build(), ring, glow, target);
    root.add(group);

    const label = addLabel(spec.name, new Vector3(spec.x, 1.92, 0.35), 'showcase-label--room');
    const track = new Track([
      new Vector3(spec.x, 1.75, -0.95),
      new Vector3(spec.x * 0.4, 2.95, -1.5),
      new Vector3(TOWER_POS.x, 3.65, TOWER_POS.z),
    ]);

    stations.push({
      index,
      name: spec.name,
      role: spec.role,
      x: spec.x,
      group,
      target,
      scanner,
      beamMaterial,
      ringMaterial,
      ring,
      glow,
      label,
      track,
      activity: index === 0 ? 1 : 0,
      pulseOffset: index * 0.33,
    });
  });

  await breathe();
  // ─── Cloud Sync Tower Pulses vs. Offline On-Device PWA Halo ────────────────
  const towerBeaconMat = new MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
  const towerBulb = new Mesh(ball(0.11, 16), towerBeaconMat);
  towerBulb.position.set(TOWER_POS.x, 3.82, TOWER_POS.z);
  const towerGlow = createGlow('#38bdf8', 1.45, 0.9);
  towerGlow.position.copy(towerBulb.position);
  root.add(towerBulb, towerGlow);

  const cloudRings = [0, 1].map(() => {
    const mat = new MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.7, toneMapped: false, depthWrite: false });
    const mesh = new Mesh(new TorusGeometry(0.32, 0.015, 8, 36), mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.copy(towerBulb.position);
    root.add(mesh);
    return { mesh, mat };
  });

  const cloudPackets = Array.from({ length: 4 }, () => {
    const p = createGlow('#38bdf8', 0.38, 0.95);
    root.add(p);
    return p;
  });

  // On-Device PWA edge halo wrapping the clinic when offline
  const pwaHaloMat = new MeshBasicMaterial({ color: '#2ee6b6', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const pwaHalo = new Mesh(new TorusGeometry(4.45, 0.032, 10, 72), pwaHaloMat);
  pwaHalo.rotation.x = Math.PI / 2;
  pwaHalo.position.set(0, 0.35, -0.35);
  const pwaOrbs = Array.from({ length: 3 }, () => {
    const orb = createGlow('#2ee6b6', 0.56, 0);
    root.add(orb);
    return orb;
  });
  root.add(pwaHalo);

  // Urgent triage (Lokhon 999) roof beacon + courtyard alert ring
  const emergencyBeaconMat = new MeshBasicMaterial({ color: '#ff3b4e', transparent: true, opacity: 0, toneMapped: false });
  const emergencyRingMat = new MeshBasicMaterial({ color: '#ff3b4e', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const emergencyRing = new Mesh(new TorusGeometry(3.2, 0.045, 10, 64), emergencyRingMat);
  emergencyRing.rotation.x = Math.PI / 2;
  emergencyRing.position.set(0, 0.14, -0.2);
  const emergencyGlow = createGlow('#ff3b4e', 2.1, 0);
  emergencyGlow.position.set(0, 2.75, 1.72);
  const emergencyBulb = new Mesh(ball(0.12, 16), emergencyBeaconMat);
  emergencyBulb.position.set(0, 3.22, -0.35);
  root.add(emergencyRing, emergencyGlow, emergencyBulb);

  const syncLabel = addLabel('Cloud AI', new Vector3(TOWER_POS.x, 4.18, TOWER_POS.z), 'showcase-label--dot');
  const tip = addLabel('', new Vector3(), 'showcase-label--tip');

  // ─── State & Controls ──────────────────────────────────────────────────────
  let activeIndex = 0;
  let isOffline = false;
  let isEmergency = false;
  let offlineLevel = 0;
  let emergencyLevel = 0;
  let hoveredStation: AgentStation | null = null;

  const colorTeal = new Color('#2ee6b6');
  const colorCyan = new Color('#38bdf8');
  const colorAlert = new Color('#ff3b4e');
  const colorMuted = new Color('#64748b');

  const say = () => {
    const active: string[] = [];
    if (isOffline) active.push('offline');
    if (isEmergency) active.push('emergency');

    const activeStation = stations[activeIndex];
    stations.forEach((st, i) => {
      st.label.element.dataset.tone = isEmergency ? 'alert' : i === activeIndex ? 'warn' : 'calm';
    });

    syncLabel.element.textContent = isOffline ? 'On-Device PWA' : 'Cloud AI';
    syncLabel.element.dataset.tone = isOffline ? 'warn' : 'calm';

    if (isEmergency) {
      report({
        lead: 'Urgent triage · 999',
        text: 'Red-flag symptoms escalated · caregiver nudged',
        tone: 'alert',
        active,
      });
    } else if (isOffline) {
      report({
        lead: `${activeStation.name} · Offline`,
        text: 'On-device TF.js & Tesseract.js fallback active',
        tone: 'warn',
        active,
      });
    } else {
      report({
        lead: `${activeStation.name} active`,
        text: 'Online cloud sync · Gemini & Groq ready',
        tone: 'calm',
        active,
      });
    }
  };

  const setTheme = (next: Theme) => {
    paint.setTheme(next);
    lights.setTheme(next);
  };
  setTheme(theme);
  say();

  return {
    root,
    view: { center: new Vector3(0.05, 0.78, 0.1), width: 12.6, height: 8.4, azimuth: 0.44, polar: 0.88 },
    targets: stations.map((s) => s.target),
    setTheme,
    hover: (hit) => {
      const idx = hit?.object.userData.stationIndex as number | undefined;
      hoveredStation = idx !== undefined ? stations[idx] ?? null : null;
      tip.element.classList.toggle('is-shown', hoveredStation !== null);
      if (!hoveredStation) return;
      tip.position.set(hoveredStation.x, 2.38, 0.35);
      tip.element.textContent = `${hoveredStation.name} · ${hoveredStation.role}`;
    },
    press: (hit) => {
      const idx = hit?.object.userData.stationIndex as number | undefined;
      if (idx === undefined) return;
      activeIndex = idx;
      say();
    },
    command: (name) => {
      if (name === 'cycle') activeIndex = (activeIndex + 1) % stations.length;
      if (name === 'offline') isOffline = !isOffline;
      if (name === 'emergency') isEmergency = !isEmergency;
      say();
    },
    update: ({ time, delta, step }) => {
      offlineLevel = approach(offlineLevel, isOffline ? 1 : 0, 3.8, delta);
      emergencyLevel = approach(emergencyLevel, isEmergency ? 1 : 0, 4.8, delta);

      // Update stations & scanner animations
      stations.forEach((st, i) => {
        const isCurrent = i === activeIndex;
        st.activity = approach(st.activity, isCurrent ? 1 : 0.12, 4.5, delta);
        const scale = approach(st.group.scale.x, st === hoveredStation ? 1.07 : 1, 12, delta);
        st.group.scale.setScalar(scale);

        st.beamMaterial.opacity = 0.08 + st.activity * (0.34 + 0.16 * Math.sin(time * 4.5 + i));
        st.ringMaterial.opacity = isCurrent ? 0.55 + 0.35 * Math.sin(time * 3.5) : 0.18;
        st.ring.scale.setScalar(isCurrent ? 1 + 0.08 * Math.sin(time * 3.5) : 0.94);
        st.glow.scale.setScalar(0.55 + st.activity * 0.72);
        st.glow.material.opacity = 0.25 + st.activity * 0.65;

        if (i === 0) {
          st.scanner.rotation.z += step * (isCurrent ? 2.2 : 0.4);
        } else if (i === 1) {
          st.scanner.position.z = -0.34 + Math.sin(time * (isCurrent ? 3.2 : 1.0)) * 0.16;
        } else {
          st.scanner.scale.setScalar(1 + (isCurrent ? 0.08 * Math.sin(time * 4) : 0));
        }
      });

      // Cloud link vs. On-Device Offline PWA halo
      const onlineLevel = 1 - offlineLevel;
      towerBeaconMat.color.copy(isOffline ? colorMuted : colorCyan);
      towerGlow.material.opacity = onlineLevel * (0.7 + 0.25 * Math.sin(time * 4));
      cloudRings.forEach(({ mesh, mat }, i) => {
        const wave = (time * 0.55 + i * 0.5) % 1;
        mesh.visible = onlineLevel > 0.04;
        mesh.scale.setScalar(0.6 + wave * 2.1);
        mat.opacity = onlineLevel * (1 - wave) * 0.85;
      });
      cloudPackets.forEach((packet, k) => {
        packet.visible = onlineLevel > 0.05;
        if (!packet.visible) return;
        const activeStation = stations[activeIndex];
        activeStation.track.at(((time * 0.52 + k / cloudPackets.length) % 1) * activeStation.track.length, packet.position);
        packet.material.opacity = onlineLevel * 0.95;
        packet.scale.setScalar(0.32);
      });

      pwaHalo.visible = offlineLevel > 0.02;
      pwaHaloMat.opacity = offlineLevel * (0.55 + 0.25 * Math.sin(time * 3.2));
      pwaOrbs.forEach((orb, i) => {
        orb.visible = offlineLevel > 0.02;
        const a = time * 0.85 + (i / pwaOrbs.length) * Math.PI * 2;
        orb.position.set(Math.cos(a) * 4.45, 0.38, -0.35 + Math.sin(a) * 4.45);
        orb.material.opacity = offlineLevel * 0.95;
        orb.scale.setScalar(0.42);
      });

      // Emergency Lokhon 999 triage escalation
      const flash = 0.55 + 0.45 * Math.sin(time * 7.5);
      crossMat.emissive.copy(colorTeal).lerp(colorAlert, emergencyLevel);
      crossMat.emissiveIntensity = mix(0.85, 2.2 * flash, emergencyLevel);
      emergencyBulb.visible = emergencyLevel > 0.02;
      emergencyBeaconMat.opacity = emergencyLevel * flash;
      emergencyGlow.visible = emergencyLevel > 0.02;
      emergencyGlow.material.opacity = emergencyLevel * 0.85 * flash;
      emergencyRing.visible = emergencyLevel > 0.02;
      emergencyRingMat.opacity = emergencyLevel * (0.55 + 0.4 * flash);
      emergencyRing.scale.setScalar(1 + emergencyLevel * 0.14 * flash);
    },
  };
};

export default createClinic;
