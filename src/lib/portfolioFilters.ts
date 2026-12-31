import type { CertificateItem, ProjectItem } from '../types/portfolio';
import { toProjectSlug } from './projectSlug';

export type ProjectFilterId =
  | 'all'
  | 'academic'
  | 'hackathon'
  | 'ai-engineering'
  | 'ml-engineering'
  | 'best-of-ui-ux'
  | 'games';

export type CertificateFilterId =
  | 'all'
  | 'honors'
  | 'courses'
  | 'participation'
  | 'podium-finish';

export const PROJECT_FILTER_META: { id: ProjectFilterId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'academic', label: 'Academic' },
  { id: 'hackathon', label: 'Hackathon' },
  { id: 'ai-engineering', label: 'AI Engineering' },
  { id: 'ml-engineering', label: 'ML Engineering' },
  { id: 'best-of-ui-ux', label: 'Best of UI/UX' },
  { id: 'games', label: 'Games' },
];

export const CERTIFICATE_FILTER_META: { id: CertificateFilterId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'honors', label: 'Honors' },
  { id: 'courses', label: 'Courses' },
  { id: 'participation', label: 'Participation' },
  { id: 'podium-finish', label: 'Podium Finish' },
];

const CURATED_PROJECT_CATEGORIES: Record<string, Exclude<ProjectFilterId, 'all'>[]> = {
  dhakapath: ['hackathon', 'best-of-ui-ux'],
  'hydrosense-swot': ['hackathon'],
  kendrafi: ['hackathon'],
  duipata: ['hackathon', 'ai-engineering'],
  'sitepulse-5d': ['hackathon', 'ai-engineering'],
  'jarvis-ai': ['ai-engineering', 'best-of-ui-ux'],
  'vantage-arm-simulation': ['hackathon', 'ai-engineering'],
  internlink: ['academic'],
  'shasthyahub-ai': ['hackathon'],
  officevolt: ['hackathon'],
  'heaven-furniture-mart': ['hackathon', 'best-of-ui-ux'],
  campusos: ['hackathon', 'best-of-ui-ux'],
  eventify: ['academic'],
  'interactive-portfolio': ['best-of-ui-ux'],
  'zenith-protocol': ['best-of-ui-ux', 'games'],
  mrp: ['academic'],
  lockin: ['academic', 'best-of-ui-ux'],
  'fire-fighting-bot': ['academic'],
};

export function getProjectCategories(
  project: ProjectItem
): Exclude<ProjectFilterId, 'all'>[] {
  const slug = toProjectSlug(project.title);
  const curated = CURATED_PROJECT_CATEGORIES[slug];
  if (curated) return curated;

  const haystack = [
    project.title,
    project.subtitle,
    project.description,
    project.tags.join(' '),
  ]
    .join(' ')
    .toLowerCase();

  const matched = new Set<Exclude<ProjectFilterId, 'all'>>();
  if (/hackathon|space apps|techathon|sciblitz|congress|carnival/.test(haystack)) {
    matched.add('hackathon');
  }
  if (/\bai\b|gemini|llm|agent|vision|ocr|deepseek|groq|llama|ml\b/.test(haystack)) {
    matched.add('ai-engineering');
  }
  if (/machine learning|deep learning|neural network|pytorch|tensorflow|scikit|\bmnist\b/.test(haystack)) {
    matched.add('ml-engineering');
  }
  if (/ui\/ux|design|luxury|gsap|portfolio|animation|tailwind|lenis/.test(haystack)) {
    matched.add('best-of-ui-ux');
  }
  if (/cse\s?\d{4}|aust|university|semester|academic|arduino|proteus|course/.test(haystack)) {
    matched.add('academic');
  }
  if (/\bgame\b|\bgaming\b|arcade|unity|godot|phaser/.test(haystack)) {
    matched.add('games');
  }

  return Array.from(matched);
}

export function getCertificateCategories(
  cert: CertificateItem
): Exclude<CertificateFilterId, 'all'>[] {
  const haystack = [
    cert.title,
    cert.issuer,
    cert.description,
    cert.previewTags?.topRight ?? '',
    cert.previewTags?.footerText ?? '',
  ]
    .join(' ')
    .toLowerCase();

  const matched = new Set<Exclude<CertificateFilterId, 'all'>>();

  if (/runner\s*up|1st\s*place|2nd\s*place|3rd\s*place|champion|winner/.test(haystack)) {
    matched.add('podium-finish');
    matched.add('honors');
  }

  if (/galactic problem solver|certificate of achievement|honors|award|finalist|excellence/.test(haystack)) {
    matched.add('honors');
  }

  if (/course|coursework|foundations|unpacking ai|bootcamp|training|certification program/.test(haystack)) {
    matched.add('courses');
  }

  if (/participation|participated|seminar|galactic problem solver/.test(haystack)) {
    matched.add('participation');
  }

  if (matched.size === 0) {
    matched.add('participation');
  }

  return Array.from(matched);
}

/** Skills that projects list under another name. */
const SKILL_ALIASES: Record<string, string[]> = {
  'php laravel': ['laravel', 'php'],
  mssql: ['sql server', 'microsoft sql server'],
};

/** "React.js" and "React 18+" both start with "react". */
const toTechName = (value: string): string =>
  value.toLowerCase().replace(/\.js\b/g, '').replace(/\s+/g, ' ').trim();

/** Whether a technology tag such as "Next.js 15" names the skill. */
export function tagNamesSkill(tag: string, skill: string): boolean {
  const names = [toTechName(skill), ...(SKILL_ALIASES[skill.toLowerCase()] ?? [])];
  const tech = toTechName(tag);
  return names.some((name) => tech === name || tech.startsWith(`${name} `));
}

/** Whether a project's tags, title or subtitle name the skill. */
export function projectUsesSkill(project: ProjectItem, skill: string): boolean {
  if (project.tags.some((tag) => tagNamesSkill(tag, skill))) return true;

  // Very short names such as "C" would match by accident in ordinary text.
  if (skill.length < 3) return false;
  const words = `${project.title} ${project.subtitle}`.toLowerCase().split(/[^a-z0-9.+#]+/);
  return words.includes(skill.toLowerCase());
}
