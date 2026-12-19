import { useState, useEffect } from 'react';
import IdCardDrop from '../IdCardDrop';
import HeroPortrait from './HeroPortrait';

interface HeroSectionProps {
  motionPaused?: boolean;
}

const roles = [
  'Full-Stack Developer',
  'Embedded Systems Developer',
  'CSE Student at AUST',
];

const HOLD_MS = 3400;
const TYPE_MS = 56;

const TypingEffect = ({ paused }: { paused: boolean }) => {
  const [roleIdx, setRoleIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(roles[0].length);
  const [docHidden, setDocHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  useEffect(() => {
    const onVisibility = () => setDocHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const stopped = paused || docHidden;

  useEffect(() => {
    if (stopped) return;

    const current = roles[roleIdx];
    const isComplete = charIdx >= current.length;

    const timer = window.setTimeout(
      () => {
        if (isComplete) {
          setRoleIdx((prev) => (prev + 1) % roles.length);
          setCharIdx(1);
        } else {
          setCharIdx((prev) => prev + 1);
        }
      },
      isComplete ? HOLD_MS : TYPE_MS
    );

    return () => window.clearTimeout(timer);
  }, [charIdx, roleIdx, stopped]);

  const currentRole = roles[roleIdx];
  const visibleText = stopped ? currentRole : currentRole.slice(0, Math.max(1, charIdx));

  return (
    <>
      <span className="sr-only">
        Full-Stack Developer, Embedded Systems Developer, and CSE Student at AUST
      </span>
      <span className="hero-role-animated" aria-hidden="true">
        {visibleText}
        <span className="typing-cursor" />
      </span>
    </>
  );
};

const HeroSection = ({ motionPaused = false }: HeroSectionProps) => {
  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    const offset = window.matchMedia('(max-width: 680px)').matches ? 80 : 92;
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
    if (window.location.hash !== `#${id}`) {
      window.history.pushState(null, '', `#${id}`);
    }
    window.scrollTo({ top, behavior: 'smooth' });
  };

  return (
    <section id="hero" className={`hero-section ${motionPaused ? 'is-motion-paused' : ''}`}>
      <div className="hero-inner">
        <div className="hero-intro">
          <p className="hero-greeting">Hello, I’m</p>

          <h1 className="hero-title">
            <span className="hero-name-first">Mahim Abdullah</span>{' '}
            <em className="hero-name-last">
              Rianto.
              <svg
                className="hero-name-underline"
                viewBox="0 0 290 25"
                aria-hidden="true"
              >
                <path
                  d="M3 21Q106-6 284 10Q199 5 107 19"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </em>
          </h1>

          <p className="hero-subtitle">
            <TypingEffect paused={motionPaused} />
          </p>

          <p className="hero-description">
            I study Computer Science and Engineering at AUST. I build web apps and embedded
            systems, from a transit planner for Dhaka to a robot that fights fires.
          </p>

          <div className="hero-cta">
            <a
              href="#projects"
              className="hero-btn hero-btn--primary"
              onClick={(e) => scrollToSection(e, 'projects')}
            >
              View Projects
            </a>
            <a
              href="#contact"
              className="hero-btn hero-btn--outline"
              onClick={(e) => scrollToSection(e, 'contact')}
            >
              Contact Me
            </a>

            <div className="hero-socials">
              <a
                href="https://github.com/Mahimrio"
                target="_blank"
                rel="noopener noreferrer"
                title="GitHub"
                aria-label="GitHub"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 .9a11.3 11.3 0 0 0-3.58 22c.57.1.78-.24.78-.54v-2.1c-3.17.7-3.84-1.33-3.84-1.33-.52-1.32-1.27-1.67-1.27-1.67-1.04-.7.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.76 2.68 1.25 3.34.96.1-.74.4-1.24.73-1.53-2.53-.29-5.19-1.27-5.19-5.64 0-1.25.45-2.27 1.17-3.07-.12-.28-.5-1.45.11-3.03 0 0 .97-.31 3.15 1.17a10.9 10.9 0 0 1 5.74 0c2.18-1.48 3.14-1.17 3.14-1.17.62 1.58.23 2.75.12 3.03.73.8 1.17 1.82 1.17 3.07 0 4.38-2.67 5.34-5.21 5.63.41.35.77 1.05.77 2.12v3.08c0 .3.2.65.79.54A11.3 11.3 0 0 0 12 .9Z" />
                </svg>
              </a>
              <a
                href="https://www.linkedin.com/in/mahim-abdullah-55a4053b2"
                target="_blank"
                rel="noopener noreferrer"
                title="LinkedIn"
                aria-label="LinkedIn"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="4" cy="4" r="2.3" />
                  <path d="M2 8h4v14H2zm7 0h4v1.9C14.1 8.3 15.4 7.6 17.4 7.6c3.7 0 4.6 2.4 4.6 6.1V22h-4.1v-7.4c0-2-.4-3.4-2.2-3.4-2 0-2.6 1.4-2.6 3.4V22H9Z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <HeroPortrait paused={motionPaused} />
      </div>

      {/* Interactive Hanging AUST Student ID Card in the Right Corner Empty Space (Hidden via CSS rule per owner requirements) */}
      <div className="hero-corner-card">
        <IdCardDrop />
      </div>

      <a
        href="#about"
        className="hero-scroll-cue"
        onClick={(e) => scrollToSection(e, 'about')}
        aria-label="Scroll to About section"
      >
        <span>Scroll</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </a>
    </section>
  );
};

export default HeroSection;
