import { useEffect, useState, Suspense, lazy } from 'react';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { PortfolioDataProvider } from './context/PortfolioDataContext';
import Layout from './components/Layout';
import SmoothScroll from './components/SmoothScroll';
import Loader from './components/Loader';
import TargetCursor from './components/TargetCursor';
import HeroSection from './components/sections/HeroSection';
import AboutSection from './components/sections/AboutSection';
import AchievementsSection from './components/sections/AchievementsSection';
import ProjectsSection from './components/sections/ProjectsSection';
import CertificatesSection from './components/sections/CertificatesSection';
import ContactSection from './components/sections/ContactSection';
import SocialsSection from './components/sections/SocialsSection';
import { getProjectSlugFromHash } from './lib/projectSlug';

const PortfolioBackground = lazy(() => import('./components/canvas/PortfolioBackground'));
const AdminApp = lazy(() => import('./components/admin/AdminApp'));
const ProjectCaseStudyPage = lazy(() => import('./components/pages/ProjectCaseStudyPage'));

function isAdminHash(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash;
  return hash === '#/admin' || hash.startsWith('#/admin?');
}

function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminHash);
  const [projectSlug, setProjectSlug] = useState<string | null>(() => getProjectSlugFromHash());
  const [loading, setLoading] = useState<boolean>(() => !isAdminHash() && !getProjectSlugFromHash());
  const [motionPaused, setMotionPaused] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionPreference = (e: MediaQueryListEvent) => {
      setMotionPaused(e.matches);
    };
    mq.addEventListener('change', onMotionPreference);
    return () => mq.removeEventListener('change', onMotionPreference);
  }, []);

  // CSS animations outside the hero (button shimmer, footer dot) pause through this root class.
  useEffect(() => {
    document.documentElement.classList.toggle('is-motion-paused', motionPaused);
  }, [motionPaused]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash;
      const nextIsAdmin = isAdminHash();
      const nextSlug = getProjectSlugFromHash();
      setIsAdminRoute(nextIsAdmin);
      setProjectSlug(nextSlug);

      if (!nextIsAdmin && !nextSlug && hash.startsWith('#') && !hash.startsWith('#/')) {
        const targetId = hash.slice(1);
        setLoading(false);
        requestAnimationFrame(() => {
          setTimeout(() => {
            if (targetId) {
              document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
            }
            ScrollTrigger.refresh();
          }, 80);
        });
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        if (isAdminHash()) {
          window.location.hash = '#/';
        } else {
          window.location.hash = '#/admin';
        }
      }
    };

    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const exitAdmin = () => {
    window.location.hash = '#/';
    setIsAdminRoute(false);
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  };

  const exitCaseStudy = () => {
    setLoading(false);
    setProjectSlug(null);
    window.location.hash = '#projects';
    requestAnimationFrame(() => {
      setTimeout(() => {
        document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
        ScrollTrigger.refresh();
      }, 80);
    });
  };

  const handleLoaderComplete = () => {
    setLoading(false);
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  };

  return (
    <PortfolioDataProvider>
      {!isAdminRoute && (
        <TargetCursor
          targetSelector='.cursor-target, a, button, [role="button"]'
          spinDuration={motionPaused ? 0 : 2}
          hideDefaultCursor
          parallaxOn
        />
      )}
      {isAdminRoute ? (
        <Suspense fallback={<div className="admin-loading">Loading Admin Panel...</div>}>
          <AdminApp onExit={exitAdmin} />
        </Suspense>
      ) : (
        <>
          <Suspense fallback={<div className="portfolio-bg-layer" aria-hidden="true" />}>
            <PortfolioBackground paused={motionPaused} />
          </Suspense>
          {projectSlug ? (
            <SmoothScroll>
              <Suspense fallback={<div className="case-study-loading">Loading Case Study...</div>}>
                <ProjectCaseStudyPage slug={projectSlug} onBack={exitCaseStudy} />
              </Suspense>
            </SmoothScroll>
          ) : (
            <>
              {loading && <Loader onComplete={handleLoaderComplete} />}
              <SmoothScroll>
                <Layout>
                  <HeroSection motionPaused={motionPaused} />
                  <AboutSection motionPaused={motionPaused} />
                  <AchievementsSection />
                  <ProjectsSection />
                  <CertificatesSection />
                  <ContactSection />
                  <SocialsSection />
                </Layout>
              </SmoothScroll>
            </>
          )}
          <button
            type="button"
            className="motion-toggle-btn"
            onClick={() => setMotionPaused((prev) => !prev)}
            aria-label={motionPaused ? 'Play motion' : 'Pause motion'}
            title={motionPaused ? 'Play motion' : 'Pause motion'}
            aria-pressed={motionPaused}
          >
            {motionPaused ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M6 4v16l14-8Z" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <path d="M8 5v14M16 5v14" />
              </svg>
            )}
          </button>
        </>
      )}
    </PortfolioDataProvider>
  );
}

export default App;
