import { useEffect, useState, Suspense, lazy } from 'react';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { PortfolioDataProvider } from './context/PortfolioDataContext';
import Layout from './components/Layout';
import SmoothScroll from './components/SmoothScroll';
import Loader from './components/Loader';
import HeroSection from './components/sections/HeroSection';
import AboutSection from './components/sections/AboutSection';
import AchievementsSection from './components/sections/AchievementsSection';
import ProjectsSection from './components/sections/ProjectsSection';
import CertificatesSection from './components/sections/CertificatesSection';
import ContactSection from './components/sections/ContactSection';
import SocialsSection from './components/sections/SocialsSection';
import { getProjectSlugFromHash } from './lib/projectSlug';

const BackgroundCanvas = lazy(() => import('./components/canvas/BackgroundCanvas'));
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

  useEffect(() => {
    const onHashChange = () => {
      setIsAdminRoute(isAdminHash());
      setProjectSlug(getProjectSlugFromHash());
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
      {isAdminRoute ? (
        <Suspense fallback={<div className="admin-loading">Loading Admin Panel...</div>}>
          <AdminApp onExit={exitAdmin} />
        </Suspense>
      ) : projectSlug ? (
        <>
          <Suspense fallback={null}>
            <BackgroundCanvas />
          </Suspense>
          <SmoothScroll>
            <Suspense fallback={<div className="case-study-loading">Loading Case Study...</div>}>
              <ProjectCaseStudyPage slug={projectSlug} onBack={exitCaseStudy} />
            </Suspense>
          </SmoothScroll>
        </>
      ) : (
        <>
          {loading && <Loader onComplete={handleLoaderComplete} />}
          <Suspense fallback={null}>
            <BackgroundCanvas />
          </Suspense>
          <SmoothScroll>
            <Layout>
              <HeroSection />
              <AboutSection />
              <AchievementsSection />
              <ProjectsSection />
              <CertificatesSection />
              <ContactSection />
              <SocialsSection />
            </Layout>
          </SmoothScroll>
        </>
      )}
    </PortfolioDataProvider>
  );
}

export default App;
