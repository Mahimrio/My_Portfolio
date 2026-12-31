import type { SceneFactory } from './stage';

/** What a model says about itself. Shown as text next to it. */
export interface ShowcaseReport {
  lead: string;
  text: string;
  tone: 'calm' | 'warn' | 'alert';
  /** From 0 to 1, for models with a gauge. */
  meter?: number;
  /** Commands that are switched on. */
  active?: string[];
  /** The model shows night, whatever the theme. */
  isNight?: boolean;
}

export type ShowcaseControl =
  | { kind: 'button' | 'toggle'; command: string; label: string }
  | { kind: 'slider'; command: string; label: string; initial: number }
  | { kind: 'joystick'; command: string; label: string };

export interface Showcase {
  slug: string;
  /** When true, the 3D model lives inside "More Builds" instead of the always-visible featured list. */
  inMoreBuilds?: boolean;
  /** Tells visitors what they can do, with a mouse and by touch. */
  hint: { mouse: string; touch: string };
  /** Describes the model to people who cannot see it. */
  description: string;
  controls: ShowcaseControl[];
  start: ShowcaseReport;
  load: () => Promise<{ default: SceneFactory }>;
}

/** The featured projects, in order. Each has a 3D model that does what the project does. */
export const SHOWCASES: Showcase[] = [
  {
    slug: 'dhakapath',
    hint: { mouse: 'Click any road to block it', touch: 'Tap any road to block it' },
    description: 'A 3D model of a small Dhaka. A bus drives from Shahbagh to Motijheel and finds another way when roads are blocked.',
    controls: [
      { kind: 'button', command: 'block', label: 'Block a road' },
      { kind: 'toggle', command: 'rain', label: 'Rain' },
      { kind: 'button', command: 'reset', label: 'Reset' },
    ],
    start: { lead: 'Route found', text: 'Shahbagh to Motijheel by bus', tone: 'calm' },
    load: () => import('./cityScene'),
  },
  {
    slug: 'hydrosense-swot',
    hint: { mouse: 'Move over the land to scan it', touch: 'Tap the land to scan it' },
    description: 'A 3D model of the Haor basin. A satellite scans the land, villages report danger as the water rises, and a school on stilts serves as shelter.',
    controls: [
      { kind: 'slider', command: 'level', label: 'Water level', initial: 0.12 },
      { kind: 'button', command: 'flood', label: 'Flash flood' },
    ],
    start: { lead: 'River normal', text: 'All 5 villages are above the water', tone: 'calm' },
    load: () => import('./floodScene'),
  },
  {
    slug: 'officevolt',
    hint: { mouse: 'Click a fan or a light to switch it', touch: 'Tap a fan or a light to switch it' },
    description: 'A 3D model of an office with three rooms. People work at their desks, every fan and light can be switched, and a gauge shows the power in use.',
    controls: [
      { kind: 'toggle', command: 'night', label: 'After hours' },
      { kind: 'button', command: 'on', label: 'All on' },
      { kind: 'button', command: 'off', label: 'All off' },
    ],
    start: { lead: '0 W', text: '15 devices in 3 rooms', tone: 'calm', meter: 0 },
    load: () => import('./officeScene'),
  },
  {
    slug: 'kendrafi',
    hint: { mouse: 'Click a shop to toggle its guarantee', touch: 'Tap a shop to toggle its guarantee' },
    description: 'A 3D model of KendraFi B2B escrow. Three market shops guarantee a loan that is locked in a vault and watched by AI risk agents. When all three agree, the vault opens, the supplier is paid directly, and a truck brings the stock to the shops.',
    controls: [
      { kind: 'button', command: 'release', label: 'Release escrow' },
      { kind: 'toggle', command: 'risk', label: 'Risk alert' },
      { kind: 'button', command: 'reset', label: 'Reset' },
    ],
    start: { lead: '2 / 3 guarantors', text: 'Waiting on 1 merchant before B2B release', tone: 'warn', meter: 2 / 3 },
    load: () => import('./escrowScene'),
  },
  {
    slug: 'campusos',
    hint: { mouse: 'Click a building or notice board', touch: 'Tap a building or notice board' },
    description: 'A 3D model of a university campus powered by an AI agent, with rooms that show whether they are free, a notice board read by Gemini Vision, and an audit trail that grows with every change.',
    controls: [
      { kind: 'button', command: 'book', label: 'AI book room' },
      { kind: 'button', command: 'scan', label: 'Vision scan' },
      { kind: 'toggle', command: 'conflict', label: 'Room conflict' },
    ],
    start: { lead: 'Campus synced', text: '5 live modules · AI agent standing by', tone: 'calm', meter: 0.45 },
    load: () => import('./campusScene'),
  },
  {
    slug: 'vantage-arm-simulation',
    hint: { mouse: 'Drag the joystick or click any key', touch: 'Drag the joystick or tap any key' },
    description: 'A 3D model of the Vantage Arm Simulation. An industrial arm with a stylus types a PIN on a panel with six keys. A joystick steers it, and the MotionController shows its joint angles.',
    controls: [
      { kind: 'joystick', command: 'joy', label: 'Joystick' },
      { kind: 'button', command: 'press', label: 'Press key' },
      { kind: 'button', command: 'pin', label: 'Auto PIN' },
      { kind: 'button', command: 'home', label: 'Home' },
    ],
    start: { lead: 'Ready · Home', text: 'Drag joystick to steer arm or click any key', tone: 'calm', meter: 0 },
    load: () => import('./armScene'),
  },
  {
    slug: 'duipata',
    inMoreBuilds: true,
    hint: { mouse: 'Click a server to break or fix it', touch: 'Tap a server to break or fix it' },
    description: 'A 3D model of DuiPata CHA-BAGAN OPS AI. Three servers stand in a tea garden. An AI proposes a fix, which has to pass four safety gates on a belt before the pull request is merged. A kill switch stops it.',
    controls: [
      { kind: 'button', command: 'approve', label: 'Revert PR' },
      { kind: 'toggle', command: 'failover', label: 'Ollama fallback' },
      { kind: 'toggle', command: 'killswitch', label: 'Kill switch' },
    ],
    start: { lead: '1 fault attributed', text: 'DB drift detected · Groq primary online', tone: 'warn', meter: 0.75 },
    load: () => import('./opsScene'),
  },
  {
    slug: 'sitepulse-5d',
    inMoreBuilds: true,
    hint: { mouse: 'Click the RCC slab to advance stages', touch: 'Tap the RCC slab to advance stages' },
    description: 'A 3D model of SitePulse-5D. A phone scans a concrete slab on a building site, and a payment gate compares the progress the contractor claims with what the photos prove.',
    controls: [
      { kind: 'slider', command: 'claimed', label: 'Claimed %', initial: 0.7 },
      { kind: 'button', command: 'stage', label: 'Next stage' },
      { kind: 'button', command: 'inflated', label: 'Inflated bill' },
    ],
    start: { lead: 'Hold & Inspect · ₹0', text: 'Claimed 70% vs Verified 30% · Gap +40 pts', tone: 'alert', meter: 0.3 },
    load: () => import('./sitepulseScene'),
  },
  {
    slug: 'jarvis-ai',
    inMoreBuilds: true,
    hint: { mouse: 'Click the core to cycle protocol modes', touch: 'Tap the core to cycle protocol modes' },
    description: 'A 3D model of JARVIS AI. An orb made of points listens, thinks and speaks. Around it stand a microphone, a processor, a laptop and a loudspeaker, which light up when they are at work.',
    controls: [
      { kind: 'button', command: 'wake', label: 'Hey Jarvis' },
      { kind: 'button', command: 'protocol', label: 'Next mode' },
      { kind: 'toggle', command: 'offline', label: 'Offline voice' },
    ],
    start: { lead: 'Standby', text: 'Silent boot · Say "Hey Jarvis" or click core · Offline loop ON', tone: 'calm', meter: 0.16, active: ['offline'] },
    load: () => import('./jarvisScene'),
  },
  {
    slug: 'fire-fighting-bot',
    inMoreBuilds: true,
    hint: { mouse: 'Click the floor to spark a fire', touch: 'Tap the floor to spark a fire' },
    description: 'A 3D model of an autonomous Arduino 4WD fire-fighting robot. It drives through a home with a kitchen, finds a fire with three flame sensors, and puts it out with a jet of water.',
    controls: [
      { kind: 'button', command: 'ignite', label: 'Spark fire' },
      { kind: 'button', command: 'spray', label: 'Test pump' },
      { kind: 'toggle', command: 'hold', label: 'Hold position' },
    ],
    start: { lead: 'Flame detected', text: 'IR sensors locked · Driving to the paper bin', tone: 'alert', meter: 1 },
    load: () => import('./firebotScene'),
  },
  {
    slug: 'shasthyahub-ai',
    inMoreBuilds: true,
    hint: { mouse: 'Click an AI station to inspect it', touch: 'Tap an AI station to inspect it' },
    description: 'A 3D model of a rural health clinic with three rooms: Nayan AI checks eyes, ScriptGuard reads prescriptions, and GlycoVision looks at meals. It keeps working offline, and an ambulance comes in an emergency.',
    controls: [
      { kind: 'button', command: 'cycle', label: 'Next AI agent' },
      { kind: 'toggle', command: 'offline', label: 'Offline PWA' },
      { kind: 'toggle', command: 'emergency', label: 'Urgent triage' },
    ],
    start: { lead: 'Nayan AI active', text: 'Online cloud sync · Gemini & Groq ready', tone: 'calm' },
    load: () => import('./clinicScene'),
  },
];
