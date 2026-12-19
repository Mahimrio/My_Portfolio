import { useEffect, useRef, useState } from 'react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { toProjectSlug } from '../../lib/projectSlug';
import { runThemeTransition } from '../../lib/themeTransition';
import brandLogo from '../../assets/logo.png';

interface ProjectCaseStudyPageProps {
  slug: string;
  onBack: () => void;
}

const DEFAULT_DOCUMENT_TITLE = 'Mahim Abdullah Rianto | Full-Stack Developer & CSE Student';

const formatHost = (url: string) =>
  url.replace(/^https?:\/\//, '').replace(/\/$/, '');

const getOpeningSentence = (description: string): string => {
  const firstParagraph = description.split(/\n{2,}/)[0]?.trim() ?? '';
  const sentenceMatch = firstParagraph.match(/^.*?[.!?](?:\s|$)/);
  if (sentenceMatch && sentenceMatch[0].length >= 40) {
    return sentenceMatch[0].trim();
  }
  return firstParagraph.length > 180
    ? `${firstParagraph.slice(0, 177).trimEnd()}...`
    : firstParagraph;
};

const ProjectCaseStudyContent = ({ slug, onBack }: ProjectCaseStudyPageProps) => {
  const { projects, isLoading } = usePortfolioData();
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
  );
  const [scrollProgress, setScrollProgress] = useState(0);
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const themeToggleRef = useRef<HTMLButtonElement>(null);
  const isTransitioningRef = useRef(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const normalizedSlug = slug.toLowerCase();
  const projectIndex = projects.findIndex((p) => toProjectSlug(p.title) === normalizedSlug);
  const project = projectIndex >= 0 ? projects[projectIndex] : null;

  const prevProject =
    projectIndex >= 0 && projects.length > 1
      ? projects[(projectIndex - 1 + projects.length) % projects.length]
      : null;
  const nextProject =
    projectIndex >= 0 && projects.length > 1
      ? projects[(projectIndex + 1) % projects.length]
      : null;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [slug]);

  useEffect(() => {
    const updateProgress = () => {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / scrollable)));
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, []);

  useEffect(() => {
    const onThemeChange = (e: Event) => {
      setTheme((e as CustomEvent).detail === 'light' ? 'light' : 'dark');
    };
    window.addEventListener('themechange', onThemeChange);
    return () => window.removeEventListener('themechange', onThemeChange);
  }, []);

  useEffect(() => {
    if (project) {
      document.title = `${project.title} — Case Study | Mahim Abdullah Rianto`;
    } else {
      document.title = 'Case Study | Mahim Abdullah Rianto';
    }
    return () => {
      document.title = DEFAULT_DOCUMENT_TITLE;
    };
  }, [project]);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  const applyTheme = (next: 'dark' | 'light') => {
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      // localStorage unavailable — ignore
    }
    window.dispatchEvent(new CustomEvent('themechange', { detail: next }));
    setTheme(next);
  };

  const toggleTheme = () => {
    if (isTransitioningRef.current) return;
    const next = theme === 'dark' ? 'light' : 'dark';
    isTransitioningRef.current = true;
    runThemeTransition({
      nextTheme: next,
      originElement: themeToggleRef.current,
      applyTheme: () => applyTheme(next),
    }).finally(() => {
      isTransitioningRef.current = false;
    });
  };

  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard API unavailable — ignore
    }
  };

  const descriptionBlocks = project
    ? project.description
        .split(/\n{2,}/)
        .map((block) => block.trim())
        .filter(Boolean)
    : [];

  const coreStackPreview = project
    ? project.tags.slice(0, 4).join(' · ') +
      (project.tags.length > 4 ? ` (+${project.tags.length - 4} more)` : '')
    : '';

  return (
    <div className="case-study-page">
      <header className="case-study-topbar">
        <button type="button" className="case-study-back-btn" onClick={onBack}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          <span>Back to Projects</span>
        </button>

        {project && (
          <nav className="case-study-jump-nav" aria-label="Case study sections">
            {project.live && (
              <button
                type="button"
                className="case-study-jump-btn"
                onClick={() => scrollToSection('cs-preview')}
              >
                Preview
              </button>
            )}
            <button
              type="button"
              className="case-study-jump-btn"
              onClick={() => scrollToSection('cs-overview')}
            >
              Overview
            </button>
            <button
              type="button"
              className="case-study-jump-btn"
              onClick={() => scrollToSection('cs-stack')}
            >
              Tech Stack
            </button>
            <button
              type="button"
              className="case-study-jump-btn"
              onClick={() => scrollToSection('cs-breakdown')}
            >
              Breakdown
            </button>
          </nav>
        )}

        <div className="case-study-topbar-right">
          <button
            type="button"
            className="nav-logo case-study-brand"
            onClick={onBack}
            aria-label="Return to portfolio"
          >
            <img src={brandLogo} alt="" className="brand-logo-mark brand-logo-mark--nav" aria-hidden="true" />
            <span className="brand-logo-text">
              Rianto<span className="brand-logo-accent">.dev</span>
            </span>
          </button>

          <button
            type="button"
            ref={themeToggleRef}
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
            )}
          </button>
        </div>

        <div className="case-study-progress-track" aria-hidden="true">
          <div
            className="case-study-progress-bar"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      </header>

      <main className="case-study-container">
        {!project ? (
          <section className="case-study-section case-study-empty">
            <span className="case-study-eyebrow">
              {isLoading ? 'Loading' : '404 / Case Study'}
            </span>
            <h1 className="case-study-title">
              {isLoading ? 'Loading Case Study...' : 'Project Case Study Not Found'}
            </h1>
            <p className="case-study-subtitle">
              {isLoading
                ? 'Fetching project details from the portfolio dataset.'
                : 'The requested project could not be matched. Return to the Projects section to browse all work.'}
            </p>
            <div className="case-study-actions">
              <button type="button" className="project-link project-link--live" onClick={onBack}>
                <span>Back to Projects</span>
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* ─── HERO GLASS PANEL ─── */}
            <section className="case-study-hero">
              <div className="project-meta-row">
                <div className="project-badges">
                  <span className="project-pill project-pill--primary">Case Study</span>
                  {project.featured && (
                    <span className="project-pill project-pill--index">Featured</span>
                  )}
                  {project.inDevelopment && (
                    <span className="project-pill project-pill--status">In Dev</span>
                  )}
                </div>
                <span className="case-study-hero-index">
                  {String(projectIndex + 1).padStart(2, '0')} /{' '}
                  {String(projects.length).padStart(2, '0')}
                </span>
              </div>

              <h1 className="case-study-title">{project.title}</h1>
              <p className="case-study-subtitle">{project.subtitle}</p>

              <div className="case-study-actions">
                {project.live && (
                  <a
                    href={project.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="project-link project-link--live"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                    <span>Live Demo</span>
                  </a>
                )}
                {project.github && (
                  <a
                    href={project.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="project-link"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                    <span>View Code</span>
                  </a>
                )}
                <button
                  type="button"
                  className="case-study-copy-btn"
                  onClick={handleCopyLink}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {copiedLink ? (
                      <polyline points="20 6 9 17 4 12" />
                    ) : (
                      <>
                        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                      </>
                    )}
                  </svg>
                  <span>{copiedLink ? 'Link Copied' : 'Copy Link'}</span>
                </button>
              </div>

              <div className="case-study-meta-strip">
                <div className="case-study-meta-tile">
                  <span className="case-study-meta-label">Role</span>
                  <span className="case-study-meta-value">{project.role}</span>
                </div>
                <div className="case-study-meta-tile">
                  <span className="case-study-meta-label">Status</span>
                  <span className="case-study-meta-value">
                    {project.inDevelopment ? 'In Development' : 'Completed'}
                  </span>
                </div>
                <div className="case-study-meta-tile">
                  <span className="case-study-meta-label">Tech Stack</span>
                  <span className="case-study-meta-value">
                    {project.tags.length} Technologies
                  </span>
                </div>
                <div className="case-study-meta-tile">
                  <span className="case-study-meta-label">Deployment</span>
                  {project.live ? (
                    <a
                      href={project.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="case-study-meta-link"
                      title={project.live}
                    >
                      {formatHost(project.live)}
                    </a>
                  ) : (
                    <span className="case-study-meta-value">Local / Hardware</span>
                  )}
                </div>
              </div>
            </section>

            {/* ─── LIVE BROWSER PREVIEW FRAME (ON-DEMAND) ─── */}
            {project.live && (
              <section id="cs-preview" className="case-study-browser">
                <div className="case-study-browser-bar">
                  <div className="case-study-browser-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="case-study-browser-url" title={project.live}>
                    {formatHost(project.live)}
                  </div>
                  <div className="case-study-browser-actions">
                    {previewLoaded && (
                      <button
                        type="button"
                        className="case-study-browser-toggle"
                        onClick={() => setPreviewLoaded(false)}
                      >
                        Close Preview
                      </button>
                    )}
                    <a
                      href={project.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="case-study-browser-ext"
                      aria-label={`Open ${project.title} in a new tab`}
                    >
                      <span>Open</span>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                    </a>
                  </div>
                </div>

                {previewLoaded ? (
                  <div className="case-study-browser-frame-wrap">
                    <iframe
                      src={project.live}
                      title={`${project.title} live preview`}
                      className="case-study-browser-iframe"
                      loading="lazy"
                    />
                    <p className="case-study-browser-hint">
                      Some sites restrict embedded previews via frame headers — use Open above if blank.
                    </p>
                  </div>
                ) : (
                  <div className="case-study-browser-stage">
                    <span className="case-study-eyebrow">Interactive Preview</span>
                    <h2 className="case-study-browser-stage-title">{project.title}</h2>
                    <p className="case-study-browser-stage-sub">{project.subtitle}</p>
                    <div className="case-study-browser-stage-cta">
                      <button
                        type="button"
                        className="project-link project-link--live"
                        onClick={() => setPreviewLoaded(true)}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <polygon points="5 3 19 12 5 21 5 3" />
                        </svg>
                        <span>Launch Interactive Preview</span>
                      </button>
                      <a
                        href={project.live}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="project-link"
                      >
                        <span>Open in New Tab</span>
                      </a>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* ─── EDITORIAL SPLIT: OVERVIEW + STICKY TECH STACK RAIL ─── */}
            <div className="case-study-editorial-grid">
              <section id="cs-overview" className="case-study-section">
                <span className="case-study-eyebrow">01 / Overview</span>
                <h2 className="case-study-heading">About the Project</h2>
                <div className="case-study-prose">
                  {descriptionBlocks.map((block, blockIdx) => {
                    const lines = block
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean);
                    const isBulletList =
                      lines.length > 0 && lines.every((line) => line.startsWith('•'));
                    if (isBulletList) {
                      return (
                        <ul key={blockIdx} className="case-study-bullet-list">
                          {lines.map((line, lineIdx) => (
                            <li key={lineIdx}>{line.replace(/^•\s*/, '')}</li>
                          ))}
                        </ul>
                      );
                    }
                    return (
                      <p
                        key={blockIdx}
                        className={blockIdx === 0 ? 'case-study-lead-paragraph' : undefined}
                      >
                        {block}
                      </p>
                    );
                  })}
                </div>
              </section>

              <aside id="cs-stack" className="case-study-section case-study-rail">
                <span className="case-study-eyebrow">02 / Technology</span>
                <h2 className="case-study-heading">Tech Stack</h2>
                <div className="project-tags">
                  {project.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                </div>

                {(project.live || project.github) && (
                  <div className="case-study-rail-links">
                    <span className="case-study-rail-links-label">Resources</span>
                    {project.live && (
                      <a
                        href={project.live}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="case-study-rail-link"
                      >
                        <span>Live Application</span>
                        <span aria-hidden="true">&nearr;</span>
                      </a>
                    )}
                    {project.github && (
                      <a
                        href={project.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="case-study-rail-link"
                      >
                        <span>GitHub Repository</span>
                        <span aria-hidden="true">&nearr;</span>
                      </a>
                    )}
                  </div>
                )}
              </aside>
            </div>

            {/* ─── 03 / NESTED GLASS BENTO BREAKDOWN ─── */}
            <section id="cs-breakdown" className="case-study-section">
              <div className="case-study-breakdown-head">
                <div>
                  <span className="case-study-eyebrow">03 / Case Study Breakdown</span>
                  <h2 className="case-study-heading">Architecture, Scope &amp; Delivery</h2>
                </div>
                <span className="case-study-breakdown-badge">Ready for Custom Details</span>
              </div>

              <div className="case-study-bento-grid">
                <article className="case-study-bento-card">
                  <span className="case-study-bento-num">01</span>
                  <h3 className="case-study-bento-title">Problem &amp; Context</h3>
                  <p className="case-study-bento-body">
                    {getOpeningSentence(project.description)}
                  </p>
                </article>

                <article className="case-study-bento-card">
                  <span className="case-study-bento-num">02</span>
                  <h3 className="case-study-bento-title">Engineering &amp; Stack</h3>
                  <p className="case-study-bento-body">
                    Built as <strong>{project.role}</strong> using {coreStackPreview}.
                  </p>
                </article>

                <article className="case-study-bento-card">
                  <span className="case-study-bento-num">03</span>
                  <h3 className="case-study-bento-title">Delivery &amp; Access</h3>
                  <p className="case-study-bento-body">
                    {project.inDevelopment
                      ? 'Currently under active development with iterative feature rollouts.'
                      : 'Delivered as a complete build.'}{' '}
                    {project.live
                      ? `Live deployment accessible at ${formatHost(project.live)}.`
                      : 'Designed for local or hardware execution.'}
                  </p>
                </article>
              </div>
            </section>

            {/* ─── BOTTOM NAVIGATION ─── */}
            <nav className="case-study-nav" aria-label="Case study pagination">
              {prevProject && (
                <a
                  href={`#/projects/${toProjectSlug(prevProject.title)}`}
                  className="case-study-nav-card"
                >
                  <span className="case-study-nav-dir">&larr; Previous Project</span>
                  <span className="case-study-nav-title">{prevProject.title}</span>
                  <span className="case-study-nav-sub">{prevProject.subtitle}</span>
                </a>
              )}

              <button type="button" className="case-study-nav-home" onClick={onBack}>
                &larr; All Projects
              </button>

              {nextProject && (
                <a
                  href={`#/projects/${toProjectSlug(nextProject.title)}`}
                  className="case-study-nav-card case-study-nav-card--next"
                >
                  <span className="case-study-nav-dir">Next Project &rarr;</span>
                  <span className="case-study-nav-title">{nextProject.title}</span>
                  <span className="case-study-nav-sub">{nextProject.subtitle}</span>
                </a>
              )}
            </nav>
          </>
        )}
      </main>
    </div>
  );
};

const ProjectCaseStudyPage = ({ slug, onBack }: ProjectCaseStudyPageProps) => (
  <ProjectCaseStudyContent key={slug} slug={slug} onBack={onBack} />
);

export default ProjectCaseStudyPage;
