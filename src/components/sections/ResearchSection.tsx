import Reveal from '../animations/Reveal';
import RevealHeading from '../animations/RevealHeading';
import CheckFigure from './CheckFigure';
import ExplainFigure from './ExplainFigure';
import { PROPOSALS, type Proposal } from '../../data/research';
import { SECTION_TITLES } from '../../data/sectionTitles';

const FIGURES = { explain: ExplainFigure, check: CheckFigure };

/** One proposal: its text and proof, its idea to try beside it, and its plan below. */
const ResearchEntry = ({ proposal }: { proposal: Proposal }) => {
  const Figure = FIGURES[proposal.figure];
  return (
    <div className="research-entry">
      <div className="research">
        <Reveal>
          <article>
            <p className="research-status">
              <strong>{proposal.status}</strong> {proposal.statusDetail}
            </p>
            <h3 className="research-title">{proposal.title}</h3>
            <p className="research-subtitle">{proposal.subtitle}</p>
            <p className="research-text">{proposal.summary}</p>
            <p className="research-text">{proposal.detail}</p>
            <ul className="research-methods" aria-label="Methods">
              {proposal.methods.map((method) => (
                <li key={method}>{method}</li>
              ))}
            </ul>
            {proposal.team && (
              <dl className="research-team">
                {proposal.team.map(({ role, name }) => (
                  <div key={role}>
                    <dt>{role}</dt>
                    <dd>{name}</dd>
                  </div>
                ))}
              </dl>
            )}
            <a
              className="research-pdf"
              href={`${import.meta.env.BASE_URL}${proposal.pdf}`}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor-label="Open"
              aria-label={`Read the proposal: ${proposal.title} (PDF, opens in a new tab)`}
            >
              Read the proposal <span>PDF</span>
            </a>
          </article>
        </Reveal>

        <Reveal delay={0.1}>
          <Figure />
        </Reveal>
      </div>

      <Reveal>
        <div className="research-plan">
          <h4>{proposal.planTitle}</h4>
          <ol>
            {proposal.plan.map(({ when, step }) => (
              <li key={step}>
                <small>{when}</small>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </Reveal>
    </div>
  );
};

const ResearchSection = () => (
  <section id="research" className="content-section">
    <RevealHeading title={SECTION_TITLES.research} className="section-title" />
    {PROPOSALS.map((proposal) => (
      <ResearchEntry key={proposal.id} proposal={proposal} />
    ))}
  </section>
);

export default ResearchSection;
