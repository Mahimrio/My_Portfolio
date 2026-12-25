import { useEffect, useMemo, useState } from 'react';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Reveal from '../animations/Reveal';
import RevealHeading from '../animations/RevealHeading';
import FilterSearchBar from '../ui/FilterSearchBar';
import SwipeRow from '../ui/SwipeRow';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { preloadCaseStudy } from '../../lib/caseStudies';
import { toProjectSlug } from '../../lib/projectSlug';
import { getProjectCardImage } from '../../lib/projectPreviews';
import {
  PROJECT_FILTER_META,
  getProjectCategories,
  projectUsesSkill,
  tagNamesSkill,
  type ProjectFilterId,
} from '../../lib/portfolioFilters';
import { projectsView, updateProjectsView } from '../../lib/projectsView';
import { useExpandGrid } from '../../lib/useExpandGrid';
import { SWIPE_QUERY, useMediaQuery } from '../../lib/useMediaQuery';

const PINNED_COUNT = 6;
/** Phone cards name this many technologies and count the rest, so that a card fits on one screen. */
const PHONE_TAG_COUNT = 4;

interface TagListProps {
  tags: string[];
  /** The skill the projects are filtered by. Its tag comes first and stands out. */
  skill: string | null;
  limit?: number;
}

const TagList = ({ tags, skill, limit = Infinity }: TagListProps) => {
  const isMatch = (tag: string) => skill !== null && tagNamesSkill(tag, skill);
  const sorted = [...tags.filter(isMatch), ...tags.filter((tag) => !isMatch(tag))];
  // Counting a single leftover would take as much room as showing it.
  const shown = sorted.length > limit + 1 ? sorted.slice(0, limit) : sorted;
  const hiddenCount = sorted.length - shown.length;

  return (
    <div className="project-tags">
      {shown.map((tag) => (
        <span key={tag} className={`tag ${isMatch(tag) ? 'tag--match' : ''}`}>
          {tag}
        </span>
      ))}
      {hiddenCount > 0 && (
        <span className="tag" aria-label={`and ${hiddenCount} more`}>
          +{hiddenCount}
        </span>
      )}
    </div>
  );
};

const CaseStudyLink = ({ slug }: { slug: string }) => (
  <a
    href={`#/projects/${slug}`}
    className="project-overview-cta"
    data-cursor-label="Open"
    onPointerEnter={() => preloadCaseStudy(slug)}
    onFocus={() => preloadCaseStudy(slug)}
    onClick={(e) => e.stopPropagation()}
  >
    <span>Case Study</span>
    <span className="project-overview-arrow" aria-hidden="true">&rarr;</span>
  </a>
);

