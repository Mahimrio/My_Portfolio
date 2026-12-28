import Reveal from '../animations/Reveal';
import Card from '../ui/Card';
import CountUp from '../ui/CountUp';
import SwipeRow from '../ui/SwipeRow';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { preloadCaseStudy } from '../../lib/caseStudies';
import { getProjectCardImage } from '../../lib/projectPreviews';
import { getProjectPath } from '../../lib/projectRoutes';
import { toProjectSlug } from '../../lib/projectSlug';
import { goToSection } from '../../lib/scrollControl';
import { SWIPE_QUERY, useMediaQuery } from '../../lib/useMediaQuery';

// ─── Numbers ──────────────────────────────────────────────────────────────────
const Numbers = () => {
  const { projects, achievements, certificates } = usePortfolioData();
  const numbers = [
    { label: 'Projects', value: projects.length, section: 'projects' },
    { label: 'Live demos', value: projects.filter((project) => project.live).length, section: 'projects' },
    { label: 'Achievements', value: achievements.length, section: 'achievements' },
    { label: 'Certificates', value: certificates.length, section: 'certificates' },
  ];

  return (
    <Card className="about-card about-numbers">
      <h3 className="sr-only">In numbers</h3>
      {numbers.map((item) => (
        <a
          key={item.label}
          href={`#${item.section}`}
          className="about-number"
          onClick={(e) => {
            e.preventDefault();
            goToSection(item.section);
          }}
        >
          <strong>
            <CountUp value={item.value} />
          </strong>
          <span>{item.label}</span>
        </a>
      ))}
    </Card>
  );
};

// ─── Building now ─────────────────────────────────────────────────────────────
const BUILDING_COUNT = 3;

const BuildingNow = () => {
  const { projects } = usePortfolioData();
  const active = projects.filter((project) => project.inDevelopment);
  const shown = (active.length > 0 ? active : projects).slice(0, BUILDING_COUNT);

  return (
    <Card className="about-card about-building">
      <h3>
        {active.length > 0 ? (
          <>
            <span className="about-live-dot" aria-hidden="true" />
            Building Now
          </>
        ) : (
          'Featured Work'
        )}
      </h3>
      <ul className="about-list">
        {shown.map((project) => {
          const slug = toProjectSlug(project.title);
          const image = getProjectCardImage(slug);
          return (
            <li key={project.title}>
              <a
                href={getProjectPath(slug)}
                className="about-row"
                data-cursor-label="Open"
                onPointerEnter={() => preloadCaseStudy(slug)}
                onFocus={() => preloadCaseStudy(slug)}
              >
                {image && <img src={image} alt="" className="about-row-image" loading="lazy" />}
                <span className="about-row-text">
                  <strong>{project.title}</strong>
                  <span>{project.subtitle}</span>
                </span>
                <span className="about-row-arrow" aria-hidden="true">
                  &rarr;
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};

// ─── Texts ────────────────────────────────────────────────────────────────────
const TEXTS = [
  {
    id: 'who',
    title: 'Who I Am',
    text: "I am a motivated Computer Science & Engineering student at AUST with hands-on experience in full-stack web development and embedded systems. I'm passionate about building innovative solutions that solve real-world problems.",
  },
  {
    id: 'what',
    title: 'What I Do',
    text: 'From building event management platforms to designing autonomous fire-fighting robots, I love working across the full technology stack — from the browser to the bare-metal microcontroller.',
  },
  {
    id: 'interests',
    title: 'My Interests',
    text: "I enjoy competitive programming, open-source contributions, and exploring the intersection of AI and embedded systems. Outside of code, I'm a cricket enthusiast and enjoy tutoring fellow students.",
  },
];

// ─── Grid ─────────────────────────────────────────────────────────────────────
const AboutGrid = () => {
  const isRow = useMediaQuery(SWIPE_QUERY);
  const [who, ...others] = TEXTS.map(({ id, title, text }, index) => (
    <Reveal key={id} className={`about-tile--${id}`} direction="zoom" delay={index * 0.08} fullHeight>
      <Card className="about-card">
        <h3>{title}</h3>
        <p>{text}</p>
      </Card>
    </Reveal>
  ));

  return (
    <div className="about-grid">
      {/* On phones the three texts share one swipeable row. */}
      {isRow ? (
        <SwipeRow className="about-texts" label="cards" count={TEXTS.length}>
          {who}
          {others}
        </SwipeRow>
      ) : (
        who
      )}

      <Reveal className="about-tile--numbers" direction="zoom" delay={0.08} fullHeight>
        <Numbers />
      </Reveal>

      {!isRow && others}

      <Reveal className="about-tile--building" direction="zoom" delay={0.16} fullHeight>
        <BuildingNow />
      </Reveal>
    </div>
  );
};

export default AboutGrid;
