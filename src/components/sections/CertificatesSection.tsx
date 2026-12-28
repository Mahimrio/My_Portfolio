import { useEffect, useMemo, useState } from 'react';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Reveal from '../animations/Reveal';
import RevealHeading from '../animations/RevealHeading';
import { SECTION_TITLES } from '../../data/sectionTitles';
import FilterSearchBar from '../ui/FilterSearchBar';
import SwipeRow from '../ui/SwipeRow';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { getCertificateKey, getCertificateThumb } from '../../lib/certificateImages';
import { openCertificate, preloadCertificateViewer } from '../../lib/overlays';
import { resolveAssetUrl } from '../../lib/supabase';
import { useExpandGrid } from '../../lib/useExpandGrid';
import { SWIPE_QUERY, useMediaQuery } from '../../lib/useMediaQuery';
import {
  CERTIFICATE_FILTER_META,
  getCertificateCategories,
  type CertificateFilterId,
} from '../../lib/portfolioFilters';
import type { CertificateItem } from '../../types/portfolio';

export type { CertificateItem };

const PINNED_CERT_COUNT = 4;

const MONTH_INDEX: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const parseCertificateTimestamp = (label: string): number => {
  if (!label) return 0;
  const yearMatch = label.match(/\b(20\d{2})\b/);
  if (!yearMatch) return 0;
  const year = Number(yearMatch[1]);
  const tokens: string[] = label.toLowerCase().match(/[a-z]+/g) ?? [];
  const monthToken = tokens.find((token) => token in MONTH_INDEX);
  const month = monthToken ? MONTH_INDEX[monthToken] : 0;
  const withoutYear = label.replace(/\b20\d{2}\b/g, '');
  const dayMatch = withoutYear.match(/\b([1-3]?\d)\b/);
  const day = dayMatch ? Number(dayMatch[1]) : month > 0 ? 15 : 0;
  return year * 10000 + month * 100 + day;
};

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
  const isRow = useMediaQuery(SWIPE_QUERY);
  const [showAll, setShowAll] = useState(false);
  const [activeFilter, setActiveFilter] = useState<CertificateFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isFiltering = activeFilter !== 'all' || trimmedQuery.length > 0;

  const filterOptions = useMemo(() => {
    const counts: Record<CertificateFilterId, number> = {
      all: certificates.length,
      honors: 0,
      courses: 0,
      participation: 0,
      'podium-finish': 0,
    };
    for (const cert of certificates) {
      for (const cat of getCertificateCategories(cert)) {
        counts[cat] += 1;
      }
    }
    return CERTIFICATE_FILTER_META.map((meta) => ({
      ...meta,
      count: counts[meta.id],
    }));
  }, [certificates]);

  const sortedCertificates = useMemo(() => {
    const compare = (a: CertificateItem, b: CertificateItem) => {
      if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
      const diff = parseCertificateTimestamp(b.date) - parseCertificateTimestamp(a.date);
      if (diff !== 0) return diff;
      return (a.sort_order ?? 0) - (b.sort_order ?? 0);
    };
    return [...certificates].sort(compare);
  }, [certificates]);

  const filteredCertificates = useMemo(() => {
    return sortedCertificates
      .filter((cert) => {
        if (activeFilter !== 'all') {
          const cats = getCertificateCategories(cert);
          if (!cats.includes(activeFilter)) return false;
        }
        if (trimmedQuery) {
          const searchable = [cert.title, cert.issuer, cert.date, cert.description]
            .join(' ')
            .toLowerCase();
          if (!searchable.includes(trimmedQuery)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = parseCertificateTimestamp(b.date) - parseCertificateTimestamp(a.date);
        if (diff !== 0) return diff;
        if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
        return (a.sort_order ?? 0) - (b.sort_order ?? 0);
      });
  }, [sortedCertificates, activeFilter, trimmedQuery]);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(rafId);
  }, [activeFilter, trimmedQuery]);

  const { toggle, preload, isExpanded } = useExpandGrid({
    gridSelector: '.certificates-photo-grid',
    pinnedCount: PINNED_CERT_COUNT,
    showAll,
    setShowAll,
    images: sortedCertificates.slice(PINNED_CERT_COUNT).map((cert) => getCertificateThumb(cert.image)),
  });

  const visibleCertificates = isFiltering
    ? filteredCertificates
    : isRow || showAll
      ? sortedCertificates
      : sortedCertificates.slice(0, PINNED_CERT_COUNT);

  const resetFilters = () => {
    setActiveFilter('all');
    setSearchQuery('');
  };

  return (
    <section id="certificates" className="content-section">
      <RevealHeading title={SECTION_TITLES.certificates} className="section-title" />

      <FilterSearchBar
        options={filterOptions}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search certifications, issuers..."
        searchAriaLabel="Search certifications and issuers"
        groupAriaLabel="Filter certifications by category"
      />

      {visibleCertificates.length === 0 ? (
        <div className="filter-empty-state">
          <p className="filter-empty-text">
            No certifications match your current filter{trimmedQuery ? ` for "${searchQuery.trim()}"` : ''}.
          </p>
          <button type="button" className="filter-reset-btn" onClick={resetFilters}>
            Reset Filters
          </button>
        </div>
      ) : (
        <SwipeRow
          className="certificates-photo-grid"
          label="certificates"
          count={visibleCertificates.length}
          resetKey={`${activeFilter}|${trimmedQuery}`}
        >
          {visibleCertificates.map((item, index) => {
            const isExtra = !isFiltering && !isRow && index >= PINNED_CERT_COUNT;
            const rowStagger = (index % 4) * 0.06;
            const key = getCertificateKey(item);
            const imageUrl = getCertificateThumb(item.image);
            const linkUrl = resolveAssetUrl(item.link);

            return (
              <Reveal
                key={key}
                direction="up"
                delay={rowStagger}
                detail="unroll"
                disabled={isFiltering || isExtra}
                fullHeight
              >
              <div
                className={`cert-photo-card ${item.featured ? 'is-featured' : ''}`}
                data-certificate={key}
                data-glow
              >
                {item.featured && (
                  <span className="cert-featured-badge">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    <span>Featured</span>
                  </span>
                )}

                {/* 1. Image Preview / Document Box */}
                <div
                  className={`cert-photo-wrapper ${imageUrl ? 'cert-photo-wrapper--open cursor-target' : ''}`}
                  data-cursor-label={imageUrl ? 'View' : undefined}
                  onPointerEnter={preloadCertificateViewer}
                  onClick={
                    imageUrl
                      ? (e) => void openCertificate(item, e.currentTarget.querySelector<HTMLElement>('.cert-photo-img'))
                      : undefined
                  }
                >
                  {imageUrl ? (
                    <>
                      <img
                        src={imageUrl}
                        alt=""
                        aria-hidden="true"
                        className="cert-photo-backdrop"
                        loading="lazy"
                      />
                      <img src={imageUrl} alt={item.title} className="cert-photo-img" loading="lazy" />
                    </>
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

                    {imageUrl ? (
                      <button
                        type="button"
                        className="cert-photo-action"
                        aria-haspopup="dialog"
                        aria-label={`View certificate: ${item.title}`}
                        onPointerEnter={preloadCertificateViewer}
                        onFocus={preloadCertificateViewer}
                        onClick={(e) =>
                          void openCertificate(
                            item,
                            e.currentTarget.closest('.cert-photo-card')?.querySelector<HTMLElement>('.cert-photo-img')
                          )
                        }
                      >
                        <span>View Certificate</span>
                      </button>
                    ) : linkUrl ? (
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
        </SwipeRow>
      )}

      {!isFiltering && !isRow && certificates.length > PINNED_CERT_COUNT && (
        <div className="see-more-container">
          <button
            className="see-more-btn"
            onClick={toggle}
            onPointerEnter={() => void preload()}
            onFocus={() => void preload()}
            aria-expanded={isExpanded}
          >
            <span>{isExpanded ? 'Show Less' : `See More Certifications (${certificates.length - PINNED_CERT_COUNT})`}</span>
            <svg
              className={`see-more-chevron ${isExpanded ? 'chevron-up' : ''}`}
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
