import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { toProjectSlug } from '../../lib/projectSlug';
import { getProjectPreviewImage } from '../../lib/projectPreviews';
import { getProjectCaseStudyDetail } from '../../data/projectCaseStudies';
import { runThemeTransition } from '../../lib/themeTransition';
import CvResumeDropdown from '../CvResumeDropdown';
import Footer from '../Footer';
import brandLogo from '../../assets/logo.png';

type CaseStudySectionId = 'cs-preview' | 'cs-overview' | 'cs-breakdown';

interface ProjectCaseStudyPageProps {
  slug: string;
  onBack: () => void;
}

const DEFAULT_DOCUMENT_TITLE = 'Mahim Abdullah Rianto | Full-Stack Developer & CSE Student';

const formatHost = (url: string) =>
  url.replace(/^https?:\/\//, '').replace(/\/$/, '');

const ProjectCaseStudyContent = ({ slug, onBack }: ProjectCaseStudyPageProps) => {
  const { projects, isLoading } = usePortfolioData();
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
  );
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<CaseStudySectionId>('cs-preview');
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [shotFailed, setShotFailed] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [tracker, setTracker] = useState({ left: 0, width: 0, visible: false, ready: false });

  const themeToggleRef = useRef<HTMLButtonElement>(null);
  const mainLinksRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Partial<Record<CaseStudySectionId, HTMLButtonElement | null>>>({});
  const isTransitioningRef = useRef(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const normalizedSlug = slug.toLowerCase();
  const projectIndex = projects.findIndex((p) => toProjectSlug(p.title) === normalizedSlug);
  const project = projectIndex >= 0 ? projects[projectIndex] : null;
  const caseStudy = project ? getProjectCaseStudyDetail(normalizedSlug, project) : null;
  const previewImage = project?.live ? getProjectPreviewImage(normalizedSlug) : null;
  const showScreenshot = Boolean(previewImage && !shotFailed && !previewLoaded);
  const hasPreview = Boolean(project?.live);

  const navItems = useMemo<{ id: CaseStudySectionId; label: string }[]>(() => {
    const items: { id: CaseStudySectionId; label: string }[] = [];
    if (hasPreview) items.push({ id: 'cs-preview', label: 'Preview' });
    items.push(
      { id: 'cs-overview', label: 'Overview' },
      { id: 'cs-breakdown', label: 'Breakdown' }
    );
    return items;
  }, [hasPreview]);

  const effectiveActiveId: CaseStudySectionId =
    !hasPreview && activeSection === 'cs-preview' ? 'cs-overview' : activeSection;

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
    const updateScrollState = () => {
      const y = window.scrollY;
      setIsScrolled(y > 30);

      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setScrollProgress(0);
      } else {
        setScrollProgress(Math.min(1, Math.max(0, y / scrollable)));
      }

      if (navItems.length > 0) {
        const probe = y + 180;
        let current: CaseStudySectionId = navItems[0].id;
        for (const item of navItems) {
          const el = document.getElementById(item.id);
          if (!el) continue;
          const top = el.getBoundingClientRect().top + y;
          if (top <= probe) {
            current = item.id;
          }
        }
        setActiveSection(current);
      }
    };

    const rafId = requestAnimationFrame(updateScrollState);
    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [navItems]);

  const measureTracker = useCallback(() => {
    const navEl = mainLinksRef.current;
    const btn = itemRefs.current[effectiveActiveId];
    if (!navEl || !btn) return;

    const navRect = navEl.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    if (btnRect.width <= 0) return;

    setTracker((prev) => ({
      left: btnRect.left - navRect.left,
      width: btnRect.width,
      visible: true,
      ready: prev.visible ? true : prev.ready,
    }));
  }, [effectiveActiveId]);

  useEffect(() => {
    const rafId = requestAnimationFrame(measureTracker);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measureTracker) : null;
    if (ro && mainLinksRef.current) ro.observe(mainLinksRef.current);
    window.addEventListener('resize', measureTracker, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', measureTracker);
    };
  }, [measureTracker]);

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

  const scrollToSection = (sectionId: CaseStudySectionId) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    setActiveSection(sectionId);
    const offset = window.matchMedia('(max-width: 680px)').matches ? 88 : 104;
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
    window.scrollTo({ top, behavior: 'smooth' });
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
      <div className="scroll-progress-container" aria-hidden="true">
        <div
          className="scroll-progress-bar"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      <header className={`navbar case-study-navbar ${isScrolled ? 'is-scrolled' : ''}`}>
        <div className="navbar-inner">
          <button
            type="button"
            className="nav-logo case-study-brand"
            onClick={onBack}
            aria-label="Rianto.dev — Return to portfolio"
          >
            <img src={brandLogo} alt="" className="brand-logo-mark brand-logo-mark--nav" aria-hidden="true" />
            <span className="brand-logo-text">
              Rianto<span className="brand-logo-accent">.dev</span>
            </span>
          </button>

          {project && (
            <nav
              ref={mainLinksRef}
              className="nav-mainlinks"
              aria-label="Case study sections"
            >
              <span
                className={`nav-tracker ${tracker.visible ? 'is-visible' : ''} ${tracker.ready ? 'is-ready' : ''}`}
                style={{
                  width: `${tracker.width}px`,
                  transform: `translate3d(${tracker.left}px, 0, 0)`,
                }}
                aria-hidden="true"
              />

              {navItems.map((item) => {
                const isCurrent = effectiveActiveId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    ref={(el) => {
                      itemRefs.current[item.id] = el;
                    }}
                    aria-current={isCurrent ? 'location' : undefined}
                    className={`nav-link-item ${isCurrent ? 'is-current' : ''}`}
                    onClick={() => scrollToSection(item.id)}
                  >
                    <span className="nav-link-dot" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          <div className="nav-right">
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

            <CvResumeDropdown />
          </div>
        </div>
      </header>

      <main className="case-study-container">
        <div className="case-study-back-row">
          <button type="button" className="case-study-back-btn" onClick={onBack}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back to Projects</span>
          </button>
        </div>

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
            {/* ─── BAND 1: FULL-WIDTH HERO + VISUAL SHOWCASE ─── */}
            <div
              className={`case-study-top-grid ${project.live ? '' : 'case-study-top-grid--no-live'}`}
            >
              <section className="case-study-hero">
                <div className="case-study-hero-main">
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
                        data-cursor-label="Visit"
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
                        data-cursor-label="Source"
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
                </div>

                <div className="case-study-meta-strip">
                  <div className="case-study-meta-tile">
                    <span className="case-study-meta-label">Role</span>
                    <span className="case-study-meta-value" title={project.role}>
                      {project.role}
                    </span>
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

              {project.live ? (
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
                      <button
                        type="button"
                        className="case-study-browser-toggle"
                        onClick={() => setPreviewLoaded((prev) => !prev)}
                      >
                        {previewLoaded
                          ? previewImage && !shotFailed
                            ? 'Show Screenshot'
                            : 'Close Preview'
                          : 'Launch Live'}
                      </button>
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
                  ) : showScreenshot && previewImage ? (
                    <div className="case-study-browser-shot">
                      <img
                        src={previewImage}
                        alt={`${project.title} landing page preview`}
                        className="case-study-browser-img"
                        onError={() => setShotFailed(true)}
                      />
                      <button
                        type="button"
                        className="case-study-browser-shot-overlay"
                        onClick={() => setPreviewLoaded(true)}
                        data-cursor-label="Interact"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <polygon points="5 3 19 12 5 21 5 3" />
                        </svg>
                        <span>Launch Interactive Preview</span>
                      </button>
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
              ) : (
                <aside className="case-study-section case-study-build-card">
                  <div>
                    <span className="case-study-eyebrow">Build Profile</span>
                    <h2 className="case-study-heading">Execution &amp; Architecture</h2>
                  </div>

                  <div className="case-study-build-list">
                    <div className="case-study-build-row">
                      <span className="case-study-build-row-label">Mode</span>
                      <span className="case-study-build-row-value">Local / Hardware Build</span>
                    </div>
                    <div className="case-study-build-row">
                      <span className="case-study-build-row-label">Primary Role</span>
                      <span className="case-study-build-row-value">{project.role}</span>
                    </div>
                    <div className="case-study-build-row">
                      <span className="case-study-build-row-label">Core Stack</span>
                      <span className="case-study-build-row-value">{coreStackPreview}</span>
                    </div>
                  </div>

                  {project.github && (
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="case-study-rail-link"
                    >
                      <span>Browse Source Repository</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </aside>
              )}
            </div>

            {/* ─── BAND 2: BALANCED EDITORIAL MOSAIC ─── */}
            <div className="case-study-editorial-grid">
              <section id="cs-overview" className="case-study-section case-study-overview-card">
                <div className="case-study-overview-main">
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
                          <ul
                            key={blockIdx}
                            className={`case-study-bullet-list ${
                              lines.length >= 4 ? 'case-study-bullet-list--grid' : ''
                            }`}
                          >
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

                  {caseStudy && (
                    <>
                      <div className="case-study-narrative-pair">
                        <div className="case-study-narrative-box">
                          <span className="case-study-sub-label">The Challenge</span>
                          <p className="case-study-narrative-text">{caseStudy.challenge}</p>
                        </div>
                        <div className="case-study-narrative-box">
                          <span className="case-study-sub-label">The Solution</span>
                          <p className="case-study-narrative-text">{caseStudy.solution}</p>
                        </div>
                      </div>

                      <div className="case-study-capabilities">
                        <span className="case-study-sub-label">Key Capabilities &amp; Features</span>
                        <div className="case-study-capabilities-grid">
                          {caseStudy.keyCapabilities.map((item, idx) => (
                            <article key={item.title} className="case-study-capability-card">
                              <div className="case-study-capability-head">
                                <span className="case-study-capability-num">
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                <h3 className="case-study-capability-title">{item.title}</h3>
                              </div>
                              <p className="case-study-capability-detail">{item.detail}</p>
                            </article>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="case-study-overview-footer">
                  <span className="case-study-rail-links-label">Delivery Snapshot</span>
                  <div className="case-study-snapshot-grid">
                    <div className="case-study-snapshot-item">
                      <span className="case-study-snapshot-label">Index</span>
                      <span className="case-study-snapshot-value">
                        #{String(projectIndex + 1).padStart(2, '0')} of {projects.length}
                      </span>
                    </div>
                    <div className="case-study-snapshot-item">
                      <span className="case-study-snapshot-label">State</span>
                      <span className="case-study-snapshot-value">
                        <span
                          className={`case-study-status-dot ${
                            project.inDevelopment ? 'case-study-status-dot--dev' : ''
                          }`}
                          aria-hidden="true"
                        />
                        {project.inDevelopment ? 'Active Dev' : 'Shipped'}
                      </span>
                    </div>
                    <div className="case-study-snapshot-item">
                      <span className="case-study-snapshot-label">Stack Breadth</span>
                      <span className="case-study-snapshot-value">
                        {project.tags.length} Core Tools
                      </span>
                    </div>
                    <div className="case-study-snapshot-item">
                      <span className="case-study-snapshot-label">Environment</span>
                      <span className="case-study-snapshot-value">
                        {project.live ? 'Web Deployed' : 'Local / Hardware'}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              <aside id="cs-stack" className="case-study-section case-study-stack-card">
                <div className="case-study-stack-body">
                  <div>
                    <span className="case-study-eyebrow">02 / Technology</span>
                    <h2 className="case-study-heading">Tech Stack</h2>
                    <div className="project-tags">
                      {project.tags.map((tag) => (
                        <span key={tag} className="tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {caseStudy && (
                    <>
                      <div className="case-study-arch-note">
                        <span className="case-study-sub-label">Architecture Notes</span>
                        <p className="case-study-arch-text">{caseStudy.architecture}</p>
                        <span className="case-study-arch-role">
                          Role: <strong>{project.role}</strong>
                        </span>
                      </div>

                      <div className="case-study-flow">
                        <span className="case-study-sub-label">System Flow</span>
                        <ol className="case-study-flow-list">
                          {caseStudy.systemFlow.map((step) => (
                            <li key={step.layer} className="case-study-flow-item">
                              <span className="case-study-flow-layer">{step.layer}</span>
                              <p className="case-study-flow-detail">{step.detail}</p>
                            </li>
                          ))}
                        </ol>
                      </div>

                      <div className="case-study-highlights">
                        <span className="case-study-sub-label">Engineering Highlights</span>
                        <ul className="case-study-highlights-list">
                          {caseStudy.engineeringHighlights.map((note) => (
                            <li key={note}>{note}</li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}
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
                        <span aria-hidden="true">↗</span>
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
                        <span aria-hidden="true">↗</span>
                      </a>
                    )}
                  </div>
                )}
              </aside>
            </div>

            {/* ─── BAND 3: STANDALONE FLOATING GLASS BENTO BREAKDOWN ─── */}
            <section id="cs-breakdown" className="case-study-breakdown-band">
              <div className="case-study-breakdown-head">
                <div>
                  <span className="case-study-eyebrow">03 / Case Study Breakdown</span>
                  <h2 className="case-study-heading">Architecture, Scope &amp; Delivery</h2>
                </div>
                <span className="case-study-breakdown-badge">
                  {caseStudy?.isCustom ? 'Full Technical Breakdown' : 'Project Summary'}
                </span>
              </div>

              <div className="case-study-bento-grid">
                <article className="case-study-bento-card">
                  <span className="case-study-bento-num">01</span>
                  <h3 className="case-study-bento-title">Problem &amp; Context</h3>
                  <p className="case-study-bento-body">
                    {caseStudy?.challenge ?? project.description}
                  </p>
                </article>

                <article className="case-study-bento-card">
                  <span className="case-study-bento-num">02</span>
                  <h3 className="case-study-bento-title">System Architecture</h3>
                  <p className="case-study-bento-body">
                    {caseStudy?.architecture ?? `Built as ${project.role} using ${coreStackPreview}.`}
                  </p>
                </article>

                <article className="case-study-bento-card">
                  <span className="case-study-bento-num">03</span>
                  <h3 className="case-study-bento-title">Delivery &amp; Outcome</h3>
                  <p className="case-study-bento-body">
                    {caseStudy?.outcome}
                  </p>
                </article>
              </div>
            </section>

            {/* ─── BAND 4: FULL-WIDTH PAGINATION BAR ─── */}
            <nav className="case-study-nav" aria-label="Case study pagination">
              {prevProject && (
                <a
                  href={`#/projects/${toProjectSlug(prevProject.title)}`}
                  className="case-study-nav-card"
                  data-cursor-label="Previous"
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
                  data-cursor-label="Next"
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
      <Footer />
    </div>
  );
};

const ProjectCaseStudyPage = ({ slug, onBack }: ProjectCaseStudyPageProps) => (
  <ProjectCaseStudyContent key={slug} slug={slug} onBack={onBack} />
);

export default ProjectCaseStudyPage;
