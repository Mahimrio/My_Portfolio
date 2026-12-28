import type { CertificateItem } from '../types/portfolio';
import { getCertificateKey } from './certificateImages';
import { createStore } from './createStore';
import { resolveAssetUrl } from './supabase';

export type Overlay =
  | { kind: 'search' }
  | { kind: 'chat' }
  | { kind: 'certificate'; certificateKey: string; origin: HTMLElement | null }
  | {
      kind: 'photo';
      momentId: string;
      origin: HTMLElement | null;
      onShow: (momentId: string) => void;
    };

/** The overlay on top of the page. Only one can be open at a time. */
export const overlay = createStore<Overlay | null>(null);

export const loadQuickSearch = () => import('../components/overlays/QuickSearch');
export const loadChat = () => import('../components/overlays/PortfolioChat');
export const loadCertificateViewer = () => import('../components/overlays/CertificateViewer');
export const loadPhotoViewer = () => import('../components/overlays/PhotoViewer');

/** Fetches an overlay early, so that opening it feels instant. */
export const preloadQuickSearch = (): void => void loadQuickSearch().catch(() => undefined);
export const preloadChat = (): void => void loadChat().catch(() => undefined);
export const preloadCertificateViewer = (): void => void loadCertificateViewer().catch(() => undefined);
export const preloadPhotoViewer = (): void => void loadPhotoViewer().catch(() => undefined);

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

/** `onShow` keeps the page in step while the visitor moves through the photos. */
export const openPhoto = (
  momentId: string,
  origin: HTMLElement | null,
  onShow: (momentId: string) => void
): void => void openWhenLoaded(loadPhotoViewer, { kind: 'photo', momentId, origin, onShow });

export const closeOverlay = (): void => overlay.set(null);
