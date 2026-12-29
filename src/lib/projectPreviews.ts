export const CAPTURED_PROJECT_PREVIEWS: ReadonlySet<string> = new Set([
  'dhakapath',
  'hydrosense-swot',
  'kendrafi',
  'duipata',
  'sitepulse-5d',
  'jarvis-ai',
  'vantage-arm-simulation',
  'internlink',
  'shasthyahub-ai',
  'officevolt',
  'heaven-furniture-mart',
  'campusos',
  'eventify',
  'interactive-portfolio',
  'lockin',
]);

export const CAPTURED_PROJECT_CARD_ART: ReadonlySet<string> = new Set([
  'dhakapath',
  'hydrosense-swot',
  'kendrafi',
  'duipata',
  'sitepulse-5d',
  'jarvis-ai',
  'vantage-arm-simulation',
  'internlink',
  'shasthyahub-ai',
  'officevolt',
  'heaven-furniture-mart',
  'campusos',
  'eventify',
  'interactive-portfolio',
  'zenith-protocol',
  'mrp',
  'lockin',
  'fire-fighting-bot',
]);

export function getProjectPreviewImage(slug: string): string | null {
  const normalized = slug.toLowerCase().trim();
  if (!CAPTURED_PROJECT_PREVIEWS.has(normalized)) return null;
  return `${import.meta.env.BASE_URL}projects/${normalized}.webp`;
}

export function getProjectCardImage(slug: string): string | null {
  const normalized = slug.toLowerCase().trim();
  if (!CAPTURED_PROJECT_CARD_ART.has(normalized)) return null;
  return `${import.meta.env.BASE_URL}projects/cards/${normalized}.webp`;
}
