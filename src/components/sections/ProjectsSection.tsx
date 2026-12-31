import { useEffect, useMemo, useState } from 'react';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Reveal from '../animations/Reveal';
import RevealHeading from '../animations/RevealHeading';
import { SECTION_TITLES } from '../../data/sectionTitles';
import FilterSearchBar from '../ui/FilterSearchBar';
import ProjectBanner from '../ui/ProjectBanner';
import SwipeRow from '../ui/SwipeRow';
import FeaturedProject from './FeaturedProject';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { getHandnoteHash } from '../../handnote/address';
import { hasHandnote } from '../../handnote/library';
import { preloadCaseStudy } from '../../lib/caseStudies';
import { getProjectPath } from '../../lib/projectRoutes';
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
import { SHOWCASES } from '../../showcase/showcases';
import type { ProjectItem } from '../../types/portfolio';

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
    href={getProjectPath(slug)}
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

const ProjectLinks = ({ project }: { project: ProjectItem }) => (
  <div className="project-links-group">
    {hasHandnote(toProjectSlug(project.title)) && (
      <a
        href={getProjectPath(toProjectSlug(project.title)) + getHandnoteHash()}
        className="project-link"
        data-cursor-label="Open"
        onClick={(e) => e.stopPropagation()}
      >
        <span>Handnote</span>
      </a>
    )}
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
      'ml-engineering': 0,
      'best-of-ui-ux': 0,
      games: 0,
    };
    for (const project of projects) {
      for (const cat of getProjectCategories(project)) {
        counts[cat] += 1;
      }
    }
    // ML Engineering appears with its first project.
    return PROJECT_FILTER_META.filter(({ id }) => id !== 'ml-engineering' || counts[id] > 0).map((meta) => ({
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

  // Six projects show in 3D right away. Five more 3D models and the remaining cards live inside "More Builds".
  const { featured, moreShowcases, others } = useMemo(() => {
    const match = (list: typeof SHOWCASES) =>
      list.flatMap((showcase) => {
        const project = projects.find((item) => toProjectSlug(item.title) === showcase.slug);
        return project ? [{ showcase, project }] : [];
      });
    const featured = match(SHOWCASES.filter((item) => !item.inMoreBuilds));
    const moreShowcases = match(SHOWCASES.filter((item) => item.inMoreBuilds));
    const shown = new Set([...featured, ...moreShowcases].map(({ project }) => project));
    const others = projects.filter((item) => !shown.has(item));
    return { featured, moreShowcases, others };
  }, [projects]);

  const moreCount = moreShowcases.length + others.length;

  useEffect(() => {
    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;

    const refresh = () => {
      if (!cancelled) ScrollTrigger.refresh();
    };

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(refresh);
    });
    document.fonts?.ready.then(refresh);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [activeFilter, skill, trimmedQuery, featured.length, moreShowcases.length, isRow]);

  const { toggle, preload, isExpanded } = useExpandGrid({
    gridSelector: '.projects-more-wrap',
    pinnedCount: 0,
    itemSelector: '.showcase, .projects-grid > *',
    showAll,
    setShowAll: (next) => updateProjectsView({ showAll: next }),
    images: others.map((project) => getProjectCardImage(toProjectSlug(project.title))),
  });

  const preloadMore = () => {
    void preload();
    moreShowcases.forEach(({ showcase }) => void showcase.load());
  };

  const toggleFlip = (title: string) => {
    setFlippedCards((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  const visibleProjects = isFiltering ? filteredProjects : isRow || showAll ? others : [];
  const showMoreContent = !isFiltering && (isRow || showAll);

  const resetFilters = () => updateProjectsView({ filter: 'all', query: '', skill: null });

  return (
    <section id="projects" className="content-section">
      <div className="projects-section-header">
        <RevealHeading title={SECTION_TITLES.projects} className="section-title" />
        <Reveal delay={0.25}>
          <p className="projects-flip-hint-text">
            {isFiltering
              ? 'Click anywhere on a card to flip, or open Case Study for full details'
              : 'Play with six featured projects in 3D, or open More Builds for more'}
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

      {!isFiltering && (
        <div className="showcase-list">
          {featured.map(({ showcase, project }) => (
            <Reveal key={showcase.slug} direction="up" detail="cascade">
              <FeaturedProject project={project} showcase={showcase}>
                <TagList tags={project.tags} skill={null} limit={isRow ? PHONE_TAG_COUNT : undefined} />
                <div className="project-footer">
                  <CaseStudyLink slug={showcase.slug} />
                  <ProjectLinks project={project} />
                </div>
              </FeaturedProject>
            </Reveal>
          ))}
        </div>
      )}

      {isFiltering ? (
        visibleProjects.length === 0 ? (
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
                  disabled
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
                            {featured.some((item) => item.project === project) ? (
                              <span className="project-pill project-pill--primary">Featured</span>
                            ) : (
                              <span className="project-pill project-pill--index">
                                Project {String(projects.indexOf(project) + 1).padStart(2, '0')}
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
                          <ProjectBanner slug={slug} image={cardImage} title={project.title} />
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

                          <ProjectLinks project={project} />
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

                          <ProjectLinks project={project} />
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </SwipeRow>
        )
      ) : (
        <div className="projects-more-wrap">
          {showMoreContent && moreShowcases.length > 0 && (
            <div className="showcase-list showcase-list--more">
              {moreShowcases.map(({ showcase, project }) => (
                <FeaturedProject key={showcase.slug} project={project} showcase={showcase}>
                  <TagList tags={project.tags} skill={null} limit={isRow ? PHONE_TAG_COUNT : undefined} />
                  <div className="project-footer">
                    <CaseStudyLink slug={showcase.slug} />
                    <ProjectLinks project={project} />
                  </div>
                </FeaturedProject>
              ))}
            </div>
          )}

          {showMoreContent && (
            <SwipeRow
              className="projects-grid"
              label="projects"
              count={visibleProjects.length}
              resetKey={`${activeFilter}|${skill ?? ''}|${trimmedQuery}`}
            >
              {visibleProjects.map((project, index) => {
                const isExtra = !isRow;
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
                    disabled={isExtra}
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
                              <span className="project-pill project-pill--index">
                                Project {String(projects.indexOf(project) + 1).padStart(2, '0')}
                              </span>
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
                            <ProjectBanner slug={slug} image={cardImage} title={project.title} />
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

                            <ProjectLinks project={project} />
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

                            <ProjectLinks project={project} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </SwipeRow>
          )}
        </div>
      )}

      {!isFiltering && !isRow && moreCount > 0 && (
        <div className="see-more-container">
          <button
            className="see-more-btn"
            onClick={toggle}
            onPointerEnter={preloadMore}
            onFocus={preloadMore}
            aria-expanded={isExpanded}
          >
            <span>{isExpanded ? 'Show Less' : `More Builds (${moreCount})`}</span>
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
