import { useEffect, useState, Suspense, lazy, type ComponentProps } from 'react';
import { PortfolioDataProvider } from './context/PortfolioDataContext';
import Layout from './components/Layout';
import SmoothScroll from './components/SmoothScroll';
import Loader from './components/Loader';
import TargetCursor from './components/TargetCursor';
import ChatButton from './components/ui/ChatButton';
import Overlays from './components/overlays/Overlays';
import HeroSection from './components/sections/HeroSection';
import AboutSection from './components/sections/AboutSection';
import AchievementsSection from './components/sections/AchievementsSection';
import ProjectsSection from './components/sections/ProjectsSection';
import ResearchSection from './components/sections/ResearchSection';
import CertificatesSection from './components/sections/CertificatesSection';
import MomentsSection from './components/sections/MomentsSection';
import ContactSection from './components/sections/ContactSection';
import SocialsSection from './components/sections/SocialsSection';
import { getLoadedCaseStudyPage, loadCaseStudyPage } from './lib/caseStudies';
import type { IntroPhase } from './lib/motion';
import { useCardGlow } from './lib/useCardGlow';
import { useRoute } from './lib/useRoute';

const PortfolioBackground = lazy(() => import('./components/canvas/PortfolioBackground'));
const AdminApp = lazy(() => import('./components/admin/AdminApp'));
const LazyCaseStudyPage = lazy(loadCaseStudyPage);

/** Shows a case study at once when its code is already here. Otherwise the placeholder shows until it arrives. */
const CaseStudyRoute = (props: ComponentProps<typeof LazyCaseStudyPage>) => {
  const [Page] = useState(() => getLoadedCaseStudyPage() ?? LazyCaseStudyPage);
  return <Page {...props} />;
};

function App() {
  const { route, backToProjects } = useRoute();
  const [introPhase, setIntroPhase] = useState<IntroPhase>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'idle'
      : 'waiting'
  );
  const [logoDocked, setLogoDocked] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [loaderDone, setLoaderDone] = useState(false);
  const [motionPaused, setMotionPaused] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  useCardGlow(motionPaused);

  const isAdminRoute = route.page === 'admin';
  const loading = route.page === 'home' && route.isFirst && !loaderDone;
  const activeIntroPhase: IntroPhase =
    !route.isFirst || route.page !== 'home' || motionPaused ? 'idle' : introPhase;
  const activeLogoDocked = activeIntroPhase === 'idle' || logoDocked;
  const toggleMotion = () => setMotionPaused((prev) => !prev);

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
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        window.location.hash = isAdminRoute ? '#/' : '#/admin';
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAdminRoute]);

  const exitAdmin = () => {
    window.location.hash = '#/';
  };

  const handleRevealStart = () => setIntroPhase('revealing');
  const handleLogoDocked = () => setLogoDocked(true);
  const handleLoaderComplete = () => {
    setLogoDocked(true);
    setIntroPhase('idle');
    setLoaderDone(true);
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
          {route.slug ? (
            <SmoothScroll>
              <Suspense fallback={<div className="case-study-loading">Loading Case Study...</div>}>
                <CaseStudyRoute slug={route.slug} onBack={backToProjects} />
              </Suspense>
            </SmoothScroll>
          ) : (
            <>
              {loading && (
                <Loader
                  onRevealStart={handleRevealStart}
                  onLogoDocked={handleLogoDocked}
                  onComplete={handleLoaderComplete}
                />
              )}
              <SmoothScroll>
                <Layout introPhase={activeIntroPhase} logoDocked={activeLogoDocked}>
                  <HeroSection motionPaused={motionPaused} introPhase={activeIntroPhase} />
                  <AboutSection motionPaused={motionPaused} />
                  <AchievementsSection />
                  <ProjectsSection />
                  <ResearchSection />
                  <CertificatesSection />
                  <MomentsSection />
                  <ContactSection />
                  <SocialsSection />
                </Layout>
              </SmoothScroll>
            </>
          )}
          <button
            type="button"
            className="motion-toggle-btn"
            onClick={toggleMotion}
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
          <ChatButton />
          <Overlays motionPaused={motionPaused} onToggleMotion={toggleMotion} />
        </>
      )}
    </PortfolioDataProvider>
  );
}

export default App;
