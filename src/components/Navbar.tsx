import { useState, useEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { openQuickSearch } from '../lib/overlays';
import { isMotionPaused, type IntroPhase } from '../lib/motion';
import { goToSection } from '../lib/scrollControl';
import { toggleTheme, useTheme } from '../lib/theme';
import ThemeIcon from './ui/ThemeIcon';
import CvResumeDropdown from './CvResumeDropdown';
import SearchButton from './ui/SearchButton';
import brandLogo from '../assets/logo.png';

type SectionId =
  | 'hero'
  | 'about'
  | 'education'
  | 'skills'
  | 'achievements'
  | 'projects'
  | 'research'
  | 'certificates'
  | 'moments'
  | 'contact';

type OpenMenu = null | 'more' | 'documents' | 'mobile';
type TopIndicatorKey = 'hero' | 'about' | 'more' | 'projects' | 'research' | 'certificates' | 'moments' | 'contact';

interface NavEntry {
  id: SectionId;
  href: `#${SectionId}`;
  label: string;
  icon: React.ReactNode;
}

const iconProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

const NAV_ITEMS: Record<SectionId, NavEntry> = {
  hero: {
    id: 'hero',
    href: '#hero',
    label: 'Home',
    icon: (
      <svg {...iconProps}>
        <path d="M3 10 12 2l9 8v11h-6v-7H9v7H3z" />
      </svg>
    ),
  },
  projects: {
    id: 'projects',
    href: '#projects',
    label: 'Projects',
    icon: (
      <svg {...iconProps}>
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <path d="M3 9h18M9 21V9" />
      </svg>
    ),
  },
  about: {
    id: 'about',
    href: '#about',
    label: 'About',
    icon: (
      <svg {...iconProps}>
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  education: {
    id: 'education',
    href: '#education',
    label: 'Education',
    icon: (
      <svg {...iconProps}>
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
      </svg>
    ),
  },
  skills: {
    id: 'skills',
    href: '#skills',
    label: 'Skills',
    icon: (
      <svg {...iconProps}>
        <path d="m18 16 4-4-4-4M6 8l-4 4 4 4M14.5 4l-5 16" />
      </svg>
    ),
  },
  achievements: {
    id: 'achievements',
    href: '#achievements',
    label: 'Achievements',
    icon: (
      <svg {...iconProps}>
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22" />
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
      </svg>
    ),
  },
  certificates: {
    id: 'certificates',
    href: '#certificates',
    label: 'Certificates',
    icon: (
      <svg {...iconProps}>
        <path d="M12 15l-2 5 3-2 3 2-2-5" />
        <path d="M15.5 10a3.5 3.5 0 1 0-7 0 3.5 3.5 0 0 0 7 0z" />
        <path d="M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      </svg>
    ),
  },
  research: {
    id: 'research',
    href: '#research',
    label: 'Research',
    icon: (
      <svg {...iconProps}>
        <path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3" />
        <path d="M7.5 15h9" />
      </svg>
    ),
  },
  moments: {
    id: 'moments',
    href: '#moments',
    label: 'Moments',
    icon: (
      <svg {...iconProps}>
        <rect x="3" y="7" width="13" height="14" rx="2" />
        <path d="M8 3h11a2 2 0 0 1 2 2v12M3 16h13" />
      </svg>
    ),
  },
  contact: {
    id: 'contact',
    href: '#contact',
    label: 'Contact',
    icon: (
      <svg {...iconProps}>
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    ),
  },
};

// Actual document order on the homepage.
const TRACKED_ORDER: { domId: string; target: SectionId }[] = [
  { domId: 'hero', target: 'hero' },
  { domId: 'about', target: 'about' },
  { domId: 'education', target: 'education' },
  { domId: 'skills', target: 'skills' },
  { domId: 'achievements', target: 'achievements' },
  { domId: 'projects', target: 'projects' },
  { domId: 'research', target: 'research' },
  { domId: 'certificates', target: 'certificates' },
  { domId: 'moments', target: 'moments' },
  { domId: 'contact', target: 'contact' },
  { domId: 'presence', target: 'contact' },
];

const MORE_BASE_IDS: SectionId[] = ['education', 'skills', 'achievements'];
/** While these sections are folded into More, they light up the bar item in front of them, so the marker never jumps back. */
const BAR_ITEMS: Partial<Record<SectionId, SectionId>> = { research: 'projects', moments: 'certificates' };
const MOBILE_ORDER_IDS: SectionId[] = [
  'hero',
  'about',
  'education',
  'skills',
  'achievements',
  'projects',
  'research',
  'certificates',
  'moments',
  'contact',
];

const NESTED_MORE_SET = new Set<SectionId>(MORE_BASE_IDS);

/** Below this width Research and Moments move into the More menu. */
const NARROW_QUERY = '(max-width: 1340px)';
/** Below this width Certificates moves into the More menu. Matches the navbar rules in index.css. */
const MEDIUM_QUERY = '(max-width: 1000px)';

interface NavbarProps {
  introPhase?: IntroPhase;
  logoDocked?: boolean;
}

const Navbar = ({ introPhase = 'idle', logoDocked = true }: NavbarProps) => {
  const [activeId, setActiveId] = useState<SectionId>('hero');
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [isScrolled, setIsScrolled] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.scrollY > 30 : false
  );
  const [isNarrow, setIsNarrow] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia(NARROW_QUERY).matches : false
  );
  const [isMediumCompact, setIsMediumCompact] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia(MEDIUM_QUERY).matches : false
  );
  const [isTabletCompact, setIsTabletCompact] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 760px)').matches : false
  );
  const [isMobileNav, setIsMobileNav] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 680px)').matches : false
  );
  const [tracker, setTracker] = useState<{ left: number; width: number; visible: boolean; ready: boolean }>({
    left: 0,
    width: 0,
    visible: false,
    ready: false,
  });

  const theme = useTheme();

  const headerRef = useRef<HTMLElement>(null);
  const mainLinksRef = useRef<HTMLElement>(null);
  const moreWrapRef = useRef<HTMLDivElement>(null);
  const moreTriggerRef = useRef<HTMLButtonElement>(null);
  const compactWrapRef = useRef<HTMLDivElement>(null);
  const compactTriggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Partial<Record<TopIndicatorKey, HTMLElement | null>>>({});
  const progressBarRef = useRef<HTMLDivElement>(null);
  const themeToggleRef = useRef<HTMLButtonElement>(null);
  const trackerReadyRef = useRef(false);

  const barId = (isNarrow && BAR_ITEMS[activeId]) || activeId;
  const activeTopKey: TopIndicatorKey =
    barId === 'hero' || barId === 'about' || barId === 'projects' || barId === 'research' || barId === 'moments'
      ? barId
      : barId === 'certificates'
        ? isMediumCompact
          ? 'more'
          : 'certificates'
        : barId === 'contact'
          ? isTabletCompact
            ? 'more'
            : 'contact'
          : 'more';

  const isMoreActive =
    NESTED_MORE_SET.has(activeId) ||
    (isMediumCompact && barId === 'certificates') ||
    (isTabletCompact && activeId === 'contact');

  const moreIds: SectionId[] = [
    ...MORE_BASE_IDS,
    ...(isNarrow ? (['research'] as SectionId[]) : []),
    ...(isMediumCompact ? (['certificates'] as SectionId[]) : []),
    ...(isNarrow ? (['moments'] as SectionId[]) : []),
    ...(isTabletCompact ? (['contact'] as SectionId[]) : []),
  ];

  const measureTracker = useCallback((key: TopIndicatorKey) => {
    const container = mainLinksRef.current;
    const target = itemRefs.current[key];
    if (!container || !target || container.offsetWidth === 0 || target.offsetWidth === 0) {
      setTracker((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const left = targetRect.left - containerRect.left;
    const width = targetRect.width;

    setTracker({
      left,
      width,
      visible: true,
      ready: trackerReadyRef.current,
    });

    if (!trackerReadyRef.current) {
      requestAnimationFrame(() => {
        trackerReadyRef.current = true;
        setTracker((prev) => (prev.ready ? prev : { ...prev, ready: true }));
      });
    }
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => measureTracker(activeTopKey));
    return () => cancelAnimationFrame(frame);
  }, [activeTopKey, isNarrow, isMediumCompact, isTabletCompact, isMobileNav, measureTracker]);

  useEffect(() => {
    const onResize = () => {
      measureTracker(activeTopKey);
    };
    window.addEventListener('resize', onResize, { passive: true });
    document.fonts?.ready.then(() => {
      requestAnimationFrame(() => measureTracker(activeTopKey));
    });
    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, [activeTopKey, measureTracker]);

  // Breakpoint listeners close open menus when switching layout modes.
  useEffect(() => {
    const narrowMq = window.matchMedia(NARROW_QUERY);
    const mediumMq = window.matchMedia(MEDIUM_QUERY);
    const tabletMq = window.matchMedia('(max-width: 760px)');
    const mobileMq = window.matchMedia('(max-width: 680px)');

    const onNarrowChange = (e: MediaQueryListEvent) => {
      setIsNarrow(e.matches);
      setOpenMenu(null);
    };
    const onMediumChange = (e: MediaQueryListEvent) => {
      setIsMediumCompact(e.matches);
      setOpenMenu(null);
    };
    const onTabletChange = (e: MediaQueryListEvent) => {
      setIsTabletCompact(e.matches);
      setOpenMenu(null);
    };
    const onMobileChange = (e: MediaQueryListEvent) => {
      setIsMobileNav(e.matches);
      setOpenMenu(null);
    };

    narrowMq.addEventListener('change', onNarrowChange);
    mediumMq.addEventListener('change', onMediumChange);
    tabletMq.addEventListener('change', onTabletChange);
    mobileMq.addEventListener('change', onMobileChange);
    return () => {
      narrowMq.removeEventListener('change', onNarrowChange);
      mediumMq.removeEventListener('change', onMediumChange);
      tabletMq.removeEventListener('change', onTabletChange);
      mobileMq.removeEventListener('change', onMobileChange);
    };
  }, []);

  // Outside click, focusout, and Escape handling for More and Mobile menus.
  useEffect(() => {
    if (openMenu !== 'more' && openMenu !== 'mobile') return;

    const container = openMenu === 'more' ? moreWrapRef.current : compactWrapRef.current;
    const trigger = openMenu === 'more' ? moreTriggerRef.current : compactTriggerRef.current;

    const onPointerDown = (e: PointerEvent) => {
      if (container && !container.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      if (container && !container.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpenMenu(null);
        trigger?.focus();
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  // Document-order RAF-coalesced active section tracking + scrolled header state.
  useEffect(() => {
    let rafId: number | null = null;

    const computeActive = () => {
      rafId = null;
      const scrollY = window.scrollY;
      setIsScrolled(scrollY > 30);

      if (scrollY <= 24) {
        setActiveId((prev) => (prev === 'hero' ? prev : 'hero'));
        return;
      }

      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0 && scrollY >= maxScroll - 24) {
        setActiveId((prev) => (prev === 'contact' ? prev : 'contact'));
        return;
      }

      const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 84;
      const readingLine = Math.max(headerBottom + 16, window.innerHeight * 0.25);

      let current: SectionId = 'hero';
      for (const entry of TRACKED_ORDER) {
        const el = document.getElementById(entry.domId);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= readingLine) {
          current = entry.target;
        }
      }

      setActiveId((prev) => (prev === current ? prev : current));
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(computeActive);
    };

    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('hashchange', schedule);
    window.addEventListener('popstate', schedule);
    document.fonts?.ready.then(schedule);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    if (resizeObserver && document.body) {
      resizeObserver.observe(document.body);
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('hashchange', schedule);
      window.removeEventListener('popstate', schedule);
      resizeObserver?.disconnect();
    };
  }, []);

  // Scroll Progress Bar (GPU-composited scaleX, zero layout reflows).
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.to(progressBarRef.current, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.body,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.05,
        },
      });
    },
    { dependencies: [], scope: headerRef }
  );

  // Reveal the floating capsule and nav links in place as the splash logo flies into .nav-logo.
  useGSAP(
    () => {
      const headerEl = headerRef.current;
      if (!headerEl || introPhase !== 'revealing' || isMotionPaused()) return;

      gsap.fromTo(
        headerEl,
        { opacity: 0 },
        { opacity: 1, duration: 0.38, delay: 0.14, ease: 'power2.out', clearProps: 'opacity' }
      );

      const navItems = headerEl.querySelectorAll(
        '.nav-mainlinks > a, .nav-more-wrap, .nav-compact, .nav-right > *'
      );
      if (navItems.length > 0) {
        gsap.fromTo(
          navItems,
          { opacity: 0, y: -8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.38,
            delay: 0.2,
            stagger: 0.035,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          }
        );
      }
    },
    { dependencies: [introPhase], scope: headerRef }
  );

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: SectionId) => {
    if (!document.getElementById(id)) return;
    e.preventDefault();
    setOpenMenu(null);
    setActiveId(id);
    goToSection(id);
  };

  return (
    <>
      <div className="scroll-progress-container" aria-hidden="true">
        <div className="scroll-progress-bar" ref={progressBarRef} />
      </div>

      <header
        ref={headerRef}
        className={`navbar ${isScrolled ? 'is-scrolled' : ''} ${introPhase === 'waiting' ? 'navbar--intro-wait' : ''}`}
      >
        <div className="navbar-inner">
          <a
            href="#hero"
            className={`nav-logo ${!logoDocked ? 'nav-logo--dock-wait' : ''}`}
            onClick={(e) => handleNavClick(e, 'hero')}
            aria-label="Rianto.dev — Home"
          >
            <img src={brandLogo} alt="" className="brand-logo-mark brand-logo-mark--nav" aria-hidden="true" />
            <span className="brand-logo-text">
              Rianto<span className="brand-logo-accent">.dev</span>
            </span>
          </a>

          <nav
            ref={mainLinksRef}
            className="nav-mainlinks"
            aria-label="Portfolio"
          >
            <span
              className={`nav-tracker ${tracker.visible ? 'is-visible' : ''} ${tracker.ready ? 'is-ready' : ''}`}
              style={{
                width: `${tracker.width}px`,
                transform: `translate3d(${tracker.left}px, 0, 0)`,
              }}
              aria-hidden="true"
            />

            {(['hero', 'about'] as const).map((id) => {
              const item = NAV_ITEMS[id];
              const isCurrent = activeId === id;
              return (
                <a
                  key={id}
                  href={item.href}
                  ref={(el) => {
                    itemRefs.current[id] = el;
                  }}
                  aria-current={isCurrent ? 'location' : undefined}
                  className={`nav-link-item ${isCurrent ? 'is-current' : ''}`}
                  onClick={(e) => handleNavClick(e, id)}
                >
                  <span className="nav-link-dot" aria-hidden="true" />
                  <span>{item.label}</span>
                </a>
              );
            })}

            <div className="nav-disclosure" ref={moreWrapRef}>
              <button
                type="button"
                ref={(el) => {
                  moreTriggerRef.current = el;
                  itemRefs.current.more = el;
                }}
                className={`nav-more-trigger ${isMoreActive ? 'is-current' : ''} ${openMenu === 'more' ? 'is-open' : ''}`}
                aria-expanded={openMenu === 'more'}
                aria-controls="nav-more-sheet"
                onClick={() => setOpenMenu((prev) => (prev === 'more' ? null : 'more'))}
              >
                <span className="nav-link-dot" aria-hidden="true" />
                <span>More</span>
                <svg
                  className="nav-chevron"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {openMenu === 'more' && (
                <div
                  id="nav-more-sheet"
                  className="nav-sheet nav-sheet--more"
                  aria-label="More sections"
                >
                  {moreIds.map((id) => {
                    const item = NAV_ITEMS[id];
                    const isCurrent = activeId === id;
                    return (
                      <a
                        key={id}
                        href={item.href}
                        aria-current={isCurrent ? 'location' : undefined}
                        className={`nav-sheet-link ${isCurrent ? 'is-current' : ''}`}
                        onClick={(e) => handleNavClick(e, id)}
                      >
                        <span className="nav-sheet-icon" aria-hidden="true">
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            <a
              href="#projects"
              ref={(el) => {
                itemRefs.current.projects = el;
              }}
              aria-current={activeId === 'projects' ? 'location' : undefined}
              className={`nav-link-item ${barId === 'projects' ? 'is-current' : ''}`}
              onClick={(e) => handleNavClick(e, 'projects')}
            >
              <span className="nav-link-dot" aria-hidden="true" />
              <span>Projects</span>
            </a>

            {!isNarrow && (
              <a
                href="#research"
                ref={(el) => {
                  itemRefs.current.research = el;
                }}
                aria-current={activeId === 'research' ? 'location' : undefined}
                className={`nav-link-item ${activeId === 'research' ? 'is-current' : ''}`}
                onClick={(e) => handleNavClick(e, 'research')}
              >
                <span className="nav-link-dot" aria-hidden="true" />
                <span>Research</span>
              </a>
            )}

            {!isMediumCompact && (
              <a
                href="#certificates"
                ref={(el) => {
                  itemRefs.current.certificates = el;
                }}
                aria-current={activeId === 'certificates' ? 'location' : undefined}
                className={`nav-link-item ${barId === 'certificates' ? 'is-current' : ''}`}
                onClick={(e) => handleNavClick(e, 'certificates')}
              >
                <span className="nav-link-dot" aria-hidden="true" />
                <span>Certificates</span>
              </a>
            )}

            {!isNarrow && (
              <a
                href="#moments"
                ref={(el) => {
                  itemRefs.current.moments = el;
                }}
                aria-current={activeId === 'moments' ? 'location' : undefined}
                className={`nav-link-item ${activeId === 'moments' ? 'is-current' : ''}`}
                onClick={(e) => handleNavClick(e, 'moments')}
              >
                <span className="nav-link-dot" aria-hidden="true" />
                <span>Moments</span>
              </a>
            )}

            {!isTabletCompact && (
              <a
                href="#contact"
                ref={(el) => {
                  itemRefs.current.contact = el;
                }}
                aria-current={activeId === 'contact' ? 'location' : undefined}
                className={`nav-link-item ${activeId === 'contact' ? 'is-current' : ''}`}
                onClick={(e) => handleNavClick(e, 'contact')}
              >
                <span className="nav-link-dot" aria-hidden="true" />
                <span>Contact</span>
              </a>
            )}
          </nav>

          <div className="nav-right">
            <SearchButton />

            <button
              type="button"
              ref={themeToggleRef}
              className="theme-toggle"
              onClick={() => toggleTheme(themeToggleRef.current)}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <ThemeIcon theme={theme} />
            </button>

            <CvResumeDropdown
              isOpen={openMenu === 'documents'}
              onOpenChange={(next) => setOpenMenu(next ? 'documents' : null)}
            />

            <div className="nav-compact" ref={compactWrapRef}>
              <button
                type="button"
                ref={compactTriggerRef}
                className={`nav-compact-btn ${openMenu === 'mobile' ? 'is-open' : ''}`}
                aria-expanded={openMenu === 'mobile'}
                aria-controls="nav-mobile-sheet"
                aria-label={openMenu === 'mobile' ? 'Close navigation menu' : 'Open navigation menu'}
                onClick={() => setOpenMenu((prev) => (prev === 'mobile' ? null : 'mobile'))}
              >
                {openMenu === 'mobile' ? (
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 5l14 14M19 5 5 19" />
                  </svg>
                ) : (
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 6h18M3 12h18M3 18h18" />
                  </svg>
                )}
              </button>

              {openMenu === 'mobile' && (
                <nav
                  id="nav-mobile-sheet"
                  className="nav-sheet nav-sheet--mobile"
                  aria-label="Mobile navigation"
                >
                  <button
                    type="button"
                    className="nav-sheet-link nav-sheet-search"
                    onClick={() => {
                      setOpenMenu(null);
                      openQuickSearch();
                    }}
                  >
                    <span className="nav-sheet-icon" aria-hidden="true">
                      <svg {...iconProps}>
                        <circle cx="11" cy="11" r="7" />
                        <path d="m20 20-4-4" />
                      </svg>
                    </span>
                    <span>Search</span>
                  </button>
                  {MOBILE_ORDER_IDS.map((id) => {
                    const item = NAV_ITEMS[id];
                    const isCurrent = activeId === id;
                    return (
                      <a
                        key={id}
                        href={item.href}
                        aria-current={isCurrent ? 'location' : undefined}
                        className={`nav-sheet-link ${isCurrent ? 'is-current' : ''}`}
                        onClick={(e) => handleNavClick(e, id)}
                      >
                        <span className="nav-sheet-icon" aria-hidden="true">
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </a>
                    );
                  })}
                </nav>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
};

export default Navbar;
