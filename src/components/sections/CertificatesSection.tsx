import { useState } from 'react';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Reveal from '../animations/Reveal';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { resolveAssetUrl } from '../../lib/supabase';
import type { CertificateItem } from '../../types/portfolio';

export type { CertificateItem };

const PINNED_CERT_COUNT = 4;

// Default Certificate Placeholder Graphic
const DefaultCertificateGraphic = ({ tags }: { tags?: CertificateItem['previewTags'] }) => {
  const topLeft = tags?.topLeft || 'AUST';
  const topRight = tags?.topRight || 'CERTIFICATE';
  const heading = tags?.heading || 'Certificate of Achievement';
  const subtext = tags?.subtext || 'This certificate is proudly presented for excellence';
  const footerText = tags?.footerText || '★ OFFICIAL ★';

  return (
    <div className="cert-graphic-preview">
      <div className="cert-graphic-inner">
        <div className="cert-graphic-header">
          <span className="cert-graphic-logo">{topLeft}</span>
          <span className="cert-graphic-badge">{topRight}</span>
        </div>
        <h4 className="cert-graphic-title">{heading}</h4>
        <p className="cert-graphic-sub">{subtext}</p>
        <div className="cert-graphic-footer">
          <div className="cert-graphic-line" />
          <div className="cert-graphic-seal">{footerText}</div>
          <div className="cert-graphic-line" />
        </div>
      </div>
    </div>
  );
};

const RibbonMedalIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2a6 6 0 0 0-6 6c0 2.22 1.21 4.15 3 5.19V22l3-2l3 2v-8.81c1.79-1.04 3-2.97 3-5.19a6 6 0 0 0-6-6zm0 2a4 4 0 1 1 0 8a4 4 0 0 1 0-8z" />
  </svg>
);

const CertificatesSection = () => {
  const { certificates } = usePortfolioData();
  const [showAll, setShowAll] = useState(false);
  const [isCollapsing, setIsCollapsing] = useState(false);

  const handleToggle = () => {
    if (showAll) {
      setIsCollapsing(true);
      setTimeout(() => {
        setShowAll(false);
        setIsCollapsing(false);
        ScrollTrigger.refresh();
      }, 350);
    } else {
      setShowAll(true);
      setTimeout(() => {
        ScrollTrigger.refresh();
      }, 60);
    }
  };

  const visibleCertificates = (showAll || isCollapsing) ? certificates : certificates.slice(0, PINNED_CERT_COUNT);
  const isExpandedActive = showAll && !isCollapsing;

  return (
    <section id="certificates" className="content-section">
      <Reveal direction="down">
        <h2 className="section-title">Certifications</h2>
      </Reveal>

      <div className="certificates-photo-grid">
        {visibleCertificates.map((item, index) => {
          const isExtra = index >= PINNED_CERT_COUNT;
          let animClass = '';
          if (isExtra) {
            animClass = isCollapsing ? 'collapse-animate' : 'expand-animate';
          }
          const rowStagger = (index % 2) * 0.08;
          const imageUrl = resolveAssetUrl(item.image);
          const linkUrl = resolveAssetUrl(item.link);

          return (
            <Reveal
              key={item.id ?? item.title}
              direction="up"
              delay={rowStagger}
              disabled={isExtra}
            >
              <div
                className={`cert-photo-card ${item.featured ? 'is-featured' : ''} ${animClass}`}
                style={isExtra ? { animationDelay: `${(index - PINNED_CERT_COUNT) * 0.04}s` } : undefined}
              >
                {/* 1. Image Preview / Document Box */}
                <div className="cert-photo-wrapper">
                  {item.featured && (
                    <span className="cert-featured-badge">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                      <span>Featured</span>
                    </span>
                  )}
                  {imageUrl ? (
                    <img src={imageUrl} alt={item.title} className="cert-photo-img" loading="lazy" />
                  ) : (
                    <DefaultCertificateGraphic tags={item.previewTags} />
                  )}
                </div>

                {/* 2. Card Content Body */}
                <div className="cert-photo-body">
                  <div className="cert-medal-box">
                    <RibbonMedalIcon />
                  </div>

                  <div className="cert-photo-details">
                    <h3 className="cert-photo-title">{item.title}</h3>
                    <p className="cert-photo-issuer">{item.issuer}</p>
                    <p className="cert-photo-date">Issued: {item.date}</p>
                    <p className="cert-photo-desc">{item.description}</p>

                    {linkUrl ? (
                      <a
                        href={linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cert-photo-action"
                      >
                        <span>View Certificate ↗</span>
                      </a>
                    ) : (
                      <span className="cert-photo-pending">PDF Pending</span>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>

      {certificates.length > PINNED_CERT_COUNT && (
        <div className="see-more-container">
          <button
            className="see-more-btn"
            onClick={handleToggle}
            aria-expanded={isExpandedActive}
          >
            <span>{isExpandedActive ? 'Show Less' : `See More Certifications (${certificates.length - PINNED_CERT_COUNT}+)`}</span>
            <svg
              className={`see-more-chevron ${isExpandedActive ? 'chevron-up' : ''}`}
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>
      )}
    </section>
  );
};

export default CertificatesSection;
