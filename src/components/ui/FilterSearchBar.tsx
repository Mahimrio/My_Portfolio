export interface FilterOption<T extends string = string> {
  id: T;
  label: string;
  count: number;
}

interface FilterSearchBarProps<T extends string> {
  options: FilterOption<T>[];
  activeFilter: T;
  onFilterChange: (next: T) => void;
  searchQuery: string;
  onSearchChange: (next: string) => void;
  searchPlaceholder: string;
  searchAriaLabel: string;
  groupAriaLabel: string;
}

function FilterSearchBar<T extends string>({
  options,
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  searchAriaLabel,
  groupAriaLabel,
}: FilterSearchBarProps<T>) {
  return (
    <div className="filter-bar">
      <div className="filter-pills" role="group" aria-label={groupAriaLabel}>
        {options.map((opt) => {
          const isActive = opt.id === activeFilter;
          return (
            <button
              key={opt.id}
              type="button"
              className={`filter-pill ${isActive ? 'is-active' : ''}`}
              aria-pressed={isActive}
              onClick={() => onFilterChange(opt.id)}
            >
              <span>{opt.label}</span>
              <span className="filter-pill-count">({opt.count})</span>
            </button>
          );
        })}
      </div>

      <div className="filter-search-wrap">
        <svg
          className="filter-search-icon"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="text"
          className="filter-search-input"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchAriaLabel}
        />
        {searchQuery.length > 0 && (
          <button
            type="button"
            className="filter-search-clear"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            title="Clear search"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

export default FilterSearchBar;
