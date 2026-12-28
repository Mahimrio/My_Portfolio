import { Suspense, lazy, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  closeOverlay,
  loadCertificateViewer,
  loadChat,
  loadPhotoViewer,
  loadQuickSearch,
  openQuickSearch,
  overlay,
} from '../../lib/overlays';
import { NAVIGATE_EVENT } from '../../lib/projectRoutes';

const QuickSearch = lazy(loadQuickSearch);
const PortfolioChat = lazy(loadChat);
const CertificateViewer = lazy(loadCertificateViewer);
const PhotoViewer = lazy(loadPhotoViewer);

interface OverlaysProps {
  motionPaused: boolean;
  onToggleMotion: () => void;
}

/**
 * Shows the open overlay, if any, and listens for Ctrl/Cmd + K.
 * Overlays sit outside #root, because the page inside it is made inert while one is open.
 */
const Overlays = ({ motionPaused, onToggleMotion }: OverlaysProps) => {
  const current = overlay.use();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      if (overlay.get()?.kind === 'search') closeOverlay();
      else openQuickSearch();
    };
    window.addEventListener('keydown', onKeyDown);
    // Back or Forward can change the page while an overlay is open.
    window.addEventListener('hashchange', closeOverlay);
    window.addEventListener(NAVIGATE_EVENT, closeOverlay);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('hashchange', closeOverlay);
      window.removeEventListener(NAVIGATE_EVENT, closeOverlay);
    };
  }, []);

  // Leaving the public pages must not leave an overlay open behind the admin panel.
  useEffect(() => closeOverlay, []);

  return createPortal(
    <Suspense fallback={null}>
      {current?.kind === 'search' && (
        <QuickSearch motionPaused={motionPaused} onToggleMotion={onToggleMotion} />
      )}
      {current?.kind === 'chat' && <PortfolioChat />}
      {current?.kind === 'certificate' && (
        <CertificateViewer certificateKey={current.certificateKey} origin={current.origin} />
      )}
      {current?.kind === 'photo' && (
        <PhotoViewer momentId={current.momentId} origin={current.origin} onShow={current.onShow} />
      )}
    </Suspense>,
    document.body
  );
};

export default Overlays;
