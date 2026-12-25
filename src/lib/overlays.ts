import type { CertificateItem } from '../types/portfolio';
import { getCertificateKey } from './certificateImages';
import { createStore } from './createStore';
import { resolveAssetUrl } from './supabase';

export type Overlay =
  | { kind: 'search' }
  | { kind: 'chat' }
  | { kind: 'certificate'; certificateKey: string; origin: HTMLElement | null };

/** The overlay on top of the page. Only one can be open at a time. */
export const overlay = createStore<Overlay | null>(null);

export const loadQuickSearch = () => import('../components/overlays/QuickSearch');
export const loadChat = () => import('../components/overlays/PortfolioChat');
export const loadCertificateViewer = () => import('../components/overlays/CertificateViewer');

/** Fetches an overlay early, so that opening it feels instant. */
export const preloadQuickSearch = (): void => void loadQuickSearch().catch(() => undefined);
export const preloadChat = (): void => void loadChat().catch(() => undefined);
export const preloadCertificateViewer = (): void => void loadCertificateViewer().catch(() => undefined);

/** Opens an overlay once its code is here. A failed download leaves the page as it is. */
async function openWhenLoaded(load: () => Promise<unknown>, next: Overlay): Promise<boolean> {
  try {
    await load();
  } catch {
    return false;
  }
  overlay.set(next);
  return true;
}

export const openQuickSearch = (): void => void openWhenLoaded(loadQuickSearch, { kind: 'search' });

export const openChat = (): void => void openWhenLoaded(loadChat, { kind: 'chat' });

/** `origin` is the image the viewer grows out of, when there is one. */
export async function openCertificate(
  certificate: CertificateItem,
  origin: HTMLElement | null = null
): Promise<void> {
  const isOpen = await openWhenLoaded(loadCertificateViewer, {
    kind: 'certificate',
    certificateKey: getCertificateKey(certificate),
    origin,
  });
  if (isOpen) return;
  const file = resolveAssetUrl(certificate.link) ?? resolveAssetUrl(certificate.image);
  if (file) window.open(file, '_blank', 'noopener,noreferrer');
}

export const closeOverlay = (): void => overlay.set(null);
