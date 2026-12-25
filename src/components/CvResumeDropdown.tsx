import { useState, useEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';
import { DOCUMENTS } from '../data/siteLinks';
import { handleFileDownloadClick } from '../lib/downloadFile';

interface DownloadOption {
  href: string;
  download: string;
  title: string;
  badge: string;
  icon: React.ReactNode;
}

interface CvResumeDropdownProps {
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const downloadOptions: DownloadOption[] = [
  {
    href: DOCUMENTS.resume.href,
    download: DOCUMENTS.resume.filename,
    title: DOCUMENTS.resume.title,
    badge: 'PDF',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="12" y1="18" x2="12" y2="12" />
        <polyline points="9 15 12 18 15 15" />
      </svg>
    ),
  },
  {
    href: DOCUMENTS.cv.href,
    download: DOCUMENTS.cv.filename,
    title: DOCUMENTS.cv.title,
    badge: 'PDF',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
];

const CvResumeDropdown = ({ isOpen: controlledOpen, onOpenChange }: CvResumeDropdownProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [sliderPos, setSliderPos] = useState({ top: 0, height: 0 });
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const hasMountedRef = useRef(false);

  const showSlider = isOpen && activeIdx !== null;

  const setOpen = useCallback((next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  }, [isControlled, onOpenChange]);

  const closeMenu = useCallback(() => {
    setActiveIdx(null);
    setOpen(false);
  }, [setOpen]);

  const activateItem = (idx: number) => {
    setActiveIdx(idx);
    const target = itemRefs.current[idx];
    if (target) {
      setSliderPos({ top: target.offsetTop, height: target.offsetHeight });
    }
  };

  useEffect(() => {
    const menuEl = menuRef.current;
    if (!menuEl) return;

    const animItems = itemRefs.current.filter((el): el is HTMLAnchorElement => el !== null);

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      gsap.set(menuEl, { autoAlpha: 0, y: -6, scale: 0.98 });
      gsap.set(animItems, { opacity: 0, y: 6 });
      return;
    }

    tlRef.current?.kill();

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      gsap.set(menuEl, isOpen ? { autoAlpha: 1, y: 0, scale: 1 } : { autoAlpha: 0, y: -6, scale: 0.98 });
      gsap.set(animItems, isOpen ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 });
      return;
    }

    const tl = gsap.timeline();
    tlRef.current = tl;

    if (isOpen) {
      if (Number(gsap.getProperty(menuEl, 'opacity')) < 0.05) {
        gsap.set(animItems, { opacity: 0, y: 6 });
      }
      tl.to(menuEl, {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        duration: 0.24,
        ease: 'power3.out',
      }).to(
        animItems,
        {
          opacity: 1,
          y: 0,
          duration: 0.18,
          stagger: 0.04,
          ease: 'power2.out',
        },
        '-=0.14'
      );
    } else {
      tl.to(animItems, {
        opacity: 0,
        y: -3,
        duration: 0.11,
        stagger: { each: 0.025, from: 'end' },
        ease: 'power2.in',
      }).to(
        menuEl,
        {
          autoAlpha: 0,
          y: -6,
          scale: 0.98,
          duration: 0.15,
          ease: 'power2.in',
        },
        '-=0.04'
      );
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      tlRef.current?.kill();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = itemRefs.current.filter((el): el is HTMLAnchorElement => el !== null);
        if (!items.length) return;
        const currentIdx = items.indexOf(document.activeElement as HTMLAnchorElement);
        const nextIdx =
          e.key === 'ArrowDown'
            ? (currentIdx + 1) % items.length
            : (currentIdx - 1 + items.length) % items.length;
        items[nextIdx]?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeMenu]);

  const handleMenuMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const menuEl = menuRef.current;
    if (!menuEl) return;
    const rect = menuEl.getBoundingClientRect();
    menuEl.style.setProperty('--menu-x', `${e.clientX - rect.left}px`);
    menuEl.style.setProperty('--menu-y', `${e.clientY - rect.top}px`);
  };

  return (
    <div className="nav-cv-dropdown" ref={dropdownRef}>
      <button
        type="button"
        ref={triggerRef}
        className={`nav-cv-btn ${isOpen ? 'is-open' : ''}`}
        aria-expanded={isOpen}
        aria-controls="nav-documents-sheet"
        aria-label="CV and Resume downloads"
        onClick={() => (isOpen ? closeMenu() : setOpen(true))}
      >
        <svg className="nav-cv-download-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
        </svg>
        <span className="nav-cv-label">
          <span className="nav-cv-long">CV / </span>Resume
        </span>
        <svg
          className={`nav-cv-chevron ${isOpen ? 'is-open' : ''}`}
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      <div
        id="nav-documents-sheet"
        ref={menuRef}
        className={`nav-cv-menu ${isOpen ? 'is-open' : ''}`}
        aria-label="Download Resume or CV"
        onMouseMove={handleMenuMouseMove}
        onMouseLeave={() => setActiveIdx(null)}
      >
        <div className="nav-cv-menu-spotlight" aria-hidden="true" />
        <div
          className={`nav-cv-slider ${showSlider ? 'is-visible' : ''}`}
          style={{
            transform: `translate3d(0, ${sliderPos.top}px, 0)`,
            height: `${sliderPos.height}px`,
          }}
          aria-hidden="true"
        />

        {downloadOptions.map((option, idx) => (
          <a
            key={option.title}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            href={option.href}
            download={option.download}
            className={`nav-cv-option ${activeIdx === idx ? 'is-active' : ''}`}
            tabIndex={isOpen ? 0 : -1}
            onMouseEnter={() => activateItem(idx)}
            onFocus={() => activateItem(idx)}
            onBlur={() => setActiveIdx(null)}
            onClick={(e) => handleFileDownloadClick(e, option.href, option.download, closeMenu)}
          >
            <span className="nav-cv-option-icon" aria-hidden="true">
              {option.icon}
            </span>
            <span className="nav-cv-option-title">{option.title}</span>
            <span className="nav-cv-option-badge">{option.badge}</span>
          </a>
        ))}
      </div>
    </div>
  );
};

export default CvResumeDropdown;
