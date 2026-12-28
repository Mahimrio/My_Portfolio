import { useMemo } from 'react';
import Reveal from '../animations/Reveal';
import RevealHeading from '../animations/RevealHeading';
import { SECTION_TITLES } from '../../data/sectionTitles';
import SwipeRow from '../ui/SwipeRow';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { getAchievementDate } from '../../data/fallbackData';
import { findAwardCertificate } from '../../lib/certificateImages';
import { openCertificate, preloadCertificateViewer } from '../../lib/overlays';
import type { AchievementItem } from '../../types/portfolio';

const TrophyIcon = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </svg>
);

const MedalIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15" />
    <path d="M11 12 5.12 2.2" />
    <path d="m13 12 5.88-9.8" />
    <path d="M8 7h8" />
    <circle cx="12" cy="17" r="5" />
    <path d="M12 18v-2h-.5" />
  </svg>
);

const StarIcon = ({ size = 19 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14m-6-6 6 6-6 6" />
  </svg>
);

const iconMap = {
  trophy: TrophyIcon,
  medal: MedalIcon,
  star: StarIcon,
};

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
  winter: 1.5,
  spring: 3.5,
  summer: 6.5,
  fall: 11.5,
  autumn: 11.5,
};

const parseAchievementTimestamp = (label: string): number => {
  if (!label) return 0;
  const yearMatch = label.match(/\b(20\d{2})\b/);
  if (!yearMatch) return 0;
  const year = Number(yearMatch[1]);
  const tokens: string[] = label.toLowerCase().match(/[a-z]+/g) ?? [];
  const monthToken = tokens.find((token) => token in MONTH_INDEX);
  const month = monthToken ? MONTH_INDEX[monthToken] : 6;
  const qualifierOffset = tokens.includes('early') ? -0.25 : tokens.includes('late') ? 0.25 : 0;
  return year * 100 + month + qualifierOffset;
};

const isNational = (scope: string) => scope.toLowerCase().includes('national');

interface DatedAchievement {
  item: AchievementItem;
  date: string;
  timestamp: number;
  originalIndex: number;
}

