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
  PlaneGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import {
  approach,
  ball,
  box,
  breathe,
  choose,
  createGlow,
  createLights,
  cylinder,
  gable,
  mix,
  Model,
  Paint,
  Track,
  type Theme,
} from './kit';
import type { SceneFactory } from './stage';

interface GuarantorShop {
  index: number;
  name: string;
  stake: string;
  z: number;
  approved: boolean;
  level: number;
  target: Mesh;
  group: Group;
  bulbMaterial: MeshBasicMaterial;
  glow: ReturnType<typeof createGlow>;
  ringMaterial: MeshBasicMaterial;
  ring: Mesh;
  label: { element: HTMLElement; position: Vector3 };
  track: Track;
  pulses: ReturnType<typeof createGlow>[];
}

const SHOP_SPECS = [
  { name: 'Shop 1', stake: '৳15,000', z: -2.1, awning: ['#d97706', '#f59e0b'], wall: ['#3d5c8a', '#f6e7d4'], initiallyApproved: true },
  { name: 'Shop 2', stake: '৳20,000', z: 0, awning: ['#0f766e', '#14b8a6'], wall: ['#365b7f', '#e7f2f8'], initiallyApproved: true },
  { name: 'Shop 3', stake: '৳15,000', z: 2.1, awning: ['#be123c', '#f43f5e'], wall: ['#484f7f', '#f8e6ec'], initiallyApproved: false },
] as const;

const AGENT_NAMES = ['Credit', 'Supply', 'Fraud'] as const;
const VAULT_POS = new Vector3(0, 0, 0);
const SUPPLIER_X = 3.7;
const SHOP_X = -3.6;