const ProjectsSection = () => {
  const { projects } = usePortfolioData();
  const { filter: activeFilter, query: searchQuery, skill, showAll } = projectsView.use();
  const isRow = useMediaQuery(SWIPE_QUERY);
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isFiltering = activeFilter !== 'all' || trimmedQuery.length > 0 || skill !== null;

  const filterOptions = useMemo(() => {
    const counts: Record<ProjectFilterId, number> = {
      all: projects.length,
      academic: 0,
      hackathon: 0,
      'ai-engineering': 0,
      'best-of-ui-ux': 0,
      games: 0,
    };
    for (const project of projects) {
      for (const cat of getProjectCategories(project)) {
        counts[cat] += 1;
      }
    }
    return PROJECT_FILTER_META.map((meta) => ({
      ...meta,
      count: counts[meta.id],
    }));
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      if (activeFilter !== 'all') {
        const cats = getProjectCategories(project);
        if (!cats.includes(activeFilter)) return false;
      }
      if (skill && !projectUsesSkill(project, skill)) return false;
      if (trimmedQuery) {
        const searchable = [
          project.title,
          project.subtitle,
          project.description,
          project.role,
          project.tags.join(' '),
        ]
          .join(' ')
          .toLowerCase();
        if (!searchable.includes(trimmedQuery)) return false;
      }
      return true;
    });
  }, [projects, activeFilter, skill, trimmedQuery]);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(rafId);
  }, [activeFilter, skill, trimmedQuery]);

  const { toggle, preload, isExpanded } = useExpandGrid({
    gridSelector: '.projects-grid',
    pinnedCount: PINNED_COUNT,
    showAll,
    setShowAll: (next) => updateProjectsView({ showAll: next }),
    images: projects.slice(PINNED_COUNT).map((project) => getProjectCardImage(toProjectSlug(project.title))),
  });

  const toggleFlip = (title: string) => {
    setFlippedCards((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  const visibleProjects = isFiltering
    ? filteredProjects
    : isRow || showAll
      ? projects
      : projects.slice(0, PINNED_COUNT);

  const resetFilters = () => updateProjectsView({ filter: 'all', query: '', skill: null });

  return (
    <section id="projects" className="content-section">
      <div className="projects-section-header">
        <RevealHeading className="section-title">My Projects</RevealHeading>
        <Reveal delay={0.25}>
          <p className="projects-flip-hint-text">
            Click anywhere on a card to flip, or open Case Study for full details
          </p>
        </Reveal>
      </div>

      <FilterSearchBar
        extraFilter={
          skill
            ? {
                label: skill,
                count: projects.filter((project) => projectUsesSkill(project, skill)).length,
                onClear: () => updateProjectsView({ skill: null }),
              }
            : undefined
        }
        options={filterOptions}
        activeFilter={activeFilter}
        onFilterChange={(filter) => updateProjectsView({ filter })}
        searchQuery={searchQuery}
        onSearchChange={(query) => updateProjectsView({ query })}
        searchPlaceholder="Search projects, technologies..."
        searchAriaLabel="Search projects and technologies"
        groupAriaLabel="Filter projects by category"
      />

      {visibleProjects.length === 0 ? (
        <div className="filter-empty-state">
          <p className="filter-empty-text">
            No projects match your current filter{trimmedQuery ? ` for "${searchQuery.trim()}"` : ''}.
          </p>
          <button type="button" className="filter-reset-btn" onClick={resetFilters}>
            Reset Filters
          </button>
        </div>
      ) : (
        <SwipeRow
          className="projects-grid"
          label="projects"
          count={visibleProjects.length}
          resetKey={`${activeFilter}|${skill ?? ''}|${trimmedQuery}`}
        >
          {visibleProjects.map((project, index) => {
            const isExtra = !isFiltering && !isRow && index >= PINNED_COUNT;
            const rowStagger = (index % 3) * 0.08;
            const isFlipped = !!flippedCards[project.title];
            const slug = toProjectSlug(project.title);
            const cardImage = getProjectCardImage(slug);

            return (
              <Reveal
                key={project.id ?? project.title}
                direction="up"
                delay={rowStagger}
                detail="wipe"
                disabled={isFiltering || isExtra}
                fullHeight
              >
              <div
                className="project-flip-card"
                data-project-card={slug}
                data-glow
              >
                <div
                  className={`project-flip-inner ${isFlipped ? 'is-flipped' : ''}`}
                  onClick={() => {
                    if (window.getSelection()?.toString()) return;
                    toggleFlip(project.title);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleFlip(project.title);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  data-cursor-label={isFlipped ? 'Flip Back' : 'Flip'}
                  aria-label={`${project.title} card, click to ${isFlipped ? 'flip back to summary' : 'flip and read full overview'}`}
                >
                  {/* ─── FRONT FACE ─── */}
                  <div className="project-card-face project-card-front">
                    <div className="project-meta-row">
                      <div className="project-badges">
                        {project.featured ? (
                          <span className="project-pill project-pill--primary">Featured</span>
                        ) : (
                          <span className="project-pill project-pill--index">
                            Project {String(index + 1).padStart(2, '0')}
                          </span>
                        )}
                        {project.inDevelopment && (
                          <span className="project-pill project-pill--status">In Dev</span>
                        )}
                      </div>
                      <div className="project-role-meta">
                        <span className="project-role-label">Role</span>
                        <span className="project-role-value">{project.role}</span>
                      </div>
                    </div>

                    {cardImage && (
                      <div className="project-card-banner">
                        <img
                          src={cardImage}
                          alt={`${project.title} visual illustration`}
                          className="project-card-banner-img"
                          loading="lazy"
                        />
                      </div>
                    )}

                    <div className="project-header">
                      <h3 className="project-title">{project.title}</h3>
                      <p className="project-subtitle">{project.subtitle}</p>
                    </div>

                    <p className="project-summary">{project.description}</p>

                    <div className="project-stack-panel">
                      <span className="project-stack-label">Tech Stack</span>
                      <TagList
                        tags={project.tags}
                        skill={skill}
                        limit={isRow ? PHONE_TAG_COUNT : undefined}
                      />
                    </div>

                    <div className="project-footer">
                      <CaseStudyLink slug={slug} />

                      <div className="project-links-group">
                        {project.live && (
                          <a
                            href={project.live}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="project-link project-link--live"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                            <span>Live Demo</span>
                          </a>
                        )}
                        {project.github && (
                          <a
                            href={project.github}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="project-link"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                            <span>View Code</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ─── BACK FACE ─── */}
                  <div className="project-card-face project-card-back">
                    <div className="project-back-header">
                      <div>
                        <span className="project-back-eyebrow">Case Study</span>
                        <h3 className="project-title project-title--back">{project.title}</h3>
                      </div>
                      <button
                        type="button"
                        className="project-flip-back-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFlip(project.title);
                        }}
                        aria-label={`Flip ${project.title} card back to front`}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                          <path d="M21 3v5h-5" />
                          <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                          <path d="M8 21H3v-5" />
                        </svg>
                        <span>Back</span>
                      </button>
                    </div>

                    <div className="project-back-content">
                      <p className="project-description project-description--full">
                        {project.description}
                      </p>
                    </div>

                    <div className="project-footer">
                      <CaseStudyLink slug={slug} />

                      <div className="project-links-group">
                        {project.live && (
                          <a
                            href={project.live}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="project-link project-link--live"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                            <span>Live Demo</span>
                          </a>
                        )}
                        {project.github && (
                          <a
                            href={project.github}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="project-link"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                            <span>View Code</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          );
        })}
        </SwipeRow>
      )}

      {!isFiltering && !isRow && projects.length > PINNED_COUNT && (
        <div className="see-more-container">
          <button
            className="see-more-btn"
            onClick={toggle}
            onPointerEnter={() => void preload()}
            onFocus={() => void preload()}
            aria-expanded={isExpanded}
          >
            <span>{isExpanded ? 'Show Less' : `See More Projects (${projects.length - PINNED_COUNT})`}</span>
            <svg
              className={`see-more-chevron ${isExpanded ? 'chevron-up' : ''}`}
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>
      )}
    </section>
  );
};

export default ProjectsSection;