const AchievementsSection = () => {
  const { achievements, certificates } = usePortfolioData();

  const { podium, honors, nationalCount } = useMemo(() => {
    const enriched: DatedAchievement[] = achievements.map((item, originalIndex) => {
      const date = getAchievementDate(item);
      return {
        item,
        date,
        timestamp: parseAchievementTimestamp(date),
        originalIndex,
      };
    });

    const tieBreak = (a: DatedAchievement, b: DatedAchievement) => {
      const orderA = a.item.sort_order ?? a.originalIndex;
      const orderB = b.item.sort_order ?? b.originalIndex;
      if (orderA !== orderB) return orderA - orderB;
      return a.originalIndex - b.originalIndex;
    };

    const podiumItems = enriched
      .filter((entry) => entry.item.icon === 'trophy')
      .sort((a, b) => {
        if (a.timestamp !== b.timestamp) return a.timestamp - b.timestamp;
        return tieBreak(a, b);
      });

    const honorItems = enriched
      .filter((entry) => entry.item.icon !== 'trophy')
      .sort((a, b) => {
        if (b.timestamp !== a.timestamp) return b.timestamp - a.timestamp;
        return tieBreak(a, b);
      });

    const nationals = enriched.filter((entry) => isNational(entry.item.scope)).length;

    return { podium: podiumItems, honors: honorItems, nationalCount: nationals };
  }, [achievements]);

  return (
    <section id="achievements" className="content-section">
      <div className="achievements-header">
        <RevealHeading title={SECTION_TITLES.achievements} className="section-title" />

        <Reveal direction="left" delay={0.12}>
          <div className="achievements-summary" role="list" aria-label="Achievement totals">
            <div className="achievements-stat" role="listitem">
              <strong className="achievements-stat-num">{String(podium.length).padStart(2, '0')}</strong>
              <span className="achievements-stat-label">Podiums</span>
            </div>
            <span className="achievements-stat-divider" aria-hidden="true" />
            <div className="achievements-stat" role="listitem">
              <strong className="achievements-stat-num">{String(nationalCount).padStart(2, '0')}</strong>
              <span className="achievements-stat-label">Nationals</span>
            </div>
            <span className="achievements-stat-divider" aria-hidden="true" />
            <div className="achievements-stat" role="listitem">
              <strong className="achievements-stat-num">{String(achievements.length).padStart(2, '0')}</strong>
              <span className="achievements-stat-label">Total</span>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Tier 1: Podium Spotlights */}
      {podium.length > 0 && (
        <SwipeRow className="achievements-podium" label="podium awards" count={podium.length}>
          {podium.map(({ item, date }, index) => {
            const IconComponent = iconMap[item.icon] ?? TrophyIcon;
            const certificate = findAwardCertificate(item, certificates);
            const rank = String(index + 1).padStart(2, '0');

            return (
              <Reveal
                key={item.id ?? `${item.event}-${item.category}`}
                direction="up"
                delay={index * 0.09}
                detail="pop"
                fullHeight
              >
                <article
                  className="achievement-podium-card"
                  data-glow
                >
                  <span className="achievement-podium-watermark" aria-hidden="true">
                    {rank}
                  </span>

                  <div className="achievement-podium-top">
                    <div className="achievement-icon-badge" aria-hidden="true">
                      <IconComponent size={23} />
                    </div>
                    <div className="achievement-podium-meta">
                      <span className="achievement-podium-kicker">
                        {item.scope} &middot; Podium
                      </span>
                      {date && <span className="achievement-date-tag">{date}</span>}
                    </div>
                  </div>

                  <div className="achievement-podium-body">
                    <h3 className="achievement-podium-place">{item.place}</h3>
                    <p className="achievement-podium-category">{item.category}</p>
                    <p className="achievement-podium-event">{item.event}</p>
                  </div>

                  <div className="achievement-podium-footer">
                    <span className={`achievement-scope-tag ${isNational(item.scope) ? 'achievement-scope-tag--national' : ''}`}>
                      {item.scope}
                    </span>
                    {certificate && (
                      <button
                        type="button"
                        className="achievement-cert-pill"
                        aria-haspopup="dialog"
                        aria-label={`View certificate: ${certificate.title}`}
                        onPointerEnter={preloadCertificateViewer}
                        onFocus={preloadCertificateViewer}
                        onClick={() => void openCertificate(certificate)}
                      >
                        <span>View Certificate</span>
                        <ArrowRightIcon />
                      </button>
                    )}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </SwipeRow>
      )}

      {/* Tier 2: Honors & Recognition Ledger */}
      {honors.length > 0 && (
        <div className="achievements-ledger-block">
          <Reveal direction="up" delay={0.04}>
            <p className="achievements-ledger-heading">Honors &amp; Recognition</p>
          </Reveal>

          <SwipeRow className="achievements-ledger" label="honors" count={honors.length} perColumn={3}>
            {honors.map(({ item, date }, index) => {
              const IconComponent = iconMap[item.icon] ?? StarIcon;
              const certificate = findAwardCertificate(item, certificates);
              const number = String(podium.length + index + 1).padStart(2, '0');
              const national = isNational(item.scope);

              return (
                <Reveal
                  key={item.id ?? `${item.event}-${item.category}`}
                  direction="up"
                  delay={Math.min(index * 0.045, 0.24)}
                  detail="pop"
                  fullHeight
                >
                  <article
                    className="achievement-ledger-row"
                    data-glow
                  >
                    <div className="achievement-ledger-lead">
                      <span className="achievement-ledger-index" aria-hidden="true">
                        {number}
                      </span>
                      <div className="achievement-icon-badge achievement-icon-badge--sm" aria-hidden="true">
                        <IconComponent size={18} />
                      </div>
                    </div>

                    <span className="achievement-place-chip">{item.place}</span>

                    <div className="achievement-ledger-main">
                      <h3 className="achievement-ledger-category">{item.category}</h3>
                      <p className="achievement-ledger-event">{item.event}</p>
                    </div>

                    <span className="achievement-date-tag achievement-date-tag--ledger">{date}</span>

                    <span className={`achievement-scope-tag ${national ? 'achievement-scope-tag--national' : ''}`}>
                      {item.scope}
                    </span>

                    <div className="achievement-ledger-action">
                      {certificate ? (
                        <button
                          type="button"
                          className="achievement-cert-btn"
                          aria-haspopup="dialog"
                          aria-label={`View certificate: ${certificate.title}`}
                          onPointerEnter={preloadCertificateViewer}
                          onFocus={preloadCertificateViewer}
                          onClick={() => void openCertificate(certificate)}
                        >
                          <span>Certificate</span>
                          <ArrowRightIcon />
                        </button>
                      ) : (
                        <span className="achievement-action-spacer" aria-hidden="true" />
                      )}
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </SwipeRow>
        </div>
      )}
    </section>
  );
};

export default AchievementsSection;
