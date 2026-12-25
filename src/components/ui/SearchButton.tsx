import { openQuickSearch, preloadQuickSearch } from '../../lib/overlays';

const isMac = /mac|iphone|ipad/i.test(navigator.userAgent);

/** The navbar button for quick search. */
const SearchButton = () => (
  <button
    type="button"
    className="nav-search-btn"
    onClick={openQuickSearch}
    onPointerEnter={preloadQuickSearch}
    onFocus={preloadQuickSearch}
    aria-label="Search this site"
    aria-keyshortcuts="Control+K Meta+K"
    title={`Search (${isMac ? '⌘ K' : 'Ctrl + K'})`}
  >
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  </button>
);

export default SearchButton;
