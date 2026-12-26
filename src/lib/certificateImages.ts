import type { AchievementItem, CertificateItem } from '../types/portfolio';
import { resolveAssetUrl } from './supabase';

/** Longest side of the copies in public/certificates/thumbs. */
export const CERTIFICATE_THUMB_SIZE = 1000;

/** Certificates that have a small WebP copy in public/certificates/thumbs. */
const CERTIFICATE_THUMBS: ReadonlySet<string> = new Set([
  'AI Builders Congress 2026',
  'CAIC Volunteer-1',
  'FastRoboX BUBT',
  'IAIT National IT Fest',
  'IAIT National IT Fest Achievement',
  'IUT Techathon',
  'MU AI Builders Hackathon 2026',
  'Mahim Abdullah Rianto_Certificate',
  'NASA Space Apps Challenge',
  'RoboFusion UFTB',
  'Sciblitz CUET AI Hackathon',
  'Unpacking AI',
]);

/** The small copy when there is one. Images uploaded in the admin panel are used as they are. */
export function getCertificateThumb(image?: string): string | undefined {
  const name = image?.trim().match(/^certificates\/([^/]+)\.(?:jpe?g|png)$/i)?.[1];
  if (name && CERTIFICATE_THUMBS.has(name)) {
    return `${import.meta.env.BASE_URL}certificates/thumbs/${name}.webp`;
  }
  return resolveAssetUrl(image);
}

export const getCertificateKey = (cert: CertificateItem): string => cert.id ?? cert.title;

/** The one award whose event is named differently on its certificate. */
const EVENT_ALIASES: { award: RegExp; certificate: RegExp }[] = [
  { award: /iut techathon/i, certificate: /techathon (?:2026|nationals)/i },
  { award: /ai builders congress/i, certificate: /ai builders congress/i },
  { award: /mu ai builders hackathon/i, certificate: /ai builders hackathon/i },
];

/**
 * Finds the certificate for an award by the event name in front of the dash,
 * such as "FastRoboX 1.0" in "FastRoboX 1.0 – IoT Hackathon Certificate of Achievement".
 */
export function findAwardCertificate(
  award: AchievementItem,
  certificates: CertificateItem[]
): CertificateItem | null {
  const awardEvent = award.event.toLowerCase();
  const alias = EVENT_ALIASES.find((entry) => entry.award.test(award.event));

  const matches = certificates.filter((cert) => {
    if (!cert.image) return false;
    const certEvent = cert.title.split(/\s[–—-]\s/)[0].trim().toLowerCase();
    return (
      (certEvent.length > 3 && awardEvent.includes(certEvent)) ||
      Boolean(alias?.certificate.test(`${cert.title} ${cert.issuer}`))
    );
  });

  return matches.find((cert) => /achievement/i.test(cert.title)) ?? matches[0] ?? null;
}
