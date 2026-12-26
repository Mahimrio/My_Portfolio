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
  | { kind: 'slider'; command: string; label: string; initial: number };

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
    description: 'A 3D model of the Haor basin. A satellite scans the land, and villages report danger as the water rises.',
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
    description: 'A 3D model of an office with three rooms. Every fan and light can be switched, and a gauge shows the power in use.',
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
    description: 'A 3D model of KendraFi B2B escrow. Three merchant shops guarantee a restock loan guarded by AI risk agents before funds release directly to a verified supplier.',
    controls: [
      { kind: 'button', command: 'release', label: 'Release escrow' },
      { kind: 'toggle', command: 'risk', label: 'Risk alert' },
      { kind: 'button', command: 'reset', label: 'Reset' },
    ],
    start: { lead: '2 / 3 guarantors', text: 'Waiting on 1 merchant before B2B release', tone: 'warn', meter: 2 / 3 },
    load: () => import('./escrowScene'),
  },
  {
    slug: 'shasthyahub-ai',
    inMoreBuilds: true,
    hint: { mouse: 'Click an AI station to inspect it', touch: 'Tap an AI station to inspect it' },
    description: 'A 3D model of a rural health clinic running Nayan AI eye screening, ScriptGuard prescription OCR, and GlycoVision meal analysis with offline PWA and emergency triage modes.',
    controls: [
      { kind: 'button', command: 'cycle', label: 'Next AI agent' },
      { kind: 'toggle', command: 'offline', label: 'Offline PWA' },
      { kind: 'toggle', command: 'emergency', label: 'Urgent triage' },
    ],
    start: { lead: 'Nayan AI active', text: 'Online cloud sync · Gemini & Groq ready', tone: 'calm' },
    load: () => import('./clinicScene'),
  },
  {
    slug: 'campusos',
    hint: { mouse: 'Click a building or notice board', touch: 'Tap a building or notice board' },
    description: 'A 3D model of a university campus powered by an AI agent, real-time room booking, Gemini Vision notice scanning, and an immutable public audit trail pillar.',
    controls: [
      { kind: 'button', command: 'book', label: 'AI book room' },
      { kind: 'button', command: 'scan', label: 'Vision scan' },
      { kind: 'toggle', command: 'conflict', label: 'Room conflict' },
    ],
    start: { lead: 'Campus synced', text: '5 live modules · AI agent standing by', tone: 'calm', meter: 0.45 },
    load: () => import('./campusScene'),
  },
];
