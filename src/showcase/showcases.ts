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
];
