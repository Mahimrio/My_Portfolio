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

const BackgroundCanvas = lazy(() => import('./components/canvas/BackgroundCanvas'));
const AdminApp = lazy(() => import('./components/admin/AdminApp'));

function isAdminHash(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash;
  return hash === '#/admin' || hash.startsWith('#/admin?');
}

function App() {
  const [loading, setLoading] = useState(true);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminHash);

  useEffect(() => {
    const onHashChange = () => {
      setIsAdminRoute(isAdminHash());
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
