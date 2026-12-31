import { getSectionTop } from '../lib/scrollControl';

export const HANDNOTE_ID = 'cs-handnote';

/** `#/handnote/5` opens page 5. A plain `#page-5` would lead to the homepage, see `tidyAddress`. */
export const getHandnoteHash = (page = 0): string => (page > 0 ? `#/handnote/${page}` : '#/handnote');

/** The page in the address bar, 0 when only the handnote is asked for, or null. */
export function getAskedPage(): number | null {
  const match = /^#\/handnote(?:\/(\d{1,3}))?$/.exec(window.location.hash);
  return match ? Number(match[1] ?? 0) : null;
}

/** Where a case study opens: at its handnote when the address asks for it, and otherwise at the top. */
export function getEntryTop(): number {
  const section = getAskedPage() === null ? null : document.getElementById(HANDNOTE_ID);
  return section ? getSectionTop(section) : 0;
}
