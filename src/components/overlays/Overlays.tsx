import { Suspense, lazy, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  closeOverlay,
  loadCertificateViewer,
  loadQuickSearch,
  openQuickSearch,
  overlay,
} from '../../lib/overlays';

const QuickSearch = lazy(loadQuickSearch);
const CertificateViewer = lazy(loadCertificateViewer);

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
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('hashchange', closeOverlay);
    };
  }, []);

  // Leaving the public pages must not leave an overlay open behind the admin panel.
  useEffect(() => closeOverlay, []);

  return createPortal(
    <Suspense fallback={null}>
      {current?.kind === 'search' && (
        <QuickSearch motionPaused={motionPaused} onToggleMotion={onToggleMotion} />
      )}
      {current?.kind === 'certificate' && (
        <CertificateViewer certificateKey={current.certificateKey} origin={current.origin} />
      )}
    </Suspense>,
    document.body
  );
};

export default Overlays;
