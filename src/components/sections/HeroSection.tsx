import { useState, useEffect, useRef, type CSSProperties } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { HeroJourney, HeroQuote } from './HeroNotes';
import HeroPortrait from './HeroPortrait';
import { isMotionPaused, type IntroPhase } from '../../lib/motion';
import { goToSection } from '../../lib/scrollControl';
import { useOnScreen } from '../../lib/useOnScreen';

interface HeroSectionProps {
  motionPaused?: boolean;
  introPhase?: IntroPhase;
}

const FIRST_NAME_WORDS = ['Mahim', 'Abdullah'];
const FIRST_NAME_LAST_INDEX = 13;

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

const renderFirstName = () => {
  const nodes: React.ReactNode[] = [];
  let charIdx = 0;

  FIRST_NAME_WORDS.forEach((word, wordIdx) => {
    const chars = Array.from(word).map((ch, i) => {
      const progress = charIdx / FIRST_NAME_LAST_INDEX;
      charIdx += 1;
      return (
        <span
          key={`${wordIdx}-${i}`}
          className="hero-char"
          style={{ '--char-p': progress.toFixed(4) } as CSSProperties}
        >
          {ch}
        </span>
      );
    });

    nodes.push(
      <span key={word} className="hero-word">
        {chars}
      </span>
    );

    if (wordIdx < FIRST_NAME_WORDS.length - 1) {
      nodes.push(' ');
      charIdx += 1;
    }
  });

  return nodes;
};

const HeroSection = ({ motionPaused = false, introPhase = 'idle' }: HeroSectionProps) => {
  const sectionRef = useRef<HTMLElement>(null);
  /** Nothing in the hero moves while nobody can see it. */
  const isResting = !useOnScreen(sectionRef) || motionPaused;
  const heroTlRef = useRef<gsap.core.Timeline | null>(null);
  const playedRef = useRef(false);
  const shouldStageRef = useRef(introPhase === 'waiting');
  const [heroDone, setHeroDone] = useState(introPhase !== 'waiting');

  const introActive = introPhase !== 'idle' && !motionPaused && !heroDone;

  useGSAP(
    () => {
      const sectionEl = sectionRef.current;
      if (!sectionEl || !shouldStageRef.current || isMotionPaused()) return;

      const tl = gsap.timeline({
        paused: true,
        onComplete: () => setHeroDone(true),
      });

      tl.fromTo(
        '.hero-greeting-inner',
        { yPercent: 110, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.44, ease: 'power3.out', clearProps: 'transform,opacity' },
        0
      );
      tl.fromTo(
        '.hero-char',
        {
          y: 36,
          opacity: 0,
          rotateX: -55,
          filter: 'blur(8px)',
          transformOrigin: '50% 85%',
        },
        {
          y: 0,
          opacity: 1,
          rotateX: 0,
          filter: 'blur(0px)',
          duration: 0.58,
          stagger: { each: 0.022, from: 'start' },
          ease: 'expo.out',
          clearProps: 'transform,opacity,filter',
        },
        0.04
      );
      tl.fromTo(
        '.hero-name-last',
        { y: 26, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.68, ease: 'expo.out', clearProps: 'transform,opacity' },
        0.14
      );

      const underlinePath = sectionEl.querySelector<SVGPathElement>('.hero-name-underline path');
      if (underlinePath) {
        const len = underlinePath.getTotalLength();
        tl.fromTo(
          underlinePath,
          { strokeDasharray: len, strokeDashoffset: len, opacity: 0.2 },
          {
            strokeDashoffset: 0,
            opacity: 1,
            duration: 0.56,
            ease: 'power2.inOut',
            clearProps: 'strokeDasharray,strokeDashoffset,opacity',
          },
          0.32
        );
      }

      tl.fromTo(
        '.hero-art',
        { scale: 0.94, y: 18, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: 0.72, ease: 'power3.out', clearProps: 'transform,opacity' },
        0.12
      );
      tl.fromTo(
        '.hero-tech-badge',
        { scale: 0.74, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.48,
          stagger: 0.09,
          ease: 'back.out(1.6)',
          clearProps: 'transform,opacity',
        },
        0.34
      );
      tl.fromTo(
        '.hero-subtitle',
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.42, ease: 'power2.out', clearProps: 'transform,opacity' },
        0.24
      );
      tl.fromTo(
        '.hero-description',
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.46, ease: 'power2.out', clearProps: 'transform,opacity' },
        0.3
      );
      tl.fromTo(
        '.hero-cta > *',
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.42,
          stagger: 0.05,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        },
        0.38
      );
      tl.fromTo(
        '.hero-journey, .hero-quote',
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.46, stagger: 0.07, ease: 'power2.out', clearProps: 'transform,opacity' },
        0.46
      );
      tl.fromTo(
        '.hero-scroll-cue',
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.42, ease: 'power2.out', clearProps: 'transform,opacity' },
        0.54
      );

      heroTlRef.current = tl;
      return () => {
        heroTlRef.current = null;
      };
    },
    { dependencies: [], scope: sectionRef }
  );

  useEffect(() => {
    const tl = heroTlRef.current;
    if (!tl) return;
    if (motionPaused) {
      tl.progress(1);
      playedRef.current = true;
      return;
    }
    if (introPhase === 'revealing' && !playedRef.current) {
      playedRef.current = true;
      tl.play();
    }
  }, [introPhase, motionPaused]);

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    goToSection(id);
  };

  return (
    <section
      ref={sectionRef}
      id="hero"
      className={`hero-section ${motionPaused ? 'is-motion-paused' : ''} ${introActive ? 'is-intro-active' : ''}`}
    >
      <div className="hero-inner">
        <div className="hero-intro">
          <p className="hero-greeting">
            <span className="hero-reveal-mask">
              <span className="hero-greeting-inner">Hello, I’m</span>
            </span>
          </p>

          <h1 className="hero-title">
            <span className="hero-name-first">
              <span className="sr-only">Mahim Abdullah</span>
              <span aria-hidden="true">{renderFirstName()}</span>
            </span>{' '}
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
            <TypingEffect paused={isResting || introPhase === 'waiting'} />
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
                href="https://www.linkedin.com/in/mahimrio"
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

        <HeroPortrait paused={isResting} />
        <HeroJourney paused={isResting || introPhase === 'waiting'} />
      </div>

      <HeroQuote paused={isResting || introPhase === 'waiting'} />

      <a
        href="#about"
        className="hero-scroll-cue"
        onClick={(e) => scrollToSection(e, 'about')}
        aria-label="Scroll to About section"
      >
        <span className="hero-scroll-mouse" aria-hidden="true">
          <span className="hero-scroll-wheel" />
        </span>
        <span className="hero-scroll-label">Scroll</span>
        <svg className="hero-scroll-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </a>
    </section>
  );
};

export default HeroSection;
