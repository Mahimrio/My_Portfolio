import { getProjectSlugFromHash } from './projectSlug';

const BASE = import.meta.env.BASE_URL;

/** Fired by `navigate`, because the browser reports nothing when a page changes its own address. */
export const NAVIGATE_EVENT = 'app:navigate';

/** The address of a project's own page. The build writes a real file there, see build/projectPages.ts. */
export const getProjectPath = (slug: string): string => `${BASE}projects/${encodeURIComponent(slug)}/`;

export const getProjectUrl = (slug: string): string => window.location.origin + getProjectPath(slug);

export function getProjectSlugFromPath(pathname: string): string | null {
  if (!pathname.startsWith(`${BASE}projects/`)) return null;
  const rest = pathname.slice(`${BASE}projects/`.length);
  return rest.match(/^([a-z0-9-]+)(?:\/(?:index\.html)?)?$/i)?.[1].toLowerCase() ?? null;
}

/** Changes the address without loading a new page. */
export function navigate(path: string): void {
  window.history.pushState(null, '', path);
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}

/**
 * Rewrites two kinds of address to the one that should be shown and shared:
 * old `#/projects/<slug>` links, and homepage sections opened from a project page.
 */
export function tidyAddress(): void {
  const { hash, pathname, search } = window.location;
  const oldSlug = getProjectSlugFromHash(hash);
  let address: string | null = null;
  if (oldSlug) address = getProjectPath(oldSlug.toLowerCase());
  else if (/^#[^/]/.test(hash) && getProjectSlugFromPath(pathname)) address = BASE + search + hash;
  if (address) window.history.replaceState(window.history.state, '', address);
}