const createEscrow: SceneFactory = async ({ theme, addLabel, report }) => {
  const root = new Group();
  const paint = new Paint(theme);
  const lights = createLights(theme, 7.2, [-5, 9, 5.5]);
  root.add(lights.group);

  // ─── Diorama Base & Paved Courtyard ────────────────────────────────────────
  const slab = paint.coat(['#0b1830', '#a9bfe2'], { roughness: 0.62 });
  const deck = paint.coat(['#162646', '#d9e5f5'], { roughness: 0.85 });
  const pathStone = paint.coat(['#22375f', '#eff4fc'], { roughness: 0.72 });
  const trim = paint.coat(['#4a6aa6', '#9db5da'], { roughness: 0.55 });
  const concrete = paint.coat(['#8ba3cb', '#f4f7fc'], { roughness: 0.58 });
  const wood = paint.coat(['#a67547', '#c48d55'], { roughness: 0.65 });
  const dark = paint.coat(['#111c33', '#273652'], { roughness: 0.4 });
  const metal = paint.coat(['#9db4dc', '#aebfd9'], { roughness: 0.28, metalness: 0.62 });
  const crateCoat = paint.coat(['#c28a49', '#d8a25f'], { roughness: 0.78 });
  const conduitCoat = paint.coat(['#355b99', '#8fb1e3'], { roughness: 0.45, metalness: 0.25 });

  const base = new Model();
  base.add(box(11.4, 0.46, 8.2, 0.2), slab, { at: [0, -0.25, 0] });
  base.add(box(10.8, 0.06, 7.6, 0.04), deck, { at: [0, 0.01, 0] });
  // Walkways connecting shops, vault, and wholesale depot.
  base.add(box(8.8, 0.025, 1.35, 0.01), pathStone, { at: [0.05, 0.052, 0] });
  base.add(box(1.5, 0.025, 6.2, 0.01), pathStone, { at: [SHOP_X + 0.1, 0.052, 0] });
  // Recessed conduit rails linking shops -> vault -> supplier.
  for (const spec of SHOP_SPECS) {
    base.add(box(2.5, 0.022, 0.08, 0.006), conduitCoat, { at: [SHOP_X + 1.4, 0.056, spec.z * 0.48], turn: [0, Math.atan2(spec.z * 0.9, 2.5), 0] });
  }
  base.add(box(2.6, 0.028, 0.14, 0.008), conduitCoat, { at: [1.85, 0.058, 0] });
  base.add(box(2.6, 0.016, 0.04, 0.004), metal, { at: [1.85, 0.072, -0.05] });
  base.add(box(2.6, 0.016, 0.04, 0.004), metal, { at: [1.85, 0.072, 0.05] });
  // Decorative border trim tiles along courtyard edge.
  for (const sx of [-5.35, 5.35]) {
    base.add(box(0.08, 0.03, 7.4, 0.008), trim, { at: [sx, 0.055, 0] });
  }
  await breathe();
  root.add(base.build());

  // ─── Left Zone: 3 Clickable SME Guarantor Shops ────────────────────────────
  const hitMaterial = new MeshBasicMaterial({ visible: false });
  const shopWindow = paint.coat(['#1f3c68', '#a8d5ff'], { glow: ['#ffd580', '#ffeed1'], glowPower: [0.85, 0.18], roughness: 0.25 });
  const shops: GuarantorShop[] = [];

  for (const [index, spec] of SHOP_SPECS.entries()) {
    await breathe();
    const group = new Group();
    group.position.set(SHOP_X, 0.06, spec.z);

    const wallCoat = paint.coat(spec.wall, { roughness: 0.78 });
    const awningCoat = paint.coat(spec.awning, { roughness: 0.55 });
    const stripeCoat = paint.coat(['#e8eefb', '#ffffff'], { roughness: 0.5 });

    const store = new Model();
    // Stepped platform & main building body
    store.add(box(1.65, 0.08, 1.55, 0.025), concrete, { at: [0, 0.04, 0] });
    store.add(box(1.36, 0.88, 1.24, 0.025), wallCoat, { at: [-0.04, 0.52, 0] });
    // Roof parapet
    store.add(box(1.48, 0.09, 1.36, 0.02), trim, { at: [-0.04, 0.99, 0] });
    // Shopfront window facing east (+x) toward the vault
    store.add(box(0.04, 0.44, 0.86, 0.01), dark, { at: [0.64, 0.4, 0] });
    store.add(new PlaneGeometry(0.76, 0.36), shopWindow, { at: [0.665, 0.4, 0], turn: [0, Math.PI / 2, 0] });
    // Striped front awning
    for (let s = 0; s < 5; s++) {
      store.add(box(0.36, 0.045, 0.23, 0.008), s % 2 === 0 ? awningCoat : stripeCoat, {
        at: [0.8, 0.72, -0.46 + s * 0.23],
        turn: [0, 0, -0.32],
      });
    }
    // Small stacked merchandise crates beside the shop
    store.add(box(0.24, 0.2, 0.24, 0.012), crateCoat, { at: [0.56, 0.18, 0.56] });
    store.add(box(0.18, 0.16, 0.18, 0.01), wood, { at: [0.54, 0.36, 0.54], turn: [0, 0.25, 0] });
    // Roof beacon mast
    store.add(cylinder(0.018, 0.024, 0.48, 10), metal, { at: [-0.04, 1.24, 0] });

    const bulbMaterial = new MeshBasicMaterial({ toneMapped: false });
    const bulb = new Mesh(ball(0.068, 16), bulbMaterial);
    bulb.position.set(-0.04, 1.5, 0);

    const glow = createGlow('#2ee6b6', 0.85, 0.85);
    glow.position.copy(bulb.position);

    const ringMaterial = new MeshBasicMaterial({ transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false });
    const ring = new Mesh(new TorusGeometry(0.95, 0.018, 8, 48), ringMaterial);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.03, 0);
    ring.renderOrder = 3;

    const target = new Mesh(box(1.9, 1.65, 1.65), hitMaterial);
    target.position.set(0, 0.78, 0);
    target.userData.shopIndex = index;

    group.add(store.build(), bulb, glow, ring, target);
    root.add(group);

    const label = addLabel(spec.name, new Vector3(SHOP_X - 0.04, 1.88, spec.z), 'showcase-label--dot');

    // Conduit pulse path: Shop -> Vault
    const track = new Track([
      new Vector3(SHOP_X + 0.85, 0.14, spec.z),
      new Vector3(SHOP_X + 1.9, 0.14, spec.z * 0.45),
      new Vector3(-1.12, 0.14, spec.z * 0.2),
    ]);
    const pulses = Array.from({ length: 4 }, () => {
      const p = createGlow('#2ee6b6', 0.34, 0.95);
      root.add(p);
      return p;
    });

    shops.push({
      index,
      name: spec.name,
      stake: spec.stake,
      z: spec.z,
      approved: spec.initiallyApproved,
      level: spec.initiallyApproved ? 1 : 0,
      target,
      group,
      bulbMaterial,
      glow,
      ringMaterial,
      ring,
      label,
      track,
      pulses,
    });
  }

  await breathe();
  // ─── Center Zone: Programmable B2B Escrow Vault ────────────────────────────
  const vaultGroup = new Group();
  vaultGroup.position.copy(VAULT_POS);
  const plinth = new Model();
  plinth.add(cylinder(1.42, 1.56, 0.14, 8), dark, { at: [0, 0.09, 0] });
  plinth.add(cylinder(1.18, 1.28, 0.16, 8), concrete, { at: [0, 0.24, 0] });
  plinth.add(cylinder(0.88, 0.96, 0.08, 8), trim, { at: [0, 0.36, 0] });
  // Base collar & top cap ring around the glass dome
  plinth.add(cylinder(0.76, 0.82, 0.09, 24), metal, { at: [0, 0.42, 0] });
  plinth.add(cylinder(0.76, 0.76, 0.06, 24), metal, { at: [0, 1.88, 0] });
  // 4 thin vertical structural struts framing the glass cylinder
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    plinth.add(cylinder(0.02, 0.02, 1.46, 8), metal, { at: [Math.cos(a) * 0.77, 1.15, Math.sin(a) * 0.77] });
  }
  vaultGroup.add(plinth.build());

  const domeGlass = paint.coat(['#8ec5ff', '#b9daff'], { roughness: 0.06, metalness: 0.18, opacity: 0.2 });
  const dome = new Mesh(new CylinderGeometry(0.74, 0.74, 1.42, 32, 1, true), domeGlass);
  dome.position.y = 1.15;
  dome.renderOrder = 5;
  vaultGroup.add(dome);

  // Inner floating escrow core cube + locking torus rings
  const coreMaterial = new MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 1.0,
    roughness: 0.2,
    metalness: 0.72,
  });
  const coreCube = new Mesh(box(0.54, 0.54, 0.54, 0.06), coreMaterial);
  coreCube.castShadow = true;
  coreCube.position.y = 1.14;
  vaultGroup.add(coreCube);

  const coreGlow = createGlow('#38bdf8', 1.9, 0.6);
  coreGlow.position.y = 1.14;
  vaultGroup.add(coreGlow);

  const holoRingMat = new MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.85, toneMapped: false, side: DoubleSide, depthWrite: false });
  const ringOuter = new Mesh(new TorusGeometry(0.95, 0.02, 10, 56), holoRingMat);
  ringOuter.rotation.x = Math.PI / 2;
  ringOuter.position.y = 1.14;
  const ringInner = new Mesh(new TorusGeometry(0.56, 0.016, 8, 48), holoRingMat);
  ringInner.position.y = 1.14;
  vaultGroup.add(ringOuter, ringInner);

  // Shield cylinder shown softly during risk alert freeze
  const shieldMat = new MeshBasicMaterial({
    color: '#ff3b4e',
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
  });
  const shield = new Mesh(new CylinderGeometry(1.06, 1.06, 1.8, 32, 1, true), shieldMat);
  shield.position.y = 1.14;
  shield.renderOrder = 6;
  vaultGroup.add(shield);

  // 3 Orbiting AI Risk Agent drones
  const agentMat = new MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.2, roughness: 0.25, metalness: 0.4 });
  const agentBody = new IcosahedronGeometry(0.11, 0);
  const agents = AGENT_NAMES.map(() => {
    const group = new Group();
    const mesh = new Mesh(agentBody, agentMat);
    mesh.castShadow = true;
    const halo = createGlow('#38bdf8', 0.56, 0.72);
    group.add(mesh, halo);
    vaultGroup.add(group);
    return { group, halo };
  });

  root.add(vaultGroup);
  addLabel('Escrow Vault', new Vector3(0, 2.38, 0));

  await breathe();
  // ─── Right Zone: Verified Wholesale Supplier Depot ─────────────────────────
  const depot = new Group();
  depot.position.set(SUPPLIER_X, 0.06, 0);
  const warehouseWall = paint.coat(['#324d7a', '#e8eef8'], { roughness: 0.72 });
  const warehouseRoof = paint.coat(['#223b66', '#4a6ea8'], { roughness: 0.48 });
  const truckCab = paint.coat(['#f59e0b', '#f59e0b'], { roughness: 0.35, metalness: 0.1 });
  const truckBox = paint.coat(['#e8eefb', '#f8fafc'], { roughness: 0.45 });

  const supplier = new Model();
  // Loading dock platform
  supplier.add(box(2.55, 0.16, 4.4, 0.04), concrete, { at: [0, 0.08, 0] });
  // Main warehouse structure
  supplier.add(box(1.9, 1.38, 3.05, 0.03), warehouseWall, { at: [0.16, 0.85, -0.45] });
  supplier.add(gable(3.32, 0.58, 2.15), warehouseRoof, { at: [0.16, 1.54, -0.45], turn: [0, Math.PI / 2, 0] });
  // Dual rolling bay doors facing the vault (-x)
  for (const dz of [-1.15, 0.25]) {
    supplier.add(box(0.06, 0.92, 0.96, 0.015), dark, { at: [-0.79, 0.62, dz] });
    for (let s = 0; s < 5; s++) {
      supplier.add(box(0.03, 0.04, 0.86, 0.004), metal, { at: [-0.81, 0.26 + s * 0.17, dz] });
    }
  }
  // Wholesale delivery truck parked by the dock
  supplier.add(box(1.18, 0.66, 0.58, 0.03), truckBox, { at: [-0.2, 0.62, 1.48] });
  supplier.add(box(0.46, 0.44, 0.54, 0.04), truckCab, { at: [-0.94, 0.5, 1.48] });
  supplier.add(box(0.04, 0.18, 0.46, 0.008), shopWindow, { at: [-1.17, 0.56, 1.48] });
  for (const [wx, wz] of [[-0.9, 1.76], [-0.9, 1.2], [0.05, 1.76], [0.05, 1.2]]) {
    supplier.add(cylinder(0.11, 0.11, 0.06, 16), dark, { at: [wx, 0.27, wz], turn: [Math.PI / 2, 0, 0] });
  }
  depot.add(supplier.build());

  // Animated shipment pallets that lift/glow when escrow releases
  const palletGroup = new Group();
  const palletModel = new Model();
  for (const [px, py, pz, s] of [
    [-0.96, 0.3, -1.15, 0.28],
    [-0.96, 0.58, -1.15, 0.24],
    [-0.96, 0.3, 0.25, 0.28],
    [-0.96, 0.3, -0.78, 0.22],
  ]) {
    palletModel.add(box(s, s, s, 0.015), crateCoat, { at: [px, py, pz] });
  }
  palletGroup.add(palletModel.build());
  depot.add(palletGroup);

  const supplierGlow = createGlow('#ffd27a', 1.4, 0.25);
  supplierGlow.position.set(-0.92, 0.72, -0.45);
  depot.add(supplierGlow);
  root.add(depot);
  addLabel('Wholesale Supplier', new Vector3(SUPPLIER_X + 0.15, 2.38, -0.45));

  // Vault -> Supplier direct settlement rail pulses
  const settlementTrack = new Track([new Vector3(1.12, 0.18, 0), new Vector3(2.85, 0.18, 0)]);
  const settlementPulses = Array.from({ length: 6 }, () => {
    const p = createGlow('#ffd54a', 0.44, 0);
    root.add(p);
    return p;
  });

  // ─── State & Controls ──────────────────────────────────────────────────────
  let isRiskAlert = false;
  let isReleased = false;
  let releaseLevel = 0;
  let riskLevel = 0;
  let hoveredShop: GuarantorShop | null = null;
  const tip = addLabel('', new Vector3(), 'showcase-label--tip');

  const colorCalm = new Color('#2ee6b6');
  const colorCyan = new Color('#38bdf8');
  const colorWarn = new Color('#ffb52e');
  const colorAlert = new Color('#ff3b4e');
  const colorGold = new Color('#ffd54a');

  const approvedCount = () => shops.filter((s) => s.approved).length;

  const say = () => {
    const count = approvedCount();
    const active = isRiskAlert ? ['risk'] : [];

    shops.forEach((shop) => {
      const tone = isRiskAlert ? 'alert' : shop.approved ? 'calm' : 'warn';
      const col = tone === 'alert' ? colorAlert : tone === 'calm' ? colorCalm : colorWarn;
      shop.bulbMaterial.color.copy(col);
      shop.glow.material.color.copy(col);
      shop.ringMaterial.color.copy(col);
      shop.label.element.dataset.tone = tone;
    });

    if (isRiskAlert) {
      report({
        lead: 'Risk freeze',
        text: 'AI risk agents paused payout pending audit',
        tone: 'alert',
        meter: 0.15,
        active,
      });
    } else if (isReleased && count === shops.length) {
      report({
        lead: 'Escrow released',
        text: 'Direct B2B payout sent to verified supplier',
        tone: 'calm',
        meter: 1,
        active,
      });
    } else if (count === shops.length) {
      report({
        lead: '3 / 3 guarantors',
        text: 'Quorum reached · ready to release B2B escrow',
        tone: 'calm',
        meter: 1,
        active,
      });
    } else {
      report({
        lead: `${count} / ${shops.length} guarantors`,
        text: `Waiting on ${shops.length - count} merchant${shops.length - count === 1 ? '' : 's'} before B2B release`,
        tone: count === 0 ? 'alert' : 'warn',
        meter: count / shops.length,
        active,
      });
    }
  };

  const setTheme = (next: Theme) => {
    paint.setTheme(next);
    lights.setTheme(next);
    domeGlass.opacity = choose(next, [0.22, 0.28]);
  };
  setTheme(theme);
  say();

  return {
    root,
    view: { center: new Vector3(0.05, 0.72, 0.1), width: 12.8, height: 8.4, azimuth: -0.42, polar: 0.86 },
    targets: shops.map((s) => s.target),
    setTheme,
    hover: (hit) => {
      const idx = hit?.object.userData.shopIndex as number | undefined;
      hoveredShop = idx !== undefined ? shops[idx] ?? null : null;
      tip.element.classList.toggle('is-shown', hoveredShop !== null);
      if (!hoveredShop) return;
      const status = isRiskAlert ? 'Frozen' : hoveredShop.approved ? 'Approved' : 'Pending';
      tip.position.set(SHOP_X - 0.04, 2.25, hoveredShop.z);
      tip.element.textContent = `${hoveredShop.stake} · ${status}`;
    },
    press: (hit) => {
      const idx = hit?.object.userData.shopIndex as number | undefined;
      if (idx === undefined) return;
      const shop = shops[idx];
      shop.approved = !shop.approved;
      if (!shop.approved) isReleased = false;
      else if (approvedCount() === shops.length && !isRiskAlert) isReleased = true;
      say();
    },
    command: (name) => {
      if (name === 'release') {
        if (isRiskAlert) {
          say();
          return;
        }
        shops.forEach((s) => (s.approved = true));
        isReleased = true;
      } else if (name === 'risk') {
        isRiskAlert = !isRiskAlert;
        if (isRiskAlert) isReleased = false;
        else if (approvedCount() === shops.length) isReleased = true;
      } else if (name === 'reset') {
        isRiskAlert = false;
        isReleased = false;
        shops.forEach((s, i) => (s.approved = SHOP_SPECS[i].initiallyApproved));
      }
      say();
    },
    update: ({ time, delta, step }) => {
      releaseLevel = approach(releaseLevel, isReleased && !isRiskAlert ? 1 : 0, 3.6, delta);
      riskLevel = approach(riskLevel, isRiskAlert ? 1 : 0, 4.5, delta);

      // Update shops
      shops.forEach((shop, i) => {
        shop.level = approach(shop.level, shop.approved ? 1 : 0, 5, delta);
        const scale = approach(shop.group.scale.x, shop === hoveredShop ? 1.07 : 1, 12, delta);
        shop.group.scale.setScalar(scale);

        const beat = shop.approved && !isRiskAlert ? 0.65 + 0.25 * Math.sin(time * 2.8 + i) : 0.5 + 0.5 * Math.sin(time * (isRiskAlert ? 7 : 3.5) + i);
        shop.glow.scale.setScalar(0.58 + beat * 0.28);
        const wave = (time * (isRiskAlert ? 0.9 : 0.45) + i * 0.25) % 1;
        shop.ring.scale.setScalar(shop.approved && !isRiskAlert ? 1 : 0.88 + wave * 0.24);
        shop.ringMaterial.opacity = shop.approved && !isRiskAlert ? 0.42 : (1 - wave) * 0.8;

        // Conduit pulses from shop to vault
        shop.pulses.forEach((pulse, k) => {
          const active = shop.approved && !isRiskAlert;
          pulse.visible = active;
          if (!active) return;
          shop.track.at(((time * 0.42 + k / shop.pulses.length + i * 0.17) % 1) * shop.track.length, pulse.position);
          pulse.material.color.copy(isReleased ? colorGold : colorCalm);
          pulse.scale.setScalar(0.28 + releaseLevel * 0.14);
        });
      });

      // Update central vault core & rings
      const targetCoreColor = isRiskAlert ? colorAlert : isReleased ? colorGold : colorCyan;
      coreMaterial.color.lerp(targetCoreColor, 1 - Math.exp(-5 * delta));
      coreMaterial.emissive.copy(coreMaterial.color);
      coreMaterial.emissiveIntensity = mix(0.85, 1.55, Math.max(releaseLevel, riskLevel));
      coreCube.position.y = mix(1.12, 1.38, releaseLevel) - riskLevel * 0.26 + Math.sin(time * 1.9) * 0.04 * (1 - riskLevel);
      coreCube.rotation.y += step * (0.55 + releaseLevel * 1.8) * (1 - riskLevel * 0.85);
      coreCube.rotation.x = Math.sin(time * 0.8) * 0.18 * (1 - riskLevel);

      coreGlow.position.y = coreCube.position.y;
      coreGlow.material.color.copy(coreMaterial.color);
      coreGlow.material.opacity = 0.48 + 0.3 * Math.max(releaseLevel, riskLevel);

      holoRingMat.color.copy(coreMaterial.color);
      ringOuter.rotation.z += step * (0.5 + releaseLevel * 1.2);
      ringInner.rotation.y -= step * (0.85 + releaseLevel * 1.5);
      ringInner.rotation.x += step * 0.35;

      shieldMat.opacity = riskLevel * (0.28 + 0.18 * Math.sin(time * 6));
      shield.visible = riskLevel > 0.02;

      // Orbiting AI risk agents
      agentMat.color.copy(isRiskAlert ? colorAlert : colorCyan);
      agentMat.emissive.copy(agentMat.color);
      agents.forEach(({ group, halo }, i) => {
        const angle = time * (isRiskAlert ? 0.55 : 0.92 + releaseLevel * 0.45) + (i / agents.length) * Math.PI * 2;
        const radius = 1.28 + Math.sin(time * 1.7 + i) * 0.06;
        group.position.set(Math.cos(angle) * radius, 1.48 + Math.sin(time * 2.4 + i * 2) * 0.14, Math.sin(angle) * radius);
        group.rotation.y = -angle;
        halo.material.color.copy(agentMat.color);
      });

      // Direct B2B settlement pulses -> wholesale supplier
      settlementPulses.forEach((pulse, k) => {
        pulse.visible = releaseLevel > 0.04;
        if (!pulse.visible) return;
        settlementTrack.at(((time * 0.72 + k / settlementPulses.length) % 1) * settlementTrack.length, pulse.position);
        pulse.material.opacity = releaseLevel * 0.95;
        pulse.scale.setScalar(0.32 + releaseLevel * 0.18);
      });

      palletGroup.position.y = releaseLevel * 0.06 + (releaseLevel > 0.5 ? Math.sin(time * 3) * 0.015 : 0);
      supplierGlow.material.opacity = mix(0.18, 0.78, releaseLevel);
    },
  };
};

export default createEscrow;
