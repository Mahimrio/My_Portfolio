import type { CSSProperties } from 'react';
import Reveal from '../animations/Reveal';
import RevealHeading from '../animations/RevealHeading';
import Card from '../ui/Card';
import SwipeRow from '../ui/SwipeRow';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { findAwardCertificate } from '../../lib/certificateImages';
import { openCertificate, preloadCertificateViewer } from '../../lib/overlays';

const TrophyIcon = ({ color }: { color: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </svg>
);

const MedalIcon = ({ color }: { color: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15" />
    <path d="M11 12 5.12 2.2" />
    <path d="m13 12 5.88-9.8" />
    <path d="M8 7h8" />
    <circle cx="12" cy="17" r="5" />
    <path d="M12 18v-2h-.5" />
  </svg>
);

const StarIcon = ({ color }: { color: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const iconMap = {
  trophy: TrophyIcon,
  medal: MedalIcon,
  star: StarIcon,
};

const AchievementsSection = () => {
  const { achievements, certificates } = usePortfolioData();

  return (
    <section id="achievements" className="content-section">
      <RevealHeading className="section-title">Achievements</RevealHeading>

      <SwipeRow className="achievements-grid" label="achievements" count={achievements.length} perColumn={3}>
        {achievements.map((item, index) => {
          const IconComponent = iconMap[item.icon] ?? StarIcon;
          const rowStagger = (index % 3) * 0.08;
          const certificate = findAwardCertificate(item, certificates);
          return (
            <Reveal
              key={item.id ?? `${item.event}-${item.category}`}
              direction="up"
              delay={rowStagger}
              detail="pop"
              fullHeight
            >
              <Card
                className="achievement-card"
                style={{ '--achievement-accent': item.accent } as CSSProperties}
              >
                <div className="achievement-icon-badge" aria-hidden="true">
                  <IconComponent color={item.accent} />
                </div>

                <div className="achievement-content">
                  <h3 className="achievement-title">
                    {item.place}
                    <span className="achievement-separator"> — </span>
                    {item.category}
                  </h3>
                  <p className="achievement-event">{item.event}</p>
                </div>

                <div className="achievement-footer">
                  <span className="achievement-scope-tag">{item.scope}</span>
                  {certificate && (
                    <button
                      type="button"
                      className="achievement-cert-btn"
                      aria-haspopup="dialog"
                      aria-label={`View certificate: ${certificate.title}`}
                      onPointerEnter={preloadCertificateViewer}
                      onFocus={preloadCertificateViewer}
                      onClick={() => void openCertificate(certificate)}
                    >
                      Certificate
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12h14m-6-6 6 6-6 6" />
                      </svg>
                    </button>
                  )}
                </div>
              </Card>
            </Reveal>
          );
        })}
      </SwipeRow>
    </section>
  );
};

export default AchievementsSection;
