import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useTheme } from '../../lib/theme';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { getPlayer } from '../../showcase/players';
import type { Showcase, ShowcaseControl } from '../../showcase/showcases';
import type { ProjectItem } from '../../types/portfolio';

interface FeaturedProjectProps {
  project: ProjectItem;
  showcase: Showcase;
  /** The technologies, and the links at the bottom. */
  children: ReactNode;
}

/** A featured project: a 3D model that does what the project does, next to what it is about. */
const FeaturedProject = ({ project, showcase, children }: FeaturedProjectProps) => {
  const { slug, controls } = showcase;
  const theme = useTheme();
  const canHover = useMediaQuery('(hover: hover)');
  const player = getPlayer(showcase);
  const { phase, report } = player.use();
  const frameRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => (frameRef.current ? player.show(frameRef.current) : undefined), [player]);

  const renderControl = (control: ShowcaseControl) => {
    if (control.kind === 'slider') {
      return (
        <label key={control.command} className="showcase-slider">
          <span>{control.label}</span>
          <input
            type="range"
            min={0}
            max={100}
            defaultValue={(player.values.get(control.command) ?? control.initial) * 100}
            onChange={(e) => {
              const value = Number(e.target.value) / 100;
              player.values.set(control.command, value);
              player.send(control.command, value);
            }}
          />
        </label>
      );
    }
    const isOn = report.active?.includes(control.command) ?? false;
    return (
      <button
        key={control.command}
        type="button"
        className={`showcase-btn ${isOn ? 'is-on' : ''}`}
        aria-pressed={control.kind === 'toggle' ? isOn : undefined}
        onClick={() => player.send(control.command)}
      >
        {control.label}
      </button>
    );
  };

  return (
    <article className="showcase" data-project-card={slug}>
      <div className={`showcase-stage ${report.isNight ? 'is-night' : ''}`} data-phase={phase}>
        <div ref={frameRef} className="showcase-frame" role="img" aria-label={showcase.description} />

        {phase === 'failed' && (
          <img
            className="showcase-poster"
            src={`${import.meta.env.BASE_URL}projects/showcase/${slug}-${theme}.webp`}
            alt=""
          />
        )}
        {phase === 'loading' && (
          <p className="showcase-loading" aria-hidden="true">
            Loading 3D model
          </p>
        )}

        {phase !== 'failed' && (
          <div className="showcase-tools" inert={phase !== 'playing'}>
            <p className="showcase-hint" aria-hidden="true">
              <span>{canHover ? showcase.hint.mouse : showcase.hint.touch}</span>
              <span>Drag to turn</span>
            </p>
            <div className="showcase-panel">
              <div className="showcase-report" data-tone={report.tone} role="status">
                <strong>{report.lead}</strong>
                <span>{report.text}</span>
                {report.meter !== undefined && (
                  <i className="showcase-meter" aria-hidden="true">
                    <i style={{ transform: `scaleX(${report.meter})` }} />
                  </i>
                )}
              </div>
              <div className="showcase-controls" role="group" aria-label={`Try ${project.title}`}>
                {controls.map(renderControl)}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="showcase-details">
        <div className="project-badges">
          <span className="project-pill project-pill--primary">Featured</span>
          {project.inDevelopment && <span className="project-pill project-pill--status">In Dev</span>}
        </div>
        <h3 className="showcase-title">{project.title}</h3>
        <p className="showcase-subtitle">{project.subtitle}</p>
        <p className="showcase-text">{project.description.split(/\n{2,}/)[0]}</p>
        <p className="showcase-role">
          <span>Role</span> {project.role}
        </p>
        {children}
      </div>
    </article>
  );
};

export default FeaturedProject;
