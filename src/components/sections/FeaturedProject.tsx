import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTheme } from '../../lib/theme';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { getPlayer } from '../../showcase/players';
import type { Showcase, ShowcaseControl } from '../../showcase/showcases';
import type { ProjectItem } from '../../types/portfolio';

interface JoystickProps {
  label: string;
  onMove: (x: number, y: number) => void;
}

const ShowcaseJoystick = ({ label, onMove }: JoystickProps) => {
  const padRef = useRef<HTMLDivElement>(null);
  const activePointerRef = useRef<number | null>(null);
  const [active, setActive] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const emitFromPoint = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const radius = Math.max(1, rect.width / 2 - 11);
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    const dist = Math.hypot(dx, dy);
    const clamped = dist > radius ? radius / dist : 1;
    const nx = (dx * clamped) / radius;
    const ny = -(dy * clamped) / radius; // positive up
    setKnob({ x: nx, y: ny });
    onMove(nx, ny);
  };

  const reset = () => {
    activePointerRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className={`showcase-joystick ${active ? 'is-active' : ''}`}>
      <div
        ref={padRef}
        className="showcase-joy-pad"
        role="application"
        tabIndex={0}
        aria-label={`${label} — drag or use arrow keys to move the robotic arm`}
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          e.stopPropagation();
          activePointerRef.current = e.pointerId;
          setActive(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          emitFromPoint(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerRef.current !== e.pointerId) return;
          e.stopPropagation();
          emitFromPoint(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerRef.current !== e.pointerId) return;
          e.stopPropagation();
          reset();
        }}
        onPointerCancel={reset}
        onLostPointerCapture={reset}
        onKeyDown={(e) => {
          let nx = 0;
          let ny = 0;
          if (e.key === 'ArrowLeft') nx = -1;
          else if (e.key === 'ArrowRight') nx = 1;
          else if (e.key === 'ArrowUp') ny = 1;
          else if (e.key === 'ArrowDown') ny = -1;
          else return;
          e.preventDefault();
          setActive(true);
          setKnob({ x: nx, y: ny });
          onMove(nx, ny);
        }}
        onKeyUp={(e) => {
          if (e.key.startsWith('Arrow')) reset();
        }}
        onBlur={reset}
      >
        <span className="showcase-joy-cross" aria-hidden="true" />
        <span
          className="showcase-joy-knob"
          aria-hidden="true"
          style={{ transform: `translate(${(knob.x * 16).toFixed(1)}px, ${(-knob.y * 16).toFixed(1)}px)` }}
        />
      </div>
      <span className="showcase-joy-label" aria-hidden="true">
        {label}
      </span>
    </div>
  );
};

interface SliderProps {
  player: ReturnType<typeof getPlayer>;
  command: string;
  label: string;
}

/** Follows the visitor's hand, and moves by itself when the model changes the value. */
const ShowcaseSlider = ({ player, command, label }: SliderProps) => {
  const percent = player.useSliders()[command];
  return (
    <label className="showcase-slider">
      <span>{label}</span>
      <input
        className="cursor-target"
        type="range"
        min={0}
        max={100}
        value={percent}
        style={{ '--slider-fill': percent / 100 } as CSSProperties}
        onChange={(e) => {
          const value = Number(e.target.value) / 100;
          player.slide(command, value);
          player.send(command, value);
        }}
      />
    </label>
  );
};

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
    if (control.kind === 'joystick') {
      return (
        <ShowcaseJoystick
          key={control.command}
          label={control.label}
          onMove={(x, y) => player.send(control.command, x, y)}
        />
      );
    }
    if (control.kind === 'slider') {
      return <ShowcaseSlider key={control.command} player={player} command={control.command} label={control.label} />;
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
