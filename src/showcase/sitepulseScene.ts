import {
  AdditiveBlending,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import {
  approach,
  ball,
  box,
  breathe,
  clamp,
  createGlow,
  createLights,
  cylinder,
  mix,
  Model,
  Paint,
  type Theme,
} from './kit';
import type { SceneFactory } from './stage';

const STAGE_PCTS = [30, 60, 95, 100] as const;
const STAGE_NAMES = ['Formwork', 'Rebar', 'Concrete', 'Curing'] as const;

const SLAB_X = -1.35;
const GATE_X = 3.55;

/**
 * SitePulse-5D — Smartphone-to-EVM Vision Engine 3D Showcase.
 * Click the RCC slab to cycle visible construction stages (Formwork -> Rebar -> Concrete -> Curing).
 * An overhead blind dual-model scanner sweeps the slab while the right-side Python Decimal
 * Payment Gate compares Claimed % vs Verified % using the 6-rule payout gate.
 */
const createSitePulseScene: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 7.6, [-5.5, 9.5, 5.5]);
  root.add(lights.group);

  // ─── Construction Site Base & Safety Perimeter ────────────────────────────
  const slabBase = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.64 });
  const groundPad = paint.coat(['#182742', '#dbe5f3'], { roughness: 0.88 });
  const concrete = paint.coat(['#7f94b6', '#dfe7f2'], { roughness: 0.72 });
  const dark = paint.coat(['#101b30', '#25344f'], { roughness: 0.4 });
  const metal = paint.coat(['#9db4dc', '#aebfd9'], { roughness: 0.28, metalness: 0.68 });
  const craneYellow = paint.coat(['#e5a21d', '#f59e0b'], { roughness: 0.48, metalness: 0.22 });
  const timber = paint.coat(['#b57e42', '#d29c5c'], { roughness: 0.78 });
  const rebarMetal = paint.coat(['#6fb3e8', '#3e6285'], { roughness: 0.34, metalness: 0.78 });
  const caution = paint.coat(['#f59e0b', '#f59e0b'], { roughness: 0.55 });

  const base = new Model();
  base.add(box(11.4, 0.46, 8.2, 0.2), slabBase, { at: [0, -0.25, 0] });
  base.add(box(10.8, 0.06, 7.6, 0.04), groundPad, { at: [0, 0.01, 0] });
  // Work pad under the RCC slab & walkway to Payment Gate
  base.add(box(5.4, 0.025, 4.4, 0.015), dark, { at: [SLAB_X, 0.052, 0.1] });
  base.add(box(2.4, 0.025, 1.1, 0.01), concrete, { at: [1.65, 0.052, 0] });
  // Caution border segments along front edge
  for (let i = 0; i < 6; i++) {
    base.add(box(0.56, 0.028, 0.12, 0.006), caution, { at: [SLAB_X - 2.1 + i * 0.84, 0.055, 2.38] });
  }
  // Stylized Tower Crane (back-left corner)
  const cx = -4.55;
  const cz = -2.55;
  base.add(box(0.95, 0.2, 0.95, 0.02), concrete, { at: [cx, 0.14, cz] });
  base.add(box(0.28, 3.6, 0.28, 0.015), craneYellow, { at: [cx, 2.02, cz] });
  base.add(box(0.38, 0.32, 0.38, 0.015), dark, { at: [cx, 3.65, cz] });
  base.add(box(4.8, 0.18, 0.22, 0.012), craneYellow, { at: [cx + 1.55, 3.85, cz] });
  base.add(box(0.55, 0.34, 0.42, 0.015), concrete, { at: [cx - 0.62, 3.85, cz] });
  // Trolley & subtle cable down toward slab zone
  base.add(cylinder(0.012, 0.012, 1.1, 6), metal, { at: [cx + 2.65, 3.22, cz] });
  await breathe();
  root.add(base.build());

  // ─── Center-Left: Clickable 4-Stage RCC Slab Deck ─────────────────────────
  const slabGroup = new Group();
  slabGroup.position.set(SLAB_X, 0.06, 0.1);

  // 9 Metallic scaffold props supporting the elevated slab deck
  const props = new Model();
  for (const px of [-2.0, 0, 2.0]) {
    for (const pz of [-1.45, 0, 1.45]) {
      props.add(cylinder(0.065, 0.065, 1.06, 12), metal, { at: [px, 0.53, pz] });
      props.add(box(0.24, 0.05, 0.24, 0.008), dark, { at: [px, 0.025, pz] });
    }
  }
  // Stage 1: Timber Formwork deck + edge shutters (always visible)
  props.add(box(4.62, 0.12, 3.52, 0.02), timber, { at: [0, 1.1, 0] });
  props.add(box(4.74, 0.24, 0.1, 0.01), timber, { at: [0, 1.24, -1.78] });
  props.add(box(4.74, 0.24, 0.1, 0.01), timber, { at: [0, 1.24, 1.78] });
  props.add(box(0.1, 0.24, 3.66, 0.01), timber, { at: [-2.34, 1.24, 0] });
  props.add(box(0.1, 0.24, 3.66, 0.01), timber, { at: [2.34, 1.24, 0] });
  slabGroup.add(props.build());
  await breathe();

  // Stage 2: Exposed steel rebar lattice grid
  const rebarModel = new Model();
  for (let i = 0; i < 9; i++) {
    const rx = -1.96 + i * 0.49;
    rebarModel.add(cylinder(0.028, 0.028, 3.24, 8), rebarMetal, { at: [rx, 1.26, 0], turn: [Math.PI / 2, 0, 0] });
  }
  for (let j = 0; j < 7; j++) {
    const rz = -1.44 + j * 0.48;
    rebarModel.add(cylinder(0.028, 0.028, 4.28, 8), rebarMetal, { at: [0, 1.29, rz], turn: [0, 0, Math.PI / 2] });
  }
  const rebarLayer = rebarModel.build();
  slabGroup.add(rebarLayer);

  // Stage 3: Poured grey-slate RCC concrete slab
  const pouredMat = paint.coat(['#8a9ebe', '#c9d4e4'], { roughness: 0.78 });
  const pouredSlab = new Mesh(box(4.52, 0.22, 3.42, 0.025), pouredMat);
  pouredSlab.castShadow = true;
  pouredSlab.receiveShadow = true;
  pouredSlab.position.y = 1.29;
  slabGroup.add(pouredSlab);

  // Stage 4: Translucent cyan water-curing ponding sheet
  const curingMat = new MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.55,
    roughness: 0.08,
    metalness: 0.15,
    depthWrite: false,
  });
  const curingSheet = new Mesh(box(4.36, 0.045, 3.26, 0.015), curingMat);
  curingSheet.position.y = 1.44;
  curingSheet.renderOrder = 4;
  slabGroup.add(curingSheet);

  const hitMat = new MeshBasicMaterial({ visible: false });
  const slabTarget = new Mesh(box(4.9, 1.9, 3.85), hitMat);
  slabTarget.position.set(0, 0.9, 0);
  slabGroup.add(slabTarget);
  root.add(slabGroup);

  const slabLabel = addLabel('RCC Slab · 30%', new Vector3(SLAB_X, 2.02, 1.55), 'showcase-label--dot');

  await breathe();
  // ─── Overhead Blind Dual-Model Scanner (Smartphone + YOLOv11/Gemini) ──────
  const scannerGroup = new Group();
  scannerGroup.position.set(SLAB_X, 2.65, 0.1);

  const phone = new Model();
  phone.add(box(0.54, 0.1, 0.92, 0.03), dark, { at: [0, 0.04, 0] });
  phone.add(box(0.46, 0.02, 0.82, 0.015), paint.coat(['#1e3a8a', '#93c5fd'], { glow: ['#38bdf8', '#60a5fa'], glowPower: [0.6, 0.3] }), { at: [0, 0.095, 0] });
  // Twin optical emitter pods on underside (YOLOv11 amber + Gemini cyan)
  phone.add(cylinder(0.06, 0.06, 0.08, 14), caution, { at: [-0.14, -0.02, -0.18] });
  phone.add(cylinder(0.06, 0.06, 0.08, 14), rebarMetal, { at: [0.14, -0.02, 0.18] });
  scannerGroup.add(phone.build());

  const beamAmberMat = new MeshBasicMaterial({
    color: '#ffb52e',
    transparent: true,
    opacity: 0.24,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
  });
  const beamCyanMat = new MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.24,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
  });

  const scanPlaneA = new Mesh(new PlaneGeometry(0.18, 3.15), beamAmberMat);
  scanPlaneA.rotation.x = Math.PI / 2;
  scanPlaneA.position.set(-0.08, -1.25, 0);
  const scanLineA = new Mesh(box(0.05, 0.03, 3.3, 0.006), new MeshBasicMaterial({ color: '#ffb52e', toneMapped: false }));
  scanLineA.position.set(-0.08, -1.32, 0);

  const scanPlaneB = new Mesh(new PlaneGeometry(0.18, 3.15), beamCyanMat);
  scanPlaneB.rotation.x = Math.PI / 2;
  scanPlaneB.position.set(0.08, -1.25, 0);
  const scanLineB = new Mesh(box(0.05, 0.03, 3.3, 0.006), new MeshBasicMaterial({ color: '#38bdf8', toneMapped: false }));
  scanLineB.position.set(0.08, -1.32, 0);

  const scanCurtain = new Group();
  const curtainMat = new MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.11,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
  });
  const curtain = new Mesh(new PlaneGeometry(3.15, 1.38), curtainMat);
  curtain.rotation.y = Math.PI / 2;
  curtain.position.y = -0.68;
  scanCurtain.add(curtain, scanPlaneA, scanLineA, scanPlaneB, scanLineB);
  scannerGroup.add(scanCurtain);
  root.add(scannerGroup);

  addLabel('YOLOv11 + Gemini', new Vector3(SLAB_X, 3.05, 0.1), 'showcase-label--dot');

  await breathe();
  // ─── Right Zone: Deterministic Python Decimal Payment Gate Console ────────
  const gateGroup = new Group();
  gateGroup.position.set(GATE_X, 0.06, 0);

  const pedestal = new Model();
  pedestal.add(box(2.35, 0.22, 2.25, 0.04), dark, { at: [0, 0.11, 0] });
  pedestal.add(box(2.05, 0.14, 1.95, 0.03), concrete, { at: [0, 0.29, 0] });
  // Base collars & caps for Claimed vs Verified glass columns
  for (const bx of [-0.52, 0.52]) {
    pedestal.add(cylinder(0.38, 0.42, 0.1, 20), metal, { at: [bx, 0.41, 0] });
    pedestal.add(cylinder(0.38, 0.38, 0.08, 20), metal, { at: [bx, 2.52, 0] });
  }
  pedestal.add(box(1.75, 0.1, 0.42, 0.02), dark, { at: [0, 2.6, 0] });
  gateGroup.add(pedestal.build());

  const glassTubeMat = paint.coat(['#8ec5ff', '#b9daff'], { roughness: 0.08, metalness: 0.16, opacity: 0.18 });
  const tubeGeo = cylinder(0.33, 0.33, 2.04, 24);
  const claimedTube = new Mesh(tubeGeo, glassTubeMat);
  claimedTube.position.set(-0.52, 1.47, 0);
  claimedTube.renderOrder = 5;
  const verifiedTube = new Mesh(tubeGeo, glassTubeMat);
  verifiedTube.position.set(0.52, 1.47, 0);
  verifiedTube.renderOrder = 5;
  gateGroup.add(claimedTube, verifiedTube);

  // Inner animated bars (unit height scaled on Y from bottom)
  const claimedBarMat = new MeshStandardMaterial({
    color: '#ffb52e',
    emissive: '#ffb52e',
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.45,
  });
  const claimedBar = new Mesh(cylinder(0.24, 0.24, 1.9, 20), claimedBarMat);
  claimedBar.position.set(-0.52, 0.48, 0);

  const verifiedBarMat = new MeshStandardMaterial({
    color: '#2ee6b6',
    emissive: '#2ee6b6',
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.45,
  });
  const verifiedBar = new Mesh(cylinder(0.24, 0.24, 1.9, 20), verifiedBarMat);
  verifiedBar.position.set(0.52, 0.48, 0);

  // Top Payment Gate status beacon + halo ring
  const gateBeaconMat = new MeshBasicMaterial({ toneMapped: false });
  const gateBeacon = new Mesh(ball(0.22, 18), gateBeaconMat);
  gateBeacon.position.set(0, 2.94, 0);
  const gateGlow = createGlow('#ff4257', 1.65, 0.72);
  gateGlow.position.copy(gateBeacon.position);

  const gateRingMat = new MeshBasicMaterial({ transparent: true, opacity: 0.65, toneMapped: false, depthWrite: false });
  const gateRing = new Mesh(new TorusGeometry(1.42, 0.024, 8, 52), gateRingMat);
  gateRing.rotation.x = Math.PI / 2;
  gateRing.position.set(0, 0.04, 0);
  gateRing.renderOrder = 3;

  gateGroup.add(claimedBar, verifiedBar, gateBeacon, gateGlow, gateRing);
  root.add(gateGroup);

  addLabel('Payment Gate', new Vector3(GATE_X, 3.38, 0), 'showcase-label--dot');

  // ─── State & 6-Rule Payment Gate Math ─────────────────────────────────────
  const colorCalm = new Color('#2ee6b6');
  const colorWarn = new Color('#ffb52e');
  const colorAlert = new Color('#ff4257');

  let visibleStage = 1; // 1: Formwork (30%), 2: Rebar (60%), 3: Concrete (95%), 4: Curing (100%)
  let claimedPct = 70;
  let shownClaimed = 0.7;
  let shownVerified = 0.3;
  let rebarMix = 0;
  let concreteMix = 0;
  let curingMix = 0;
  let isHovered = false;

  const getVerifiedPct = () => STAGE_PCTS[visibleStage - 1];

  const getOutcome = () => {
    const verified = getVerifiedPct();
    const gap = claimedPct - verified;
    if (gap <= 5) return { lead: 'Release payout', tone: 'calm' as const, color: colorCalm, gap, verified };
    if (gap <= 12) return { lead: 'Part payment', tone: 'warn' as const, color: colorWarn, gap, verified };
    return { lead: 'Hold & Inspect · ₹0', tone: 'alert' as const, color: colorAlert, gap, verified };
  };

  const say = () => {
    const { lead, tone, color, gap, verified } = getOutcome();
    const sign = gap > 0 ? `+${gap}` : `${gap}`;
    slabLabel.element.textContent = `${STAGE_NAMES[visibleStage - 1]} · ${verified}%`;
    slabLabel.element.dataset.tone = tone === 'alert' ? 'warn' : '';
    gateBeaconMat.color.copy(color);
    gateGlow.material.color.copy(color);
    gateRingMat.color.copy(color);
    report({
      lead,
      text: `Claimed ${claimedPct}% vs Verified ${verified}% · Gap ${sign} pts`,
      tone,
      meter: verified / 100,
    });
  };

  say();

  return {
    root,
    view: {
      center: new Vector3(0.4, 1.32, 0),
      width: 12.1,
      height: 5.9,
      azimuth: 0.42,
      polar: 1.03,
    },
    targets: [slabTarget],
    setTheme: (next: Theme) => {
      paint.setTheme(next);
      lights.setTheme(next);
    },
    hover: (hit) => {
      isHovered = Boolean(hit);
    },
    press: () => {
      visibleStage = (visibleStage % 4) + 1;
      say();
    },
    command: (name, value) => {
      if (name === 'claimed') {
        claimedPct = Math.round(clamp(value) * 100);
        say();
      } else if (name === 'stage') {
        visibleStage = (visibleStage % 4) + 1;
        say();
      } else if (name === 'inflated') {
        visibleStage = 1;
        claimedPct = 70;
        say();
      }
    },
    update: ({ time, delta }) => {
      const targetVerified = getVerifiedPct() / 100;
      const targetClaimed = Math.max(0.02, claimedPct / 100);
      shownVerified = approach(shownVerified, targetVerified, 5.5, delta);
      shownClaimed = approach(shownClaimed, targetClaimed, 6.5, delta);

      // Animate RCC construction stages smoothly
      rebarMix = approach(rebarMix, visibleStage >= 2 ? 1 : 0, 6, delta);
      concreteMix = approach(concreteMix, visibleStage >= 3 ? 1 : 0, 5.5, delta);
      curingMix = approach(curingMix, visibleStage >= 4 ? 1 : 0, 5.5, delta);

      rebarLayer.visible = rebarMix > 0.02;
      rebarLayer.scale.y = Math.max(0.01, rebarMix);
      rebarLayer.position.y = (1 - rebarMix) * -0.18;

      pouredSlab.visible = concreteMix > 0.02;
      pouredSlab.scale.set(1, Math.max(0.02, concreteMix), 1);
      pouredSlab.position.y = mix(1.18, 1.29, concreteMix);

      curingSheet.visible = curingMix > 0.02;
      curingMat.opacity = curingMix * (0.48 + 0.1 * Math.sin(time * 2.5));

      const hoverLift = approach(slabGroup.scale.y, isHovered ? 1.03 : 1, 12, delta);
      slabGroup.scale.set(1, hoverLift, 1);

      // Overhead blind dual-model sweep
      const sweepX = Math.sin(time * 0.95) * 1.85;
      scanCurtain.position.x = sweepX;
      scannerGroup.position.x = SLAB_X + sweepX * 0.25;
      scannerGroup.position.y = 2.65 + Math.sin(time * 1.8) * 0.06;
      beamAmberMat.opacity = 0.2 + 0.08 * Math.sin(time * 3.1);
      beamCyanMat.opacity = 0.2 + 0.08 * Math.cos(time * 3.1);
      curtainMat.color.set(Math.sin(time * 1.6) > 0 ? '#38bdf8' : '#ffb52e');

      // Payment Gate vertical columns (bottom anchored at y=0.46)
      const hC = Math.max(0.04, shownClaimed);
      const hV = Math.max(0.04, shownVerified);
      claimedBar.scale.y = hC;
      claimedBar.position.y = 0.46 + hC * 0.95;
      verifiedBar.scale.y = hV;
      verifiedBar.position.y = 0.46 + hV * 0.95;

      const { color, tone } = getOutcome();
      claimedBarMat.color.lerp(color, 1 - Math.exp(-5 * delta));
      claimedBarMat.emissive.copy(claimedBarMat.color);
      verifiedBarMat.color.copy(colorCalm);
      verifiedBarMat.emissive.copy(colorCalm);

      const wave = (time * (tone === 'alert' ? 1.0 : 0.45)) % 1;
      gateRing.scale.setScalar(tone === 'alert' ? 0.9 + wave * 0.24 : 1);
      gateRingMat.opacity = tone === 'alert' ? (1 - wave) * 0.85 : 0.42;
      gateGlow.scale.setScalar(1.35 + 0.28 * Math.sin(time * (tone === 'alert' ? 6.5 : 2.6)));
    },
  };
};

export default createSitePulseScene;
