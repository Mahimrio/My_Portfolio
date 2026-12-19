export function toProjectSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getProjectSlugFromHash(hash?: string): string | null {
  const value = hash ?? (typeof window !== 'undefined' ? window.location.hash : '');
  const match = value.match(/^#\/projects\/([^/?#]+)/i);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}
