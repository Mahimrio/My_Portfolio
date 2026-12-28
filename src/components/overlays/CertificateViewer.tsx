import { usePortfolioData } from '../../context/PortfolioDataContext';
import {
  CERTIFICATE_THUMB_SIZE,
  getCertificateKey,
  getCertificateThumb,
} from '../../lib/certificateImages';
import { resolveAssetUrl } from '../../lib/supabase';
import ImageViewer from './ImageViewer';

interface CertificateViewerProps {
  certificateKey: string;
  origin: HTMLElement | null;
}

const CertificateViewer = ({ certificateKey, origin }: CertificateViewerProps) => {
  const { certificates } = usePortfolioData();
  const items = certificates
    .filter((cert) => cert.image)
    .map((cert) => ({
      key: getCertificateKey(cert),
      title: cert.title,
      meta: `${cert.issuer} · ${cert.date}`,
      description: cert.description,
      thumb: getCertificateThumb(cert.image),
      original: resolveAssetUrl(cert.image),
      documentUrl: resolveAssetUrl(cert.link),
    }));

  return (
    <ImageViewer
      items={items}
      startKey={certificateKey}
      origin={origin}
      itemName="certificate"
      thumbWidth={CERTIFICATE_THUMB_SIZE}
      getPageSelector={(key) => `[data-certificate="${CSS.escape(key)}"] .cert-photo-img`}
    />
  );
};

export default CertificateViewer;
